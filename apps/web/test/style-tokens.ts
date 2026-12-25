import { readFileSync } from "node:fs";

type Rule = { selectors: string[]; body: string };

const css = readFileSync(new URL("../src/global/styles.css", import.meta.url), "utf8").replaceAll(
  /\/\*[\s\S]*?\*\//g,
  "",
);

const rules: Rule[] = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(
  ([, selectors = "", body = ""]) => ({
    selectors: selectors.split(",").map((selector) => selector.trim()),
    body,
  }),
);

export type Tokens = (name: string) => string;

// What the named selectors, written as in styles.css, give together; a later rule wins, as they
// weigh the same there or grow heavier down the file.
export function tokensOf(...selectors: string[]): Tokens {
  const values = new Map<string, string>();

  for (const { selectors: own, body } of rules) {
    if (own.some((selector) => selectors.includes(selector))) {
      for (const [, name = "", value = ""] of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
        values.set(name, value.trim());
      }
    }
  }

  return function resolved(name: string): string {
    const value = values.get(name);

    if (value === undefined) {
      throw new Error(`styles.css gives no ${name} for ${selectors.join(" ")}`);
    }

    const [, reference] = /^var\((--[\w-]+)/.exec(value) ?? [];

    return reference === undefined ? value : resolved(reference);
  };
}
