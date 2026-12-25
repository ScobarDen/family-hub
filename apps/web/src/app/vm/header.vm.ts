import { computed, effect } from "@reatom/core";

import type { AppearanceModel } from "@/modules/member-settings";
import { neoBrutalismColors, type NavigationTab } from "@/modules/sections";
import type { Telegram } from "@/modules/telegram";

type HeaderDependencies = {
  telegram: Pick<Telegram, "colorScheme" | "isFullscreenAsked" | "setHeaderColor">;
  appearance: Pick<AppearanceModel, "current">;
  // undefined before sign-in, where no screen has a section's header.
  section: () => NavigationTab | undefined;
};

const photoViewerColor = "#000000";

function colorOf({ telegram, appearance, section }: HeaderDependencies): string | undefined {
  if (appearance.current() === "telegram") {
    return undefined;
  }

  if (telegram.isFullscreenAsked()) {
    return photoViewerColor;
  }

  const { page, headers } = neoBrutalismColors[telegram.colorScheme()];
  const shown = section();

  return shown === undefined ? page : headers[shown];
}

export function reatomHeader(dependencies: HeaderDependencies) {
  const color = computed(() => colorOf(dependencies), "header.color");

  return {
    follow: () =>
      effect(() => {
        dependencies.telegram.setHeaderColor(color());
      }, "header.follow"),
  };
}
