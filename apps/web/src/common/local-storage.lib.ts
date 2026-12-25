type LocalStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// Where storage is blocked, reading `window.localStorage` itself throws. Asked for on each call, it
// fails the caller that needs it and not the launch.
export function localStorageOf(window: Pick<Window, "localStorage">): LocalStorage {
  return {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => {
      window.localStorage.setItem(key, value);
    },
    removeItem: (key) => {
      window.localStorage.removeItem(key);
    },
  };
}
