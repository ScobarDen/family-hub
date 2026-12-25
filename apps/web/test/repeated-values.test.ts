import { context } from "@reatom/core";
import { describe, expect, test, vi } from "vite-plus/test";

import { reatomAppearance } from "@/modules/member-settings/vm/appearance.vm.ts";
import { neoBrutalismColors } from "@/modules/sections";

import { launchPage } from "./launch-page.ts";
import { tokensOf } from "./style-tokens.ts";

const schemes = ["light", "dark"] as const;

const neoBrutalism = {
  light: [":root", '[data-appearance="neo-brutalism"]'],
  dark: [
    ":root",
    ".dark",
    '[data-appearance="neo-brutalism"]',
    '.dark[data-appearance="neo-brutalism"]',
  ],
};

const installedApp = {
  light: [":root", '[data-shell="installed"]'],
  dark: [":root", ".dark", '[data-shell="installed"]', '.dark[data-shell="installed"]'],
};

function storedChoice(): Record<string, string> {
  const stored: Record<string, string> = {};

  context.start(() => {
    reatomAppearance({
      document: { documentElement: { dataset: {} } },
      storage: {
        getItem: () => null,
        setItem: (key, value) => {
          stored[key] = value;
        },
      },
      telegram: { isInTelegram: false, haptics: { select: vi.fn<() => void>() } },
    }).choose("neo-brutalism");
  });

  return stored;
}

describe.each(schemes)("values repeated outside styles.css, %s scheme", (scheme) => {
  test("neoBrutalismColors names the page and every header as the tokens do", () => {
    const { page, headers } = neoBrutalismColors[scheme];
    const headerTokens = Object.keys(headers).map((section) => [
      section,
      tokensOf(...neoBrutalism[scheme], `[data-section="${section}"]`)("--section"),
    ]);

    expect(page).toBe(tokensOf(...neoBrutalism[scheme])("--page"));
    expect(headers).toEqual(Object.fromEntries(headerTokens));
  });

  test("the Installed App's first paint wears the page colour of the Telegram look", () => {
    const launch = launchPage({ system: scheme });
    const page = tokensOf(...installedApp[scheme])("--page");

    expect(launch.appearance).toBeUndefined();
    expect(launch.background).toBe(page);
    expect(launch.barColors[schemes.indexOf(scheme)]).toBe(page);
  });

  test("the first paint wears the Appearance the Profile stored", () => {
    const launch = launchPage({ system: scheme, stored: storedChoice() });
    const page = tokensOf(...neoBrutalism[scheme])("--page");

    expect(launch.appearance).toBe("neo-brutalism");
    expect(launch.background).toBe(page);
    expect(launch.barColors).toEqual([page, page]);
  });

  test("a reload inside Telegram follows Telegram's scheme and drops the Installed App's paint", () => {
    const system = scheme === "dark" ? "light" : "dark";
    const launch = launchPage({ system, stored: storedChoice(), telegram: scheme });

    expect(launch).toEqual({
      appearance: "neo-brutalism",
      background: "",
      isDark: scheme === "dark",
      barColors: schemes.map((each) => tokensOf(...installedApp[each])("--page")),
      addedMetas: [],
    });
  });
});
