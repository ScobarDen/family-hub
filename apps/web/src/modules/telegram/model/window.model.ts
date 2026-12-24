import { action, reatomBoolean } from "@reatom/core";

import type { TelegramWebApp } from "../telegram.types.ts";

// setHeaderColor is there from 6.1, but takes any colour only from 6.9.
export const headerColorVersion = "6.9";
export const closingConfirmationVersion = "6.2";
const fullscreenVersion = "8.0";

// Telegram names the theme's colour by its value, but only the keyword keeps following the theme.
function ownHeaderColorOf({ headerColor, themeParams }: TelegramWebApp): string {
  return headerColor === undefined || headerColor === themeParams.bg_color
    ? "bg_color"
    : headerColor;
}

function reatomHeaderColor(webApp: TelegramWebApp) {
  const isAvailable = webApp.isVersionAtLeast(headerColorVersion);
  let ownColor: string | undefined;

  // undefined gives the header back the colour it had before the app changed it.
  return action((color: string | undefined) => {
    if (!isAvailable) {
      return;
    }

    if (color !== undefined) {
      ownColor ??= ownHeaderColorOf(webApp);
      webApp.setHeaderColor(color);
    } else if (ownColor !== undefined) {
      webApp.setHeaderColor(ownColor);
      ownColor = undefined;
    }
  }, "telegram.setHeaderColor");
}

export function reatomWindow(webApp: TelegramWebApp) {
  const hasFullscreen = webApp.isVersionAtLeast(fullscreenVersion);
  const hasClosingConfirmation = webApp.isVersionAtLeast(closingConfirmationVersion);
  const isClosingConfirmationEnabled = reatomBoolean(
    false,
    "telegram.isClosingConfirmationEnabled",
  );
  const isFullscreenAsked = reatomBoolean(false, "telegram.isFullscreenAsked");

  return {
    setHeaderColor: reatomHeaderColor(webApp),
    // On a client without full screen too: what asked for it still covers the whole app.
    isFullscreenAsked: () => isFullscreenAsked(),
    requestFullscreen: action(() => {
      isFullscreenAsked.setTrue();

      if (hasFullscreen) {
        webApp.requestFullscreen();
      }
    }, "telegram.requestFullscreen"),
    exitFullscreen: action(() => {
      isFullscreenAsked.setFalse();

      if (hasFullscreen) {
        webApp.exitFullscreen();
      }
    }, "telegram.exitFullscreen"),
    isClosingConfirmationEnabled: () => isClosingConfirmationEnabled(),
    enableClosingConfirmation: action(() => {
      isClosingConfirmationEnabled.setTrue();

      if (hasClosingConfirmation) {
        webApp.enableClosingConfirmation();
      }
    }, "telegram.enableClosingConfirmation"),
    disableClosingConfirmation: action(() => {
      isClosingConfirmationEnabled.setFalse();

      if (hasClosingConfirmation) {
        webApp.disableClosingConfirmation();
      }
    }, "telegram.disableClosingConfirmation"),
  };
}
