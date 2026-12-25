import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const executable = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const flags = [
  "--headless=new",
  "--remote-debugging-pipe",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-extensions",
  "--disable-sync",
  "--disable-background-networking",
  "--disable-component-update",
  "--disable-default-apps",
  "--disable-gpu",
  "--hide-scrollbars",
  "--mute-audio",
  "--force-color-profile=srgb",
  "--disable-lcd-text",
  "--font-render-hinting=none",
  "--lang=ru",
  "--disable-partial-raster",
  "--disable-renderer-backgrounding",
  "--disable-background-timer-throttling",
  "--disable-backgrounding-occluded-windows",
  "--disable-features=Translate,MediaRouter,OptimizationHints,PaintHolding",
  "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
  "about:blank",
];

// Profiles of runs that were killed; no run lives for an hour.
function dropOldProfiles() {
  for (const name of readdirSync(tmpdir()).filter((each) => each.startsWith("fh-harness-"))) {
    const path = join(tmpdir(), name);
    try {
      if (Date.now() - statSync(path).mtimeMs > 3_600_000)
        rmSync(path, { recursive: true, force: true });
    } catch {}
  }
}

export async function launchChrome() {
  dropOldProfiles();
  const profile = mkdtempSync(join(tmpdir(), "fh-harness-"));
  const child = spawn(executable, [`--user-data-dir=${profile}`, ...flags], {
    stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"],
  });
  const kill = () => {
    if (child.exitCode === null)
      spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  };
  const onSignal = () => process.exit(130);
  process.on("exit", kill);
  process.on("SIGINT", onSignal);
  process.on("SIGTERM", onSignal);

  // Over a pipe Chrome quits by itself when this process dies, however it dies.
  const [, , , toChrome, fromChrome] = child.stdio;
  const pending = new Map();
  const listeners = new Set();
  let lastId = 0;
  let isGone = false;
  child.once("exit", () => {
    isGone = true;
    for (const { reject } of pending.values()) reject(new Error("Chrome has exited"));
    pending.clear();
  });
  toChrome.on("error", () => {});
  fromChrome.on("error", () => {});

  function receive(text) {
    const message = JSON.parse(text);
    if (message.id === undefined) {
      for (const listener of listeners) listener(message);
      return;
    }
    const waiting = pending.get(message.id);
    if (!waiting) return;
    pending.delete(message.id);
    clearTimeout(waiting.timer);
    if (message.error) waiting.reject(new Error(`${waiting.method}: ${message.error.message}`));
    else waiting.resolve(message.result);
  }
  let chunks = [];
  fromChrome.on("data", (chunk) => {
    let from = 0;
    for (let end = chunk.indexOf(0); end !== -1; end = chunk.indexOf(0, from)) {
      chunks.push(chunk.subarray(from, end));
      receive(Buffer.concat(chunks).toString("utf8"));
      chunks = [];
      from = end + 1;
    }
    chunks.push(chunk.subarray(from));
  });

  const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      if (isGone) {
        reject(new Error("Chrome has exited"));
        return;
      }
      lastId += 1;
      const id = lastId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`${method}: no answer in 30 s`));
      }, 30_000);
      timer.unref();
      pending.set(id, { resolve, reject, method, timer });
      toChrome.write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });
  await send("Browser.getVersion");

  async function openTab() {
    const { browserContextId } = await send("Target.createBrowserContext");
    const { targetId } = await send("Target.createTarget", {
      url: "about:blank",
      browserContextId,
      width: 800,
      height: 900,
    });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const on = (method, handler) => {
      const listener = (message) =>
        message.sessionId === sessionId && message.method === method && handler(message.params);
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    async function evaluate(expression) {
      const { result, exceptionDetails } = await call("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      });
      if (exceptionDetails)
        throw new Error(
          (exceptionDetails.exception?.description ?? exceptionDetails.text).split("\n    at ")[0],
        );
      return result.value;
    }
    await call("Page.enable");
    await call("Runtime.enable");
    await call("DOM.enable");
    // A dirty form outside Telegram asks before it is left, and the question holds up the next screen.
    on("Page.javascriptDialogOpening", () => {
      call("Page.handleJavaScriptDialog", { accept: true }).catch(() => {});
    });
    return {
      call,
      on,
      evaluate,
      browserContextId,
      close: () => send("Target.disposeBrowserContext", { browserContextId }),
    };
  }

  async function close() {
    process.off("exit", kill);
    process.off("SIGINT", onSignal);
    process.off("SIGTERM", onSignal);
    const exited = new Promise((resolve) => child.once("exit", resolve));
    send("Browser.close").catch(() => {});
    await Promise.race([exited, sleep(3000)]);
    kill();
    for (let tries = 0; tries < 10; tries += 1) {
      try {
        rmSync(profile, { recursive: true, force: true });
        break;
      } catch {
        await sleep(200);
      }
    }
  }

  return { openTab, close };
}
