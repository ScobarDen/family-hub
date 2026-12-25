import { context, noop } from "@reatom/core";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { memoryStorage } from "@/modules/session";

import { startApp, storageWearing } from "../app.fixtures.ts";
import type { AppDependencies } from "../app.model.ts";

const deviceKey = "family-hub:device";

beforeEach(() => {
  context.reset();
  vi.stubGlobal("history", { pushState: noop, replaceState: noop });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
  vi.useRealTimers();
});

async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0);
}

function refuse(): never {
  throw new DOMException("The operation is insecure.", "SecurityError");
}

const refusingStorage: AppDependencies["storage"] = {
  getItem: refuse,
  setItem: refuse,
  removeItem: refuse,
};

function relaunch(storage: AppDependencies["storage"]) {
  context.reset();

  return startApp({}, { storage });
}

describe("the Appearance of this device", () => {
  test("is Telegram's until the Member chooses", () => {
    const { app, wornAppearance } = startApp({});

    expect(app.home.appearance.current()).toBe("telegram");
    expect(wornAppearance()).toBeUndefined();
  });

  test("changes at once when the Member chooses Neo-brutalism", () => {
    const { app, wornAppearance } = startApp({});

    app.home.appearance.choose("neo-brutalism");

    expect(app.home.appearance.current()).toBe("neo-brutalism");
    expect(wornAppearance()).toBe("neo-brutalism");
  });

  test("is still the chosen one after a relaunch", () => {
    const storage = memoryStorage();

    startApp({}, { storage }).app.home.appearance.choose("neo-brutalism");

    const { app, wornAppearance } = relaunch(storage);

    expect(app.home.appearance.current()).toBe("neo-brutalism");
    expect(wornAppearance()).toBe("neo-brutalism");
  });

  test("returns to Telegram's and stays there after a relaunch", () => {
    const storage = storageWearing("neo-brutalism");
    const first = startApp({}, { storage });

    first.app.home.appearance.choose("telegram");
    expect(first.wornAppearance()).toBeUndefined();

    expect(relaunch(storage).app.home.appearance.current()).toBe("telegram");
  });

  test("is Telegram's when the device keeps a value the app does not know", () => {
    const { app, wornAppearance } = startApp({}, { storage: storageWearing("vaporwave") });

    expect(app.home.appearance.current()).toBe("telegram");
    expect(wornAppearance()).toBeUndefined();
  });

  test("is Telegram's when the device refuses to read its storage", () => {
    const { app, wornAppearance } = startApp({}, { storage: refusingStorage });

    expect(app.home.appearance.current()).toBe("telegram");
    expect(wornAppearance()).toBeUndefined();
  });

  test("changes until the next launch when the device refuses to keep it", () => {
    const { app, wornAppearance } = startApp({}, { storage: refusingStorage });

    app.home.appearance.choose("neo-brutalism");

    expect(app.home.appearance.current()).toBe("neo-brutalism");
    expect(wornAppearance()).toBe("neo-brutalism");
  });

  test("is chosen without a word to the server", async () => {
    const { app, requestCount } = startApp({});

    await settle();

    const sentAtLaunch = requestCount();

    app.home.appearance.choose("neo-brutalism");
    await settle();

    expect(requestCount()).toBe(sentAtLaunch);
  });

  test("outlives signing out of the Installed App", async () => {
    const storage = storageWearing("neo-brutalism");

    storage.setItem(deviceKey, JSON.stringify({ id: "device-1", credential: "credential" }));

    const { app } = startApp({}, { storage });

    await app.home.session.signOut();

    expect(storage.items.has(deviceKey)).toBe(false);
    expect(relaunch(storage).app.home.appearance.current()).toBe("neo-brutalism");
  });
});
