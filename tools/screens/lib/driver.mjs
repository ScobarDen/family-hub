import { themes, platforms, heights, wideFrom, appearanceStorage } from "../config.mjs";
import { NOW } from "./fixtures.mjs";
import { helpers, preload } from "./preload.mjs";

const json = JSON.stringify;

export const nameOf = (screen, variant) =>
  [
    screen.id,
    [
      variant.platform,
      variant.scheme,
      variant.width,
      variant.appearance,
      ...(variant.theme === "custom" ? ["custom"] : []),
    ].join("-"),
  ].join("__");

export const isShownIn = (screen, variant) => {
  const isWide = variant.width >= wideFrom;
  const { isTelegram } = platforms[variant.platform];
  return (
    !(screen.on === "narrow" && isWide) &&
    !(screen.on === "wide" && !isWide) &&
    !(screen.shell === "telegram" && !isTelegram) &&
    !(screen.shell === "installed" && isTelegram)
  );
};

function launchUrl(server, screen, variant) {
  const { isTelegram, platform } = platforms[variant.platform];
  const url = new URL(`${server.base}${screen.path ?? ""}`, server.origin);
  if (!isTelegram) {
    if (screen.start) url.searchParams.set("open", screen.start);
    return url.href;
  }
  const initData = new URLSearchParams({
    query_id: "AAH",
    user: json({ id: 1, first_name: "Денис" }),
    ...(screen.start ? { start_param: screen.start } : {}),
    hash: "abc",
  });
  const theme = (variant.theme === "custom" ? themes.custom : themes[platform])[variant.scheme];
  url.hash = new URLSearchParams({
    tgWebAppData: initData.toString(),
    tgWebAppVersion: "9.1",
    tgWebAppPlatform: platform,
    tgWebAppThemeParams: json(theme),
  }).toString();
  return url.href;
}

function pageOf(tab, { isHanging }) {
  const find = (name, options = {}) => `__h.find(${json(name)}, ${json(options)})`;
  const settle = (options = {}) => tab.evaluate(`__h.settle(${json({ isHanging, ...options })})`);
  const boxOf = (name, options) =>
    tab.evaluate(
      `__h.until(() => ${find(name, options)}, ${json(`no element «${name ?? options?.selector}»`)}).then((e) => __h.boxOf(e))`,
    );
  const mouse = (type, { x, y }, extra = {}) =>
    tab.call("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, ...extra });

  // Off the page's controls, so no hover stays behind; a press let go out there clicks nothing.
  async function leave(isPressed = false) {
    await mouse("mouseMoved", { x: 0, y: 0 }, { button: isPressed ? "left" : "none" });
    if (isPressed) await mouse("mouseReleased", { x: 0, y: 0 });
    await tab.evaluate("document.activeElement?.blur()");
  }

  return {
    evaluate: tab.evaluate,
    settle,
    leave,
    locate: boxOf,
    // A tap by accessible name: exact, then by its start, then by a part; the open sheet goes first.
    async tap(name, options) {
      const box = await boxOf(name, options);
      if (box.isHit) {
        await mouse("mousePressed", box);
        await mouse("mouseReleased", box);
        await mouse("mouseMoved", { x: 0, y: 0 }, { button: "none" });
      } else {
        await tab.evaluate(`${find(name, options)}.click()`);
      }
      await settle();
    },
    async press(name, options) {
      const box = await boxOf(name, options);
      await mouse("mouseMoved", box, { button: "none" });
      await mouse("mousePressed", box);
      return box;
    },
    async hover(name, options) {
      const box = await boxOf(name, options);
      await mouse("mouseMoved", box, { button: "none" });
      return box;
    },
    // By keyboard, so :focus-visible applies.
    async focus(name, options) {
      await tab.call("Input.dispatchKeyEvent", {
        type: "keyDown",
        key: "Shift",
        code: "ShiftLeft",
        windowsVirtualKeyCode: 16,
      });
      await tab.call("Input.dispatchKeyEvent", {
        type: "keyUp",
        key: "Shift",
        code: "ShiftLeft",
        windowsVirtualKeyCode: 16,
      });
      const box = await boxOf(name, options);
      await tab.evaluate(
        `${find(name, options)}.focus({ focusVisible: true, preventScroll: true })`,
      );
      return box;
    },
    async fill(name, text, options) {
      await tab.evaluate(`__h.until(() => ${find(name, options)}, ${json(`no field «${name}»`)}).then((e) => {
        const field = e.control ?? e;
        const proto = field.tagName === "TEXTAREA" ? HTMLTextAreaElement : field.tagName === "SELECT" ? HTMLSelectElement : HTMLInputElement;
        Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(field, ${json(text)});
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      })`);
      await settle();
    },
    // Hands a generated picture to a file input, as a pick from the gallery would.
    async pickPhoto({ nth = 0, count = 1 } = {}) {
      await tab.evaluate(`(async () => {
        const input = await __h.until(() => [...__h.scopeOf().querySelectorAll("input[type=file]")][${nth}], "no file input");
        const canvas = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
        canvas.getContext("2d").fillRect(0, 0, 64, 64);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg"));
        const files = new DataTransfer();
        for (let i = 0; i < ${count}; i += 1) files.items.add(new File([blob], "photo.jpg", { type: "image/jpeg" }));
        input.files = files.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      })()`);
      await settle({ quietMs: 200 });
    },
    see: (text) =>
      tab.evaluate(
        `__h.until(() => __h.clean(document.body.innerText).includes(${json(text)}) || __h.clean(document.body.textContent).includes(${json(text)}), ${json(`no text «${text}»`)}).then(() => true)`,
      ),
    scroll: async (y) => {
      await tab.evaluate(`scrollTo(0, ${y})`);
      await settle();
    },
  };
}

const metrics = (tab, { width, dpr, height }) =>
  tab.call("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: dpr,
    mobile: false,
  });

