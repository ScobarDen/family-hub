import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { platforms } from "./config.mjs";
import { build } from "./lib/build.mjs";
import { launchChrome } from "./lib/chrome.mjs";
import { capture, grow, isShownIn, nameOf, openScreen } from "./lib/driver.mjs";
import { startServer } from "./lib/server.mjs";
import { harnessVersion, versionFile } from "./lib/version.mjs";
import { screens } from "./screens.mjs";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    screens: { type: "string" },
    platform: { type: "string", default: "ios" },
    scheme: { type: "string", default: "light" },
    width: { type: "string", default: "390" },
    appearance: { type: "string", default: "none" },
    theme: { type: "string", default: "default" },
    full: { type: "boolean", default: false },
    tabs: { type: "string", default: "3" },
    dpr: { type: "string", default: "2" },
    rebuild: { type: "boolean", default: false },
    dist: { type: "string" },
    "reduced-motion": { type: "boolean", default: false },
    tolerance: { type: "string", default: "0" },
    state: { type: "string", default: "focus,pressed" },
    target: { type: "string" },
    selector: { type: "string" },
    nth: { type: "string", default: "0" },
    all: { type: "boolean", default: false },
    "max-minutes": { type: "string", default: "10" },
    column: { type: "string", default: "220" },
    columns: { type: "string", default: "7" },
  },
});
const [command, ...args] = positionals;
// A stuck run ends itself; the exit takes its Chrome along.
setTimeout(
  () => {
    console.log(`stopped after ${flags["max-minutes"]} min (--max-minutes)`);
    process.exit(3);
  },
  Number(flags["max-minutes"]) * 60_000,
).unref();
const list = (text) =>
  text
    .split(",")
    .map((each) => each.trim())
    .filter(Boolean);
const slashed = (path) => resolve(path).replaceAll("\\", "/");

function chosenScreens() {
  if (!flags.screens) return screens;
  const patterns = list(flags.screens).map((each) => new RegExp(`^${each.replaceAll("*", ".*")}$`));
  const chosen = screens.filter(({ id }) => patterns.some((pattern) => pattern.test(id)));
  if (chosen.length === 0)
    throw new Error(`no screen matches ${flags.screens}; see: node harness.mjs list`);
  return chosen;
}

function chosenVariants() {
  const axes = flags.full
    ? {
        platform: ["ios", "android", "installed"],
        scheme: ["light", "dark"],
        width: [390, 320, 1440],
        appearance: list(flags.appearance),
        theme: list(flags.theme),
      }
    : {
        platform: list(flags.platform),
        scheme: list(flags.scheme),
        width: list(flags.width).map(Number),
        appearance: list(flags.appearance),
        theme: list(flags.theme),
      };
  for (const each of axes.platform)
    if (!platforms[each])
      throw new Error(`unknown platform ${each}: ${Object.keys(platforms).join(", ")}`);
  return axes.platform
    .flatMap((platform) =>
      axes.scheme.flatMap((scheme) =>
        axes.width.flatMap((width) =>
          axes.appearance.flatMap((appearance) =>
            axes.theme.map((theme) => ({
              platform,
              scheme,
              width,
              appearance,
              theme,
              motion: flags["reduced-motion"] ? "reduce" : "no-preference",
            })),
          ),
        ),
      ),
    )
    .filter(({ platform, theme }) => theme !== "custom" || platforms[platform].isTelegram);
}

// Runs `visit` for every screen of every variant over a few tabs of one Chrome.
async function overScreens(worktree, visit) {
  const root = slashed(worktree);
  const dist = flags.dist ? slashed(flags.dist) : await build(root, { rebuild: flags.rebuild });
  const server = await startServer({ worktree: root, dist });
  const chrome = await launchChrome();
  const queue = chosenVariants().flatMap((variant) =>
    chosenScreens()
      .filter((screen) => isShownIn(screen, variant))
      .map((screen) => ({ screen, variant })),
  );
  const total = queue.length;
  const failures = [];
  const started = Date.now();
  try {
    await Promise.all(
      Array.from({ length: Math.min(Number(flags.tabs), total) }, async () => {
        let tab = await chrome.openTab();
        for (let job = queue.shift(); job; job = queue.shift()) {
          const dpr = job.variant.width >= 1024 ? 1 : Number(flags.dpr);
          const attempt = async () => {
            const opened = await openScreen(tab, { server, dpr, ...job });
            await visit({ tab, opened, dpr, ...job });
          };
          try {
            await Promise.race([
              attempt(),
              new Promise((_, reject) => {
                setTimeout(() => reject(new Error("took over 25 s")), 25_000).unref();
              }),
            ]);
          } catch (error) {
            failures.push(`${nameOf(job.screen, job.variant)}: ${error.message}`);
            await tab.close().catch(() => {});
            tab = await chrome.openTab();
          }
        }
      }),
    );
  } finally {
    await chrome.close();
    server.close();
  }
  for (const problem of server.problems) console.log(`FAKE API ${problem}`);
  for (const failure of failures) console.log(`FAILED ${failure}`);
  console.log(
    `${total - failures.length} of ${total} screens in ${((Date.now() - started) / 1000).toFixed(1)} s`,
  );
  if (failures.length > 0) process.exitCode = 1;
}

async function shots([worktree, out]) {
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, versionFile), harnessVersion());
  await overScreens(worktree, async (job) => {
    await grow(job.tab, job.opened, job);
    writeFileSync(join(out, `${nameOf(job.screen, job.variant)}.png`), await capture(job.tab));
  });
}

const commands = {
  shots,
  list: async () => {
    for (const { id, scenario, on, shell } of screens)
      console.log([id, scenario, on, shell].filter(Boolean).join("  "));
  },
  diff: async (paths) =>
    (await import("./lib/diff.mjs")).diff(paths, { tolerance: Number(flags.tolerance) }),
  sheet: async (paths) =>
    (await import("./lib/sheet.mjs")).sheet(paths, {
      screens: flags.screens,
      column: Number(flags.column),
      columns: Number(flags.columns),
    }),
  contrast: async ([worktree]) =>
    (await import("./lib/contrast.mjs")).contrast({ overScreens, worktree, isAll: flags.all }),
  state: async ([worktree, out]) =>
    (await import("./lib/state.mjs")).state({
      overScreens,
      worktree,
      out,
      states: list(flags.state),
      target: flags.target,
      selector: flags.selector,
      nth: Number(flags.nth),
    }),
};

if (!commands[command]) {
  console.log(`node harness.mjs ${Object.keys(commands).join(" | ")} — see README.md`);
  process.exitCode = 2;
} else {
  await commands[command](args);
}
