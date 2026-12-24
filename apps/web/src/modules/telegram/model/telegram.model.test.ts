import { context, noop } from "@reatom/core";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { fakeWebApp } from "../telegram.fixtures.ts";
import { reatomTelegram } from "./telegram.model.ts";

function pendingRead() {
  let resolve = noop;
  const read = new Promise<void>((done) => {
    resolve = done;
  });

  return { read, resolve };
}

beforeEach(() => {
  context.reset();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("keeps Telegram's placeholder until the first screen is read", async () => {
  const { webApp, calls } = fakeWebApp();
  const { read, resolve } = pendingRead();

  reatomTelegram(webApp).launch(read);
  await vi.advanceTimersByTimeAsync(100);
  expect(calls).toEqual(["expand"]);
  resolve();
  await vi.advanceTimersByTimeAsync(0);

  expect(calls).toEqual(["expand", "ready"]);
});

test("shows the app after about 300 ms when the read takes longer", async () => {
  const { webApp, calls } = fakeWebApp();

  reatomTelegram(webApp).launch(new Promise(noop));
  await vi.advanceTimersByTimeAsync(299);
  expect(calls).toEqual(["expand"]);
  await vi.advanceTimersByTimeAsync(1);

  expect(calls).toEqual(["expand", "ready"]);
});

test("shows the app once even when the read finishes after the 300 ms", async () => {
  const { webApp, calls } = fakeWebApp();
  const { read, resolve } = pendingRead();

  reatomTelegram(webApp).launch(read);
  await vi.advanceTimersByTimeAsync(300);
  resolve();
  await vi.advanceTimersByTimeAsync(0);

  expect(calls).toEqual(["expand", "ready"]);
});

describe("haptics", () => {
  test("gives each feedback Telegram's own way", () => {
    const { webApp, calls } = fakeWebApp();
    const { haptics } = reatomTelegram(webApp);

    haptics.select();
    haptics.success();
    haptics.warning();
    haptics.error();
    haptics.impact("medium");

    expect(calls).toEqual(["select", "success", "warning", "error", "impact medium"]);
  });

  test("lets the same feedback through once per 80 ms, and different ones at once", async () => {
    const { webApp, calls } = fakeWebApp();
    const { haptics } = reatomTelegram(webApp);

    haptics.success();
    haptics.success();
    haptics.select();
    await vi.advanceTimersByTimeAsync(79);
    haptics.success();
    await vi.advanceTimersByTimeAsync(1);
    haptics.success();

    expect(calls).toEqual(["success", "select", "success"]);
  });

  test("stays silent on a client older than 6.1", () => {
    const { webApp, calls } = fakeWebApp({ version: "6.0" });
    const { haptics } = reatomTelegram(webApp);

    haptics.success();
    haptics.select();

    expect(calls).toEqual([]);
  });
});

describe("home screen, full screen and closing confirmation", () => {
  test("reach Telegram on a client that has them", async () => {
    const { webApp, calls } = fakeWebApp({ version: "8.0" });
    const telegram = reatomTelegram(webApp);

    telegram.addToHomeScreen();
    telegram.requestFullscreen();
    telegram.exitFullscreen();
    telegram.enableClosingConfirmation();
    telegram.disableClosingConfirmation();

    expect(calls).toEqual([
      "addToHomeScreen",
      "requestFullscreen",
      "exitFullscreen",
      "enableClosingConfirmation",
      "disableClosingConfirmation",
    ]);
    await expect(telegram.checkHomeScreenStatus()).resolves.toBe("missed");
  });

  test("stay silent on a client older than 8.0, and the home screen reads as unsupported", async () => {
    const { webApp, calls } = fakeWebApp({ version: "7.10" });
    const telegram = reatomTelegram(webApp);

    telegram.addToHomeScreen();
    telegram.requestFullscreen();
    telegram.exitFullscreen();
    telegram.enableClosingConfirmation();

    expect(calls).toEqual(["enableClosingConfirmation"]);
    await expect(telegram.checkHomeScreenStatus()).resolves.toBe("unsupported");
  });

  test("leaves closing confirmation off on a client older than 6.2", () => {
    const { webApp, calls } = fakeWebApp({ version: "6.1" });
    const telegram = reatomTelegram(webApp);

    telegram.enableClosingConfirmation();
    telegram.disableClosingConfirmation();

    expect(calls).toEqual([]);
  });
});

describe("the header's colour", () => {
  test("reaches Telegram from 6.9 on", () => {
    const { webApp, headerColors } = fakeWebApp({ version: "6.9" });

    reatomTelegram(webApp).setHeaderColor("#ff6bb0");

    expect(headerColors).toEqual(["#ff6bb0"]);
  });

  test("stays Telegram's own on a client older than 6.9", () => {
    const { webApp, headerColors } = fakeWebApp({ version: "6.8" });
    const telegram = reatomTelegram(webApp);

    telegram.setHeaderColor("#ff6bb0");
    telegram.setHeaderColor(undefined);

    expect(headerColors).toEqual([]);
  });

  test("goes back to the theme's background, which then follows the theme", () => {
    const { webApp, headerColors } = fakeWebApp();
    const telegram = reatomTelegram(webApp);

    telegram.setHeaderColor("#ff6bb0");
    telegram.setHeaderColor(undefined);

    expect(headerColors).toEqual(["#ff6bb0", "bg_color"]);
  });

  test("goes back to the colour set for the bot in BotFather", () => {
    const { webApp, headerColors } = fakeWebApp({ headerColor: "#123456" });
    const telegram = reatomTelegram(webApp);

    telegram.setHeaderColor("#ff6bb0");
    telegram.setHeaderColor(undefined);

    expect(headerColors).toEqual(["#ff6bb0", "#123456"]);
  });

  test("is left alone while nobody has changed it", () => {
    const { webApp, headerColors } = fakeWebApp();

    reatomTelegram(webApp).setHeaderColor(undefined);

    expect(headerColors).toEqual([]);
  });
});
