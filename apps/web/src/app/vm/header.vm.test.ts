import { context, noop } from "@reatom/core";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import type { Pet, Photo } from "@family-hub/contract";

import { startApp, storageWearing } from "../app.fixtures.ts";

const buick: Pet = {
  id: "pet-1",
  name: "Бьюик",
  species: "dog",
  breed: "Бигль",
  sex: "male",
  birthDate: "2022-05-14",
  chipNumber: null,
  notes: null,
  archivedAt: null,
  memo: { food: null, clinic: null, important: null, updatedAt: null, updatedBy: null },
  avatar: null,
};

const parkPhoto: Photo = {
  id: "photo-1",
  takenAt: null,
  urls: { thumb: "/thumb.jpg", medium: "/medium.jpg", full: "/full.jpg" },
  canDelete: false,
};

function inNeoBrutalism() {
  return { storage: storageWearing("neo-brutalism") };
}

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

describe("Telegram's header in Neo-brutalism", () => {
  test("wears the colour of the section on screen", async () => {
    const { app, headerColors } = startApp({}, inNeoBrutalism());

    await settle();
    expect(headerColors.at(-1)).toBe("#ff6bb0");

    app.home.navigation.openModule("tasks");
    await settle();
    expect(headerColors.at(-1)).toBe("#5fd98a");

    app.home.navigation.openModule("feed");
    await settle();
    expect(headerColors.at(-1)).toBe("#7db2ff");
  });

  test("keeps the section's colour on its inner screens", async () => {
    const { app, headerColors } = startApp({ "GET /api/pets": () => [buick] }, inNeoBrutalism());

    app.home.navigation.openPet("pet-1");
    await settle();
    expect(headerColors.at(-1)).toBe("#ff9f4a");

    app.home.navigation.openModule("tasks");
    app.home.tasks.add();
    await settle();
    expect(headerColors.at(-1)).toBe("#5fd98a");
  });

  test("follows the light or dark theme where the header is neutral", async () => {
    const { app, headerColors, turnTheme } = startApp({}, inNeoBrutalism());

    app.home.navigation.openProfile();
    await settle();
    expect(headerColors.at(-1)).toBe("#ffffff");

    turnTheme("dark");
    await settle();
    expect(headerColors.at(-1)).toBe("#413c55");
  });

  test("is the page's colour on a screen with no section", async () => {
    const { headerColors } = startApp(
      { "POST /api/session": () => ({ status: "stranger", familyRequest: "none" }) },
      inNeoBrutalism(),
    );

    await settle();

    expect(headerColors.at(-1)).toBe("#e9e7f8");
  });

  test("is black over the photo viewer and the section's again after it", async () => {
    const { app, headerColors } = startApp({}, inNeoBrutalism());

    app.home.navigation.openModule("feed");
    app.home.feed.viewer.open([parkPhoto], parkPhoto.id);
    await settle();
    expect(headerColors.at(-1)).toBe("#000000");

    app.home.feed.viewer.close();
    await settle();
    expect(headerColors.at(-1)).toBe("#7db2ff");
  });

  test("is Telegram's own again once the Member returns to the Telegram look", async () => {
    const { app, headerColors } = startApp({}, inNeoBrutalism());

    await settle();
    app.home.appearance.choose("telegram");
    await settle();
    app.home.navigation.openModule("tasks");
    await settle();

    expect(headerColors.at(-1)).toBe("bg_color");
  });
});

test("wears the section's colour as soon as the Member chooses Neo-brutalism", async () => {
  const { app, headerColors } = startApp({});

  app.home.navigation.openModule("tasks");
  await settle();
  app.home.appearance.choose("neo-brutalism");
  await settle();

  expect(headerColors).toEqual(["#5fd98a"]);
});

test("the Telegram look never touches Telegram's header", async () => {
  const { app, headerColors } = startApp({});

  await settle();
  app.home.navigation.openModule("tasks");
  await settle();

  expect(headerColors).toEqual([]);
});
