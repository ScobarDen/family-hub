import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const versionFile = ".harness-version";
const files = [
  "../config.mjs",
  "../screens.mjs",
  "api.mjs",
  "chrome.mjs",
  "driver.mjs",
  "fixtures.mjs",
  "preload.mjs",
];

export function harnessVersion() {
  const hash = createHash("sha1");
  for (const file of files)
    hash.update(readFileSync(fileURLToPath(new URL(file, import.meta.url))));
  return hash.digest("hex").slice(0, 12);
}

export const versionIn = (dir) =>
  existsSync(join(dir, versionFile)) ? readFileSync(join(dir, versionFile), "utf8") : "unknown";
