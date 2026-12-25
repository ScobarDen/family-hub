import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

type Scheme = "light" | "dark";
type Meta = { name: string; content: string };

type Launch = {
  system: Scheme;
  stored?: Record<string, string>;
  // Telegram's own scheme; the launch is outside Telegram without it.
  telegram?: Scheme;
};

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code = ""]) => code);

function themeColorMetas(): Meta[] {
  return [...html.matchAll(/<meta name="theme-color"[^>]*content="([^"]+)"/g)].map(
    ([, content = ""]) => ({ name: "theme-color", content }),
  );
}

// Runs the inline scripts of index.html as a launch without `tgWebAppData` in the hash does: the
// Installed App, or a reload inside Telegram after the router dropped it.
export function launchPage({ system, stored = {}, telegram }: Launch) {
  const bars = themeColorMetas();
  const added = new Set<Meta & { remove: () => void }>();
  const classes = new Set<string>();
  const root = {
    dataset: {} as Record<string, string>,
    style: { background: "" },
    classList: {
      toggle: (name: string, isOn: boolean) => (isOn ? classes.add(name) : classes.delete(name)),
    },
  };

  const page = createContext({
    location: { hash: "" },
    localStorage: { getItem: (key: string) => stored[key] ?? null },
    matchMedia: () => ({ matches: system === "dark" }),
    window:
      telegram === undefined
        ? {}
        : { Telegram: { WebApp: { initData: "signed", colorScheme: telegram } } },
    document: {
      documentElement: root,
      querySelectorAll: () => bars,
      createElement: () => {
        const meta = { name: "", content: "", remove: () => added.delete(meta) };

        return meta;
      },
      head: { append: (meta: Meta & { remove: () => void }) => added.add(meta) },
    },
  });

  for (const script of scripts) {
    runInContext(script, page);
  }

  return {
    appearance: root.dataset["appearance"],
    background: root.style.background,
    isDark: classes.has("dark"),
    barColors: bars.map(({ content }) => content),
    addedMetas: [...added].map(({ name }) => name),
  };
}
