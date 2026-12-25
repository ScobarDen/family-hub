export type SystemBarWindow = Pick<Window, "getComputedStyle"> & {
  document: Pick<Document, "documentElement" | "querySelectorAll">;
};

// Outside Telegram the page colours itself from the Installed App's palette (see styles.css), and
// the system bar above it takes the header's colour or, without one, the page's own.
export function systemBarOf(window: SystemBarWindow) {
  const { document } = window;
  const root = document.documentElement;
  let headerColor: string | undefined;

  function sync(): void {
    const color =
      headerColor ??
      window.getComputedStyle(root).getPropertyValue("--tg-theme-secondary-bg-color").trim();

    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = color;
    }
  }

  return {
    setHeaderColor: (color: string) => {
      headerColor = color.startsWith("#") ? color : undefined;
      sync();
    },
    followInstalledApp: () => {
      root.dataset.shell = "installed";
      // The head script of index.html filled it in with one colour; from here it follows the look.
      root.style.background = "var(--page)";
      new MutationObserver(sync).observe(root, {
        attributes: true,
        attributeFilter: ["class", "data-platform"],
      });
      sync();
    },
  };
}
