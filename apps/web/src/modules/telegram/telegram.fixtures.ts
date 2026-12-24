import { noop } from "@reatom/core";

import type { ClosingConfirmation, Fullscreen, Haptics, HomeScreen } from "./telegram.lib.ts";
import type {
  ColorScheme,
  DeviceStorage,
  HapticImpact,
  HapticNotification,
  HomeScreenStatus,
  TelegramButton,
  TelegramWebApp,
} from "./telegram.types.ts";

// Telegram answers storage calls later, never inside the call.
function answer(callback: (() => void) | undefined, isSilent = false): void {
  if (callback !== undefined && !isSilent) {
    queueMicrotask(callback);
  }
}

export type FakeDeviceStorage = {
  deviceStorage: DeviceStorage | undefined;
  items: Map<string, string>;
  isWriteFailing: boolean;
};

export function fakeDeviceStorage({
  isSupported = true,
  isWriteFailing = false,
  isSilent = false,
}: {
  isSupported?: boolean;
  isWriteFailing?: boolean;
  // A client whose DeviceStorage never calls back.
  isSilent?: boolean;
} = {}): FakeDeviceStorage {
  const items = new Map<string, string>();

  const fake: FakeDeviceStorage = { deviceStorage: undefined, items, isWriteFailing };

  const deviceStorage: DeviceStorage = {
    setItem(key, value, callback) {
      if (fake.isWriteFailing) {
        answer(callback && (() => callback("QUOTA_EXCEEDED")), isSilent);

        return;
      }

      items.set(key, value);
      answer(callback && (() => callback(null, true)), isSilent);
    },
    getItem(key, callback) {
      answer(() => callback(null, items.get(key) ?? null), isSilent);
    },
    removeItem(key, callback) {
      items.delete(key);
      answer(callback && (() => callback(null, true)), isSilent);
    },
    clear(callback) {
      items.clear();
      answer(callback && (() => callback(null, true)), isSilent);
    },
  };

  fake.deviceStorage = isSupported ? deviceStorage : undefined;

  return fake;
}

// Records every feedback in order, as the ViewModel asked for it, before the wrapper's throttle.
export type FakeHaptics = Haptics & { felt: string[] };

export function fakeHaptics(): FakeHaptics {
  const felt: string[] = [];

  function record(feedback: string): void {
    felt.push(feedback);
  }

  return {
    felt,
    select: () => {
      record("select");
    },
    success: () => {
      record("success");
    },
    warning: () => {
      record("warning");
    },
    error: () => {
      record("error");
    },
    impact: (style) => {
      record(`impact ${style}`);
    },
  };
}

export type FakeWindow = HomeScreen & Fullscreen & ClosingConfirmation & { calls: string[] };

export function fakeWindow({
  homeScreenStatus = "missed",
}: { homeScreenStatus?: HomeScreenStatus } = {}): FakeWindow {
  const calls: string[] = [];

  function record(call: string): () => void {
    return () => {
      calls.push(call);
    };
  }

  return {
    calls,
    addToHomeScreen: record("addToHomeScreen"),
    checkHomeScreenStatus: async () => {
      calls.push("checkHomeScreenStatus");

      return homeScreenStatus;
    },
    requestFullscreen: record("requestFullscreen"),
    exitFullscreen: record("exitFullscreen"),
    isClosingConfirmationEnabled: () =>
      calls.findLast((call) => call.endsWith("ClosingConfirmation")) ===
      "enableClosingConfirmation",
    enableClosingConfirmation: record("enableClosingConfirmation"),
    disableClosingConfirmation: record("disableClosingConfirmation"),
  };
}

const button: TelegramButton = { show: noop, hide: noop, onClick: noop, offClick: noop };

const telegramBackground = "#ffffff";

const silentStorage: DeviceStorage = {
  setItem: noop,
  getItem: noop,
  removeItem: noop,
  clear: noop,
};

function fakeThemeEvents() {
  const handlers = new Set<() => void>();

  return {
    onEvent: (_event: string, handler: () => void) => handlers.add(handler),
    offEvent: (_event: string, handler: () => void) => handlers.delete(handler),
    emit: () => {
      for (const handler of handlers) {
        handler();
      }
    },
  };
}

function recordedInto(calls: string[]) {
  return {
    ready: () => calls.push("ready"),
    expand: () => calls.push("expand"),
    addToHomeScreen: () => calls.push("addToHomeScreen"),
    requestFullscreen: () => calls.push("requestFullscreen"),
    exitFullscreen: () => calls.push("exitFullscreen"),
    enableClosingConfirmation: () => calls.push("enableClosingConfirmation"),
    disableClosingConfirmation: () => calls.push("disableClosingConfirmation"),
    HapticFeedback: {
      impactOccurred: (style: HapticImpact) => calls.push(`impact ${style}`),
      notificationOccurred: (type: HapticNotification) => calls.push(type),
      selectionChanged: () => calls.push("select"),
    },
  };
}

type FakeClient = {
  version?: string;
  initData?: string;
  deviceStorage?: DeviceStorage;
  // Another colour than the theme's background is one set for the bot in BotFather.
  headerColor?: string;
};

const unanswered = {
  showAlert: noop,
  showPopup: noop,
  requestWriteAccess: noop,
  shareMessage: noop,
  openTelegramLink: noop,
  openLink: noop,
};

export function fakeWebApp({
  version = "9.0",
  initData = "",
  deviceStorage = silentStorage,
  headerColor = telegramBackground,
}: FakeClient = {}) {
  const calls: string[] = [];
  const headerColors: string[] = [];
  const themeEvents = fakeThemeEvents();
  const webApp: TelegramWebApp = {
    initData,
    initDataUnsafe: {},
    platform: "ios",
    colorScheme: "light",
    themeParams: { bg_color: telegramBackground },
    headerColor,
    setHeaderColor: (color) => headerColors.push(color),
    ...recordedInto(calls),
    ...unanswered,
    isVersionAtLeast: (wanted) => Number.parseFloat(version) >= Number.parseFloat(wanted),
    checkHomeScreenStatus: (callback) => callback?.("missed"),
    DeviceStorage: deviceStorage,
    BackButton: button,
    SettingsButton: button,
    onEvent: themeEvents.onEvent,
    offEvent: themeEvents.offEvent,
  };

  return {
    webApp,
    calls,
    // Every colour the app asked Telegram's header to take, in order.
    headerColors,
    turnTheme: (colorScheme: ColorScheme) => {
      webApp.colorScheme = colorScheme;
      themeEvents.emit();
    },
  };
}