// Opens a screen in the tab and walks its steps; the caller captures or measures it.
export async function openScreen(tab, { server, screen, variant, dpr }) {
  const target = platforms[variant.platform];
  const scenario = screen.scenario ?? "";
  const height = heights[variant.width] ?? 844;
  const signedIn =
    !target.isTelegram && !screen.signedOut
      ? { "family-hub:device": json({ id: "device-1", credential: "credential" }) }
      : {};
  const config = {
    now: NOW,
    isTelegram: target.isTelegram,
    scheme: variant.scheme,
    appearance: variant.appearance,
    popup: screen.popup ?? "confirm",
    storage: { ...signedIn, ...appearanceStorage[variant.appearance], ...screen.storage },
  };

  await tab.call("Page.navigate", { url: "about:blank" });
  await tab.call("Emulation.setUserAgentOverride", {
    userAgent: target.userAgent,
    acceptLanguage: "ru-RU",
    platform: target.platform === "ios" ? "iPhone" : "Linux armv8l",
  });
  await tab.call("Emulation.setTimezoneOverride", { timezoneId: "Europe/Moscow" });
  await tab.call("Emulation.setLocaleOverride", { locale: "ru-RU" }).catch(() => {});
  await tab.call("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-color-scheme", value: variant.scheme },
      { name: "prefers-reduced-motion", value: variant.motion ?? "no-preference" },
    ],
  });
  await tab.call("Emulation.setFocusEmulationEnabled", { enabled: true });
  await metrics(tab, { width: variant.width, height, dpr });
  await tab.call("Network.setCookie", {
    url: server.origin,
    name: "scenario",
    value: encodeURIComponent(scenario),
  });
  if (tab.preloadId)
    await tab.call("Page.removeScriptToEvaluateOnNewDocument", { identifier: tab.preloadId });
  // A page left by its own reload keeps window.name, so storage is seeded once per screen.
  await tab.evaluate('window.name = ""');
  const { identifier } = await tab.call("Page.addScriptToEvaluateOnNewDocument", {
    source: `(${helpers})();(${preload})(${json(config)});`,
  });
  tab.preloadId = identifier;

  const loaded = new Promise((resolve) => {
    const off = tab.on("Page.loadEventFired", () => {
      off();
      resolve();
    });
  });
  await tab.call("Page.navigate", { url: launchUrl(server, screen, variant) });
  await loaded;

  const page = pageOf(tab, { isHanging: /\bhang/.test(scenario) });
  await page.evaluate(
    `__h.until(() => document.querySelector("#root")?.childElementCount, "the app rendered nothing").then(() => true)`,
  );
  await page.settle();
  if (screen.see) await page.see(screen.see);
  await screen.steps?.(page, variant);

  const worn = await page.evaluate("document.documentElement.dataset.appearance ?? 'none'");
  if (worn !== variant.appearance && !screen.changesAppearance)
    throw new Error(
      `appearance on <html> is «${worn}», wanted «${variant.appearance}» (see appearanceStorage in config.mjs)`,
    );
  return { page, height };
}

export async function grow(tab, { page, height }, { screen, variant, dpr }) {
  if (screen.fold) return;
  let current = height;
  for (let tries = 0; tries < 3; tries += 1) {
    const needed = Math.min(Math.ceil(await page.evaluate("__h.neededHeight()")), 6000);
    if (needed <= current) return;
    current = needed;
    await metrics(tab, { width: variant.width, height: current, dpr });
    await page.settle({ quietMs: 30 });
  }
}

export async function capture(tab, clip) {
  const { data } = await tab.call("Page.captureScreenshot", {
    format: "png",
    optimizeForSpeed: true,
    ...(clip ? { clip: { ...clip, scale: 1 } } : {}),
  });
  return Buffer.from(data, "base64");
}
