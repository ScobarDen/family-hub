import { action, atom } from "@reatom/core";

import type { Haptics } from "@/modules/telegram";

export type Appearance = "telegram" | "neo-brutalism";

export type AppearanceDocument = { documentElement: Pick<HTMLElement, "dataset"> };

type AppearanceStorage = Pick<Storage, "getItem" | "setItem">;

type AppearanceDependencies = {
  document: AppearanceDocument;
  storage: AppearanceStorage;
  telegram: { isInTelegram: boolean; haptics: Pick<Haptics, "select"> };
};

// The head script of index.html reads the same key and value before the first paint: change both.
const storageKey = "family-hub:appearance";
const stored = "neo-brutalism" satisfies Appearance;

const choices: Array<{ value: Appearance; label: string }> = [
  { value: "telegram", label: "Как в Telegram" },
  { value: "neo-brutalism", label: "Необрутализм" },
];

function keptIn(storage: AppearanceStorage): Appearance {
  try {
    return storage.getItem(storageKey) === stored ? stored : "telegram";
  } catch {
    return "telegram";
  }
}

// A device that refuses its storage wears the choice until the next launch.
function keepIn(storage: AppearanceStorage, appearance: Appearance): void {
  try {
    storage.setItem(storageKey, appearance);
  } catch {
    // Nothing to tell the Member: the choice is already on screen.
  }
}

function wear({ documentElement }: AppearanceDocument, appearance: Appearance): void {
  if (appearance === "telegram") {
    delete documentElement.dataset["appearance"];
  } else {
    documentElement.dataset["appearance"] = appearance;
  }
}

export function reatomAppearance({ document, storage, telegram }: AppearanceDependencies) {
  const current = atom(keptIn(storage), "memberSettings.appearance");

  wear(document, current());

  return {
    current: () => current(),
    choices,
    hint: telegram.isInTelegram
      ? "Меняет вид только в Telegram на этом устройстве. Светлый или тёмный вариант приходит из Telegram."
      : "Меняет вид только этого приложения на этом устройстве. Светлый или тёмный вариант берётся из системы.",

    choose: action((appearance: Appearance) => {
      telegram.haptics.select();
      current.set(appearance);
      wear(document, appearance);
      keepIn(storage, appearance);
    }, "memberSettings.appearance.choose"),
  };
}

export type AppearanceModel = ReturnType<typeof reatomAppearance>;
