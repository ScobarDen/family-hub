import { execFileSync } from "node:child_process";

const rules = [".claude", "AGENTS.md", "CODING_STANDARDS.md", "apps/*/AGENTS.md", "docs/agents"];
const fetchTimeout = 10_000;

function git(...parameters: string[]): string {
  return execFileSync("git", parameters, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: fetchTimeout,
  }).trim();
}

function fetchMain(): void {
  try {
    git("fetch", "--quiet", "origin", "main");
  } catch {
    // Offline: the last fetched main still tells most of it.
  }
}

fetchMain();

const missed = git("log", "--oneline", "HEAD..origin/main", "--", ...rules);

if (missed !== "") {
  const behind = git("rev-list", "--count", "HEAD..origin/main");

  console.log(
    [
      `This checkout is ${behind} commits behind origin/main, and these changed the skills or rules loaded from it:`,
      missed,
      "Tell the user in one line, and read the current version with `git show origin/main:<path>` before relying on a skill or rule.",
    ].join("\n"),
  );
}
