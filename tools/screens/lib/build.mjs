import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cache = fileURLToPath(new URL("../.cache/", import.meta.url));

// The key is the content of everything the build reads, so an edit rebuilds and a repeat does not.
function sourceKey(worktree) {
  const git = (...args) =>
    execFileSync("git", ["-C", worktree, ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  const scope = ["apps/web", "packages", "pnpm-lock.yaml", "pnpm-workspace.yaml"];
  const hash = createHash("sha1")
    .update(git("ls-tree", "HEAD", "--", ...scope.slice(2), "apps/web/", "packages/"))
    .update(git("diff", "HEAD", "--", ...scope));
  for (const path of git("ls-files", "-o", "--exclude-standard", "--", "apps/web", "packages")
    .split("\n")
    .filter(Boolean)) {
    hash.update(path).update(readFileSync(join(worktree, path)));
  }
  return hash.digest("hex").slice(0, 12);
}

export async function build(worktree, { rebuild = false } = {}) {
  mkdirSync(cache, { recursive: true });
  const target = join(cache, `build-${sourceKey(worktree)}`);
  if (rebuild) rmSync(target, { recursive: true, force: true });
  if (existsSync(target)) return target;

  const partial = `${target}-${process.pid}`;
  const started = Date.now();
  let log = "";
  // VITE_API_URL stays unset: the app then calls its own origin, which is the fake server.
  const env = { ...process.env, VITE_BOT_USERNAME: "family_hub_test_bot" };
  delete env.VITE_API_URL;
  const code = await new Promise((resolve) => {
    const child = spawn(`vp build --outDir "${partial}" --emptyOutDir`, {
      cwd: join(worktree, "apps/web"),
      env,
      shell: true,
    });
    child.stdout.on("data", (chunk) => (log += chunk));
    child.stderr.on("data", (chunk) => (log += chunk));
    child.on("close", resolve);
  });
  if (code !== 0) throw new Error(`vp build failed in ${worktree}:\n${log.slice(-4000)}`);
  try {
    renameSync(partial, target);
  } catch (error) {
    if (!existsSync(target)) throw error;
    rmSync(partial, { recursive: true, force: true });
  }
  console.log(`built ${target} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  return target;
}
