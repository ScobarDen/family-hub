// Runs in the page before any of its scripts: a fixed clock, no motion, no network beyond the fake
// API, and a stand-in for telegram-web-app.js. Everything must stay self-contained.
export function preload(config) {
  if (!location.href.startsWith("http")) return;

  const RealDate = Date;
  window.Date = class Date extends RealDate {
    constructor(...args) {
      super(...(args.length === 0 ? [config.now] : args));
    }
    static now() {
      return config.now;
    }
  };
  if (globalThis.Temporal) {
    const { Now, Instant } = Temporal;
    const instant = () => Instant.fromEpochMilliseconds(config.now);
    const zoned = (zone = Now.timeZoneId()) => instant().toZonedDateTimeISO(zone);
    Object.defineProperties(Now, {
      instant: { value: instant },
      zonedDateTimeISO: { value: zoned },
      plainDateISO: { value: (z) => zoned(z).toPlainDate() },
      plainTimeISO: { value: (z) => zoned(z).toPlainTime() },
      plainDateTimeISO: { value: (z) => zoned(z).toPlainDateTime() },
    });
  }
  let seed = 1;
  Math.random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let uuids = 0;
  crypto.randomUUID = () => {
    uuids += 1;
    return `00000000-0000-4000-8000-${String(uuids).padStart(12, "0")}`;
  };

  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    return animate.call(this, frames, {
      ...(typeof options === "object" ? options : {}),
      duration: 0,
      delay: 0,
    });
  };
  const still = document.createElement("style");
  still.textContent =
    "*,*::before,*::after,*::backdrop{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}";

  const wanted = config.appearance;
  let hasRoot = false;
  new MutationObserver((_, observer) => {
    const root = document.documentElement;
    if (root && !hasRoot) {
      hasRoot = true;
      if (wanted !== "none") root.dataset.appearance = wanted;
      if (config.isTelegram) startTelegram(root);
    }
    if (document.head) {
      document.head.append(still);
      observer.disconnect();
    }
  }).observe(document, { childList: true, subtree: true });

  if (window.name !== "seeded") {
    localStorage.clear();
    sessionStorage.clear();
    window.name = "seeded";
    for (const [key, value] of Object.entries(config.storage)) localStorage.setItem(key, value);
  }

  window.__pending = 0;
  const realFetch = window.fetch;
  window.fetch = async (...args) => {
    window.__pending += 1;
    try {
      return await realFetch(...args);
    } finally {
      setTimeout(() => {
        window.__pending -= 1;
      });
    }
  };
  window.WebSocket = class FakeSocket extends EventTarget {
    constructor() {
      super();
      this.readyState = 1;
      setTimeout(() => {
        this.dispatchEvent(new Event("open"));
        this.dispatchEvent(new MessageEvent("message", { data: '{"versions":{}}' }));
      });
    }
    send() {}
    close() {
      this.readyState = 3;
      this.dispatchEvent(new CloseEvent("close"));
    }
  };
  if (navigator.serviceWorker) navigator.serviceWorker.register = () => new Promise(() => {});
  window.confirm = () => config.popup !== "cancel";
  window.alert = (text) => {
    window.__calls.push(["alert", text]);
  };
  window.open = (...args) => {
    window.__calls.push(["open", ...args]);
    return null;
  };
  window.__calls = [];

  if (!config.isTelegram) {
    // The real script loads outside Telegram too, with empty initData.
    window.Telegram = {
      WebApp: { initData: "", initDataUnsafe: {}, colorScheme: "light", platform: "unknown" },
    };
    return;
  }

  const params = new URLSearchParams(location.hash.slice(1));
  if (params.has("tgWebAppData")) sessionStorage.setItem("__launch", location.hash.slice(1));
  const launch = new URLSearchParams(sessionStorage.getItem("__launch") ?? "");
  const theme = JSON.parse(launch.get("tgWebAppThemeParams") ?? "{}");
  const initData = launch.get("tgWebAppData") ?? "";
  const isDark = config.scheme === "dark";

  function startTelegram(root) {
    const set = (name, value) => root.style.setProperty(name, value);
    set("--tg-color-scheme", config.scheme);
    for (const [name, value] of Object.entries(theme))
      set(`--tg-theme-${name.replaceAll("_", "-")}`, value);
    for (const side of ["top", "bottom", "left", "right"]) {
      set(
        `--tg-safe-area-inset-${side}`,
        side === "bottom" && launch.get("tgWebAppPlatform") === "ios" ? "34px" : "0px",
      );
      set(`--tg-content-safe-area-inset-${side}`, "0px");
    }
    set("--tg-viewport-height", "100vh");
    set("--tg-viewport-stable-height", "100vh");
  }

  const note =
    (name) =>
    (...args) => {
      window.__calls.push([name, ...args]);
    };
  const later = (callback, ...args) => queueMicrotask(() => callback?.(...args));
  const button = (name) => ({
    isVisible: false,
    show() {
      this.isVisible = true;
    },
    hide() {
      this.isVisible = false;
    },
    onClick(handler) {
      this.handler = handler;
      window[`__${name}`] = handler;
    },
    offClick() {},
  });
  const memory = new Map();
  const newer = (left, right) => {
    const [a, b] = [left, right].map((v) => v.split(".").map(Number));
    return a[0] - b[0] || (a[1] ?? 0) - (b[1] ?? 0);
  };
  const webApp = {
    initData,
    initDataUnsafe: { start_param: new URLSearchParams(initData).get("start_param") ?? undefined },
    version: launch.get("tgWebAppVersion"),
    platform: launch.get("tgWebAppPlatform"),
    colorScheme: isDark ? "dark" : "light",
    themeParams: theme,
    headerColor: theme.secondary_bg_color,
    backgroundColor: theme.bg_color,
    isExpanded: true,
    isActive: true,
    isVersionAtLeast(version) {
      return newer(this.version, version) >= 0;
    },
    setHeaderColor(color) {
      this.headerColor = color;
      note("setHeaderColor")(color);
    },
    setBackgroundColor: note("setBackgroundColor"),
    setBottomBarColor: note("setBottomBarColor"),
    ready() {},
    expand() {},
    close: note("close"),
    showAlert(text, callback) {
      note("showAlert")(text);
      later(callback);
    },
    showPopup(popup, callback) {
      note("showPopup")(popup);
      later(
        callback,
        config.popup === "cancel"
          ? null
          : (popup.buttons.find(({ type }) => type !== "cancel")?.id ?? null),
      );
    },
    requestWriteAccess: (callback) => later(callback, true),
    shareMessage: (_, callback) => later(callback, true),
    openTelegramLink: note("openTelegramLink"),
    openLink: note("openLink"),
    addToHomeScreen() {},
    checkHomeScreenStatus: (callback) => later(callback, "missed"),
    requestFullscreen() {},
    exitFullscreen() {},
    enableClosingConfirmation() {},
    disableClosingConfirmation() {},
    HapticFeedback: { impactOccurred() {}, notificationOccurred() {}, selectionChanged() {} },
    DeviceStorage: {
      setItem(key, value, callback) {
        memory.set(key, value);
        later(callback, null, true);
      },
      getItem(key, callback) {
        later(callback, null, memory.get(key) ?? null);
      },
      removeItem(key, callback) {
        memory.delete(key);
        later(callback, null, true);
      },
      clear(callback) {
        memory.clear();
        later(callback, null, true);
      },
    },
    BackButton: button("back"),
    SettingsButton: button("settings"),
    onEvent() {},
    offEvent() {},
  };
  window.Telegram = { WebApp: webApp };
}

