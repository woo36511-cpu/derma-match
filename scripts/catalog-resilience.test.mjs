import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { boundedInt, retryTransient, createCatalogCheckpoint } from "./catalog-resilience.mjs";
test("limits are positive bounded integers", () => {
  assert.equal(boundedInt(undefined, 12, 32), 12);
  for (const bad of ["0", "-1", "NaN", "33", "1.5"]) assert.throws(() => boundedInt(bad, 12, 32));
});
test("retry transient only; never retry denied or rate limited requests", async () => {
  let calls = 0;
  assert.equal(await retryTransient(async () => {
    if (++calls < 3) throw Object.assign(new Error("timeout"), { code: 28 });
    return "ok";
  }, async () => {}), "ok");
  for (const code of [403, 429]) {
    calls = 0;
    await assert.rejects(retryTransient(async () => {
      calls++;
      throw new Error("returned error: " + code);
    }, async () => {}));
    assert.equal(calls, 1);
  }
});
test("local snapshots are serialized and latest wins", async () => {
  const dir = await mkdtemp(join(tmpdir(), "catalog-test-"));
  try {
    const path = join(dir, "state.json");
    const save = createCatalogCheckpoint(path, "formula", "");
    await Promise.all([save({ remaining: [1, 2] }), save({ remaining: [2] })]);
    assert.deepEqual(JSON.parse(await readFile(path, "utf8")), { remaining: [2] });
  } finally { await rm(dir, { recursive: true, force: true }); }
});
