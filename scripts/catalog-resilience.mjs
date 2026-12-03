import { execFile } from "node:child_process";
import { mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";
const exec = promisify(execFile);
export function boundedInt(value, fallback, max) {
  const n = Number(value ?? fallback);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) throw new Error("Invalid catalog limit");
  return n;
}
export async function retryTransient(task, wait = sleep) {
  for (let attempt = 0; ; attempt++) {
    try { return await task(); }
    catch (error) {
      const transient = [6, 7, 28, 52, 56].includes(Number(error.code)) ||
        /returned error:\s*(500|502|503|504)\b/.test(String(error.stderr ?? error.message));
      if (!transient || attempt >= 2) throw error;
      await wait(5000 * 2 ** attempt + Math.floor(Math.random() * 1000));
    }
  }
}
// An independent ref, no force pushes and no working-tree/index mutation.
// Every successful push is recoverable after runner loss.
export function createCatalogCheckpoint(output, kind, ref = process.env.CATALOG_CHECKPOINT_REF) {
  if (!["discovery", "formula"].includes(kind)) throw new Error("Invalid checkpoint kind");
  if (ref && ref !== "refs/heads/dearsince/catalog-checkpoints") throw new Error("Invalid checkpoint ref");
  let tail = Promise.resolve();
  async function persist(snapshot) {
    await writeFile(output + ".tmp", snapshot);
    await rename(output + ".tmp", output);
    if (!ref) return;
    const dir = await mkdtemp(join(tmpdir(), "catalog-index-"));
    const env = { ...process.env, GIT_INDEX_FILE: join(dir, "index"),
      GIT_AUTHOR_NAME: "github-actions[bot]", GIT_AUTHOR_EMAIL: "41898282+github-actions[bot]@users.noreply.github.com",
      GIT_COMMITTER_NAME: "github-actions[bot]", GIT_COMMITTER_EMAIL: "41898282+github-actions[bot]@users.noreply.github.com" };
    const git = async (...args) => (await exec("git", args, { env, timeout: 30000 })).stdout.trim();
    try {
      const remote = await git("ls-remote", "--refs", "origin", ref);
      const parent = remote.split(/\s+/)[0];
      if (parent) {
        if (!/^[a-f0-9]{40}$/.test(parent)) throw new Error("Invalid checkpoint parent");
        await git("fetch", "--no-tags", "--depth=1", "origin", parent);
        await git("read-tree", parent);
      } else await git("read-tree", "--empty");
      const blob = await git("hash-object", "-w", output);
      await git("update-index", "--add", "--cacheinfo", "100644," + blob + "," + kind + ".json");
      const tree = await git("write-tree");
      const commit = await git("commit-tree", tree, ...(parent ? ["-p", parent] : []), "-m", "Catalog " + kind + " checkpoint");
      await git("push", "origin", commit + ":" + ref);
    } finally { await rm(dir, { recursive: true, force: true }); }
  }
  return state => {
    const snapshot = JSON.stringify(state, null, 2) + "\n";
    tail = tail.then(() => persist(snapshot));
    return tail;
  };
}
