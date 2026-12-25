import { execFileSync } from "node:child_process";
import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";

// Claude Code points the shared core.hooksPath at an absolute Windows path whenever it creates a
// worktree: there the pre-commit hook fails, and `vp config` sets up no hooks for the new worktree.
// With the path back but the folder missing, git skips the hook without a word.
const hooksPath = ".vite-hooks/_";

function git(...parameters: string[]): string {
  return execFileSync("git", parameters, { encoding: "utf8" });
}

const [mainCheckout, ...worktrees] = git("worktree", "list", "--porcelain")
  .split("\n")
  .filter((line) => line.startsWith("worktree "))
  .map((line) => line.slice("worktree ".length));

git("config", "--local", "core.hooksPath", hooksPath);

if (mainCheckout !== undefined && existsSync(join(mainCheckout, hooksPath))) {
  for (const worktree of worktrees) {
    if (existsSync(worktree) && !existsSync(join(worktree, hooksPath))) {
      cpSync(join(mainCheckout, hooksPath), join(worktree, hooksPath), { recursive: true });
    }
  }
}
