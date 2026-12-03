import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { boundedInt, retryTransient, createCatalogCheckpoint, createCrawlGate, retryAfterTime } from "./catalog-resilience.mjs";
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

test("Retry-After honors delta and date values and invalid header falls back", () => {
  const now = Date.parse("2026-12-01T00:00:00Z");
  assert.equal(retryAfterTime("120", now), now + 120000);
  assert.equal(retryAfterTime("Tue, 01 Dec 2026 00:05:00 GMT", now), now + 300000);
  assert.equal(retryAfterTime("", now), now + 3600000);
});
test("host cooldown survives restart and canonical host variants", async () => {
  const gate = createCrawlGate({ "shop.example.com": Date.now() + 3600000 });
  assert.equal(gate.allowed("https://www.shop.example.com/item"), false);
  await assert.rejects(gate.request("https://shop.example.com/item", () => assert.fail("must not request")));
  assert.equal(createCrawlGate(gate.snapshot()).allowed("https://m.shop.example.com/"), false);
  assert.equal(gate.allowed("https://different.example.com/"), true);
});
test("remote checkpoints survive runner loss and preserve both phases", async () => {
  const dir = await mkdtemp(join(tmpdir(), "catalog-remote-test-"));
  const git = promisify(execFile);
  try {
    const remote = join(dir, "remote.git");
    const work = join(dir, "work");
    const second = join(dir, "second");
    await git("git", ["init", "--bare", remote]);
    await git("git", ["init", work]);
    await git("git", ["-C", work, "remote", "add", "origin", remote]);
    const ref = "refs/heads/dearsince/catalog-checkpoints";
    await createCatalogCheckpoint(join(work, "discovery.json"), "discovery", ref, work)({ products: [1], resume: { incomplete: true } });
    await createCatalogCheckpoint(join(work, "formula.json"), "formula", ref, work)({ products: { a: 1 } });
    await git("git", ["init", second]);
    await git("git", ["-C", second, "remote", "add", "origin", remote]);
    await git("git", ["-C", second, "fetch", "origin", ref]);
    const load = async file => JSON.parse((await git("git", ["-C", second, "show", "FETCH_HEAD:" + file])).stdout);
    assert.deepEqual(await load("discovery.json"), { products: [1], resume: { incomplete: true } });
    assert.deepEqual(await load("formula.json"), { products: { a: 1 } });
  } finally { await rm(dir, { recursive: true, force: true }); }
});
