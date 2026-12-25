import type { DeviceStorage } from "../telegram.types.ts";

// The cache has a prefix of its own: «family-hub:» also holds the Device, which clear() must keep.
const storagePrefix = "family-hub:cache:";
const appPrefix = "family-hub:";
const layoutKey = "family-hub:storage-layout";
const layout = "2";
const keptAcrossLayouts = new Set(["family-hub:device", "family-hub:appearance", layoutKey]);

// Telegram's DeviceStorage answers later, never inside the call; so does this one.
function answerLater<Result>(
  callback: ((error: string | null, result?: Result) => void) | undefined,
  read: () => Result,
): void {
  queueMicrotask(() => {
    try {
      callback?.(null, read());
    } catch (error) {
      callback?.(String(error));
    }
  });
}

function keysOf(storage: Storage): string[] {
  return Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? "");
}

// Before layout 2 the cache wrote straight under «family-hub:»; those copies go once.
function dropOldLayout(storage: Storage): void {
  if (storage.getItem(layoutKey) === layout) {
    return;
  }

  for (const key of keysOf(storage)) {
    if (
      key.startsWith(appPrefix) &&
      !key.startsWith(storagePrefix) &&
      !keptAcrossLayouts.has(key)
    ) {
      storage.removeItem(key);
    }
  }

  storage.setItem(layoutKey, layout);
}

// Where storage is blocked, `window.localStorage` itself throws: it is read inside each call, which
// then answers with the error, as a client whose DeviceStorage fails does.
export function browserStorageOf(window: Pick<Window, "localStorage">): DeviceStorage {
  try {
    dropOldLayout(window.localStorage);
  } catch {
    // Nothing kept, nothing to drop.
  }

  return {
    setItem: (key, value, callback) => {
      answerLater(callback, () => {
        window.localStorage.setItem(storagePrefix + key, value);

        return true;
      });
    },
    getItem: (key, callback) => {
      answerLater(callback, () => window.localStorage.getItem(storagePrefix + key));
    },
    removeItem: (key, callback) => {
      answerLater(callback, () => {
        window.localStorage.removeItem(storagePrefix + key);

        return true;
      });
    },
    clear: (callback) => {
      answerLater(callback, () => {
        for (const key of keysOf(window.localStorage).filter((name) =>
          name.startsWith(storagePrefix),
        )) {
          window.localStorage.removeItem(key);
        }

        return true;
      });
    },
  };
}