// Helpers the driver calls from Node, installed with the preload.
export function helpers() {
  const isShown = (element) => {
    const box = element.getBoundingClientRect();
    return (
      box.width > 0 &&
      box.height > 0 &&
      getComputedStyle(element).visibility !== "hidden" &&
      !element.closest("[inert],[data-ending-style]")
    );
  };
  const scopeOf = () =>
    [...document.querySelectorAll("dialog[open],[role=dialog]")].filter(isShown).at(-1) ??
    document.body;
  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  const namesOf = (element) =>
    [
      element.getAttribute("aria-label"),
      element.labels?.[0] && element.labels[0].textContent,
      element.placeholder,
      element.innerText,
      element.textContent,
    ]
      .map(clean)
      .filter(Boolean);
  const targets =
    "button,a,input,textarea,select,summary,label,[role=button],[role=tab],[role=radio],[role=switch],[role=checkbox],[role=combobox],[role=option]";

  function find(name, { nth = 0, selector } = {}) {
    if (selector) return [...document.querySelectorAll(selector)].filter(isShown)[nth];
    const all = [...scopeOf().querySelectorAll(targets)].filter(
      (each) =>
        (isShown(each) || each.type === "file") &&
        !(each.tagName === "LABEL" && each.control && each.control.type !== "file"),
    );
    for (const matches of [(n) => n === name, (n) => n.startsWith(name), (n) => n.includes(name)]) {
      const found = all.filter((each) => namesOf(each).some(matches));
      if (found.length > nth) return found[nth];
    }
    return undefined;
  }

  const frame = () =>
    new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  async function until(probe, what, timeout = 5000) {
    const started = performance.now();
    for (;;) {
      const value = probe();
      if (value) return value;
      if (performance.now() - started > timeout)
        throw new Error(`${what}; on screen: ${clean(scopeOf().innerText).slice(0, 300)}`);
      await frame();
    }
  }

  // Quiet: nothing in flight, fonts and pictures in, no DOM change for a while.
  async function settle({ isHanging = false, quietMs = 60 } = {}) {
    let changedAt = performance.now();
    const observer = new MutationObserver(() => {
      changedAt = performance.now();
    });
    // Lazy pictures outside the window would load at a moment of their own.
    const loadLazy = () => {
      for (const image of document.querySelectorAll("img[loading=lazy]")) image.loading = "eager";
      return true;
    };
    observer.observe(document, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
    const isStill = () =>
      loadLazy() &&
      (isHanging || window.__pending === 0) &&
      document.fonts.status === "loaded" &&
      performance.now() - changedAt > quietMs &&
      [...document.images].every((image) => image.complete);
    await until(isStill, "never settled", 8000);
    observer.disconnect();
    await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
    await frame();
    await frame();
  }

  // How tall the window must be for the page, or the open sheet, to show without scrolling.
  function neededHeight() {
    const sheet = scopeOf();
    if (sheet === document.body) return document.documentElement.scrollHeight;
    if (sheet.tagName === "DIALOG") return innerHeight;
    const hidden = Math.max(
      0,
      ...[sheet, ...sheet.querySelectorAll("*")]
        .filter((each) => /auto|scroll/.test(getComputedStyle(each).overflowY))
        .map((each) => each.scrollHeight - each.clientHeight),
    );
    return hidden === 0 ? innerHeight : innerHeight + hidden;
  }

  function boxOf(element) {
    element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const { left, top, width, height } = element.getBoundingClientRect();
    const x = left + width / 2,
      y = top + height / 2;
    const hit = document.elementFromPoint(x, y);
    return {
      x,
      y,
      left,
      top,
      width,
      height,
      isHit:
        element === hit ||
        element.contains(hit) ||
        (hit?.contains(element) === true && hit.tagName === "LABEL"),
    };
  }

  window.__h = {
    find,
    until,
    settle,
    neededHeight,
    boxOf,
    scopeOf,
    namesOf,
    isShown,
    clean,
    targets,
  };
}
