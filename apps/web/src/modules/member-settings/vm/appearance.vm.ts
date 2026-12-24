import { atom } from "@reatom/core";

export type Appearance = "telegram" | "neo-brutalism";

export type AppearanceDocument = { documentElement: Pick<HTMLElement, "dataset"> };

export function reatomAppearance({ documentElement }: AppearanceDocument) {
  return atom<Appearance>(
    documentElement.dataset["appearance"] === "neo-brutalism" ? "neo-brutalism" : "telegram",
    "memberSettings.appearance",
  );
}

export type AppearanceModel = ReturnType<typeof reatomAppearance>;
