import test from "node:test";
import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { buildCatalogReviewQueue } from "./build-catalog-review-queue.mjs";

const checkedAt = "2026-12-02T12:00:00.000Z";
const scriptPath = fileURLToPath(new URL("./build-catalog-review-queue.mjs", import.meta.url));
const sharedSourceKey = "oliveyoung:A000001002281";

function source(platform = "oliveyoung", sourceId = "A000001002281", url) {
  return {
    platform,
    sourceId,
    sourceKey: platform + ":" + sourceId,
    url: url ?? "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=" + sourceId,
    listingUrl: "https://example.com/public-list",
    originalName: "테스트 얼굴용 토너",
    observedAt: checkedAt,
  };
}

function candidate(candidateId = "candidate-1", changes = {}) {
  return {
    candidateId,
    brand: "테스트",
    name: "테스트 얼굴용 토너",
    category: "toner",
    volume: "150ml",
    formulationVersion: null,
    scopeStatus: "in_scope",
    discoveryStatus: "discovered",
    sources: [source()],
    firstSeenAt: checkedAt,
    lastSeenAt: checkedAt,
    possibleDuplicateOf: [],
    ...changes,
  };
}

function input(path, candidates, changes = {}) {
  return { path, data: { version: 1, candidates, coverage: [], ...changes } };
}

function officialSnapshot() {
  return {
    market: "KR",
    provenance: "official_listing_identity_only",
    checkedAt,
    products: [
      { id: "lookup:legacy:2", brand: "기존", name: "크림", category: "cream", officialUrl: "https://example.com/product/2" },
      { id: "lookup:legacy:1", brand: "기존", name: "토너", category: "toner", volume: "150ml", officialUrl: "https://example.com/product/1" },
    ],
  };
}

function legacyFields(product) {
  const { id, brand, name, category, volume, officialUrl, next } = product;
  return { id, brand, name, category, volume, officialUrl, next };
}

const expectedLegacyProducts = [
  { id: "lookup:legacy:1", brand: "기존", name: "토너", category: "toner", volume: "150ml", officialUrl: "https://example.com/product/1", next: "match_exact_domestic_product_and_review_full_formula" },
  { id: "lookup:legacy:2", brand: "기존", name: "크림", category: "cream", volume: null, officialUrl: "https://example.com/product/2", next: "confirm_product_size_then_review_full_formula" },
];

async function temporaryDirectory(t) {
  const directory = await mkdtemp(join(tmpdir(), "dearsince-discovery-review-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

async function writeJson(path, value) {
  await writeFile(path, JSON.stringify(value) + "\n", "utf8");
}

function runCli(directory, args) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: directory,
    encoding: "utf8",
    timeout: 20_000,
  });
  assert.ifError(result.error);
  return result;
}

function assertNoApproval(product) {
  assert.equal(product.formulaVerified, false);
  assert.equal(product.recommendationEligible, false);
}

test("preserves the three real-world option identities sharing one sales-page source key", () => {
  const variants = ["그린", "로즈힙", "블루히솝"];
  const rows = variants.map((variant, index) => candidate("oy-A000001002281-v" + (index + 1), {
    brand: "아렌시아",
    name: "아렌시아 떡솝 프레시 클렌저 120g 3종 택1",
    category: "cleanser",
    volume: "120g",
    variant,
    sources: [{ ...source(), variant }],
  }));
  const queue = buildCatalogReviewQueue([input("base.json", rows)], { checkedAt });
  assert.equal(queue.products.length, 3);
  assert.deepEqual(new Set(queue.products.map(row => row.candidateId)), new Set(rows.map(row => row.candidateId)));
  for (const row of queue.products) {
    assert.deepEqual(row.sourceKeys, [sharedSourceKey]);
    assert.equal(row.reviewStatus, "pending");
    assert.equal(row.lookupId, null);
    assert.equal(row.review, null);
    assertNoApproval(row);
  }
});

test("merges an identical candidate across files while retaining both observed source identities", () => {
  const original = candidate("same-product");
  const addition = candidate("same-product", {
    sources: [source("hwahae", "12345", "https://www.hwahae.co.kr/products/12345")],
  });
  const queue = buildCatalogReviewQueue([
    input("base.json", [original]),
    input("extra.json", [addition]),
  ], { checkedAt });
  assert.equal(queue.products.length, 1);
  const product = queue.products[0];
  assert.equal(product.candidateId, "same-product");
  assert.deepEqual(new Set(product.sourceKeys), new Set([sharedSourceKey, "hwahae:12345"]));
  assert.deepEqual(new Set(product.sources.map(row => row.platform)), new Set(["oliveyoung", "hwahae"]));
  assertNoApproval(product);
});

test("links a ledger record to its exact candidate and never transfers approval state between options", () => {
  const first = candidate("option-1");
  const second = candidate("option-2");
  const third = candidate("option-3");
  const matchedRecord = {
    candidateId: "option-1",
    sourceKeys: [sharedSourceKey],
    lookupId: "lookup:test:1",
    status: "reviewed",
    checkedAt,
    reason: "해당 옵션만 검수한 기록",
    nextAction: "기존 기록 유지",
    evidenceUrls: ["https://example.com/product/1"],
  };
  const otherProductRecord = {
    candidateId: "absent-option",
    sourceKeys: [sharedSourceKey],
    lookupId: "lookup:test:999",
    status: "reviewed",
    checkedAt,
  };
  const queue = buildCatalogReviewQueue([input("base.json", [first, second, third])], {
    checkedAt,
    ledger: { version: 1, records: [otherProductRecord, matchedRecord] },
  });
  const linked = queue.products.find(row => row.candidateId === "option-1");
  assert.equal(linked.reviewStatus, "reviewed");
  assert.equal(linked.lookupId, "lookup:test:1");
  assert.equal(linked.review.candidateId, "option-1");
  assertNoApproval(linked);
  for (const id of ["option-2", "option-3"]) {
    const row = queue.products.find(product => product.candidateId === id);
    assert.equal(row.reviewStatus, "pending");
    assert.equal(row.lookupId, null);
    assert.equal(row.review, null);
    assertNoApproval(row);
  }
});

test("keeps scope-review, unknown category, missing size and unverified formula fields in extra-source triage", () => {
  const row = candidate("mfds-review-202603601", {
    name: "국내 판매 상품 확인 대기",
    category: "unknown",
    volume: null,
    scopeStatus: "scope_review",
    formulationVersion: null,
    possibleDuplicateOf: ["other-size-pending"],
    sources: [source("mfds", "202603601", "https://nedrug.mfds.go.kr/pbp/CCBDB01/getItem?itemSeq=202603601")],
    formulaVerified: true,
    recommendationEligible: true,
  });
  const queue = buildCatalogReviewQueue([input("extra.json", [row])], { checkedAt });
  assert.equal(queue.purpose, "review_triage_not_recommendation");
  assert.equal(queue.checkedAt, checkedAt);
  assert.equal(queue.products.length, 1);
  const product = queue.products[0];
  assert.equal(product.category, "unknown");
  assert.equal(product.volume, null);
  assert.equal(product.scopeStatus, "scope_review");
  assert.equal(product.formulationVersion, null);
  assert.deepEqual(product.possibleDuplicateOf, ["other-size-pending"]);
  assert.equal(product.reviewStatus, "pending");
  assertNoApproval(product);
});

test("retains all supported discovery source platforms including the observed Coupang offer IDs", () => {
  const platforms = ["brand_official", "mfds", "glowpick", "oliveyoung", "hwahae", "coupang"];
  const rows = platforms.map((platform, index) => candidate("platform-" + platform, {
    name: "출처별 제품 " + index,
    sources: [platform === "coupang"
      ? {
        ...source("coupang", "92219037", "https://www.coupang.com/vp/products/92219037?itemId=24126320255&vendorItemId=94490984619"),
        productId: "92219037", itemId: "24126320255", vendorItemId: "94490984619",
      }
      : source(platform, String(index + 1), "https://example.com/product/" + platform)],
  }));
  const queue = buildCatalogReviewQueue([input("base.json", rows.slice(0, 3)), input("extra.json", rows.slice(3))], { checkedAt });
  assert.equal(queue.products.length, platforms.length);
  assert.deepEqual(new Set(queue.products.flatMap(row => row.sources.map(item => item.platform))), new Set(platforms));
  const offer = queue.products.find(row => row.candidateId === "platform-coupang").sources[0];
  assert.equal(offer.productId, "92219037");
  assert.equal(offer.itemId, "24126320255");
  assert.equal(offer.vendorItemId, "94490984619");
  assert.match(offer.url, /itemId=24126320255/);
  assert.match(offer.url, /vendorItemId=94490984619/);
  queue.products.forEach(assertNoApproval);
});

test("preserves the official snapshot's legacy products and next actions", () => {
  const queue = buildCatalogReviewQueue([{ path: "official.json", data: officialSnapshot() }], { checkedAt });
  assert.equal(queue.purpose, "review_triage_not_recommendation");
  assert.deepEqual(queue.products.map(legacyFields), expectedLegacyProducts);
});

test("rejects wrong official provenance and market rather than accepting them as generic discovery", () => {
  for (const changes of [{ market: "US" }, { provenance: "unverified_retailer_listing" }]) {
    assert.throws(() => buildCatalogReviewQueue([
      { path: "official.json", data: { ...officialSnapshot(), ...changes } },
    ], { checkedAt }));
  }
});

test("retains optional missing-input metadata while processing existing candidates", () => {
  const queue = buildCatalogReviewQueue([
    { path: "missing-base.json", status: "missing" },
    input("extra.json", [candidate("available-extra")]),
  ], { checkedAt });
  assert.equal(queue.products.length, 1);
  assert.equal(queue.products[0].candidateId, "available-extra");
  assert.ok(queue.inputs.some(row => row.path === "missing-base.json" && row.status === "missing"));
});

test("legacy two-positional-argument CLI still writes the expected official review queue", async t => {
  const directory = await temporaryDirectory(t);
  await writeJson(join(directory, "official.json"), officialSnapshot());
  const result = runCli(directory, ["official.json", "queue.json"]);
  assert.equal(result.status, 0, result.stderr);
  const queue = JSON.parse(await readFile(join(directory, "queue.json"), "utf8"));
  assert.equal(queue.checkedAt, checkedAt);
  assert.equal(queue.purpose, "review_triage_not_recommendation");
  assert.deepEqual(queue.products.map(legacyFields), expectedLegacyProducts);
});

test("new CLI joins optional inputs and the exact candidate ledger without requiring a missing base file", async t => {
  const directory = await temporaryDirectory(t);
  await writeJson(join(directory, "extra.json"), input("ignored", [candidate("available-extra")]).data);
  await writeJson(join(directory, "ledger.json"), { version: 1, records: [{
    candidateId: "available-extra", sourceKeys: [sharedSourceKey], status: "reviewing", lookupId: null, checkedAt,
  }] });
  const result = runCli(directory, [
    "--output=queue.json", "--optional-input=missing-base.json", "--optional-input=extra.json", "--ledger=ledger.json",
  ]);
  assert.equal(result.status, 0, result.stderr);
  const queue = JSON.parse(await readFile(join(directory, "queue.json"), "utf8"));
  assert.equal(queue.products.length, 1);
  assert.equal(queue.products[0].candidateId, "available-extra");
  assert.equal(queue.products[0].reviewStatus, "reviewing");
  assert.ok(queue.inputs.some(row => row.path === "missing-base.json" && row.status === "missing"));
  assertNoApproval(queue.products[0]);
});

test("an optional input with malformed JSON fails instead of being silently treated as missing", async t => {
  const directory = await temporaryDirectory(t);
  await writeFile(join(directory, "broken.json"), '{"version":1,"candidates":[', "utf8");
  const result = runCli(directory, ["--output=queue.json", "--optional-input=broken.json"]);
  assert.notEqual(result.status, 0);
  await assert.rejects(access(join(directory, "queue.json")), { code: "ENOENT" });
});

test("an optional input with an invalid discovery schema fails rather than yielding an empty queue", async t => {
  const directory = await temporaryDirectory(t);
  await writeJson(join(directory, "invalid.json"), { version: 1, candidates: { unexpected: "object" }, coverage: [] });
  const result = runCli(directory, ["--output=queue.json", "--optional-input=invalid.json"]);
  assert.notEqual(result.status, 0);
  await assert.rejects(access(join(directory, "queue.json")), { code: "ENOENT" });
});

test("an existing unreadable-as-a-file optional path propagates its error instead of becoming missing", async t => {
  const directory = await temporaryDirectory(t);
  await mkdir(join(directory, "not-a-file.json"));
  const result = runCli(directory, ["--output=queue.json", "--optional-input=not-a-file.json"]);
  assert.notEqual(result.status, 0);
  await assert.rejects(access(join(directory, "queue.json")), { code: "ENOENT" });
});

test("conflicting market observations survive candidate merging and keep domestic status unverified", () => {
  const queue = buildCatalogReviewQueue([
    input("base.json", [candidate("market-conflict", { marketStatus: "domestic_verified" })]),
    input("extra.json", [candidate("market-conflict", {
      marketStatus: "overseas_version_unconfirmed",
      sources: [source("coupang", "92219037", "https://www.coupang.com/vp/products/92219037")],
    })]),
  ], { checkedAt });
  assert.equal(queue.products.length, 1);
  const product = queue.products[0];
  assert.equal(product.marketStatus, "unverified");
  assert.equal(product.marketStatusConflict, true);
  assert.deepEqual(new Set(product.marketStatusObservations), new Set([
    "domestic_verified", "overseas_version_unconfirmed",
  ]));
  assertNoApproval(product);
});

test("identical market observations do not create a conflict or duplicate status observations", () => {
  const row = candidate("same-market", { marketStatus: "unverified" });
  const queue = buildCatalogReviewQueue([
    input("base.json", [row]),
    input("extra.json", [{ ...row, sources: [source("hwahae", "12345", "https://www.hwahae.co.kr/products/12345")] }]),
  ], { checkedAt });
  assert.equal(queue.products.length, 1);
  assert.equal(queue.products[0].marketStatus, "unverified");
  assert.equal(queue.products[0].marketStatusConflict, false);
  assert.deepEqual(queue.products[0].marketStatusObservations, ["unverified"]);
});

test("rejects a scalar or non-string possibleDuplicateOf value instead of corrupting candidate references", () => {
  for (const possibleDuplicateOf of ["other-product", ["other-product", 3], [null], [{}]]) {
    assert.throws(() => buildCatalogReviewQueue([
      input("invalid-duplicates.json", [candidate("invalid-duplicates", { possibleDuplicateOf })]),
    ], { checkedAt }));
  }
});

test("an exact candidate ledger record takes priority over a newer legacy source-only record", () => {
  const queue = buildCatalogReviewQueue([input("base.json", [candidate("exact-candidate")])], {
    checkedAt,
    ledger: { records: [
      { sourceKeys: [sharedSourceKey], status: "reviewed", lookupId: "lookup:legacy:999", checkedAt: "2026-12-02T15:30:00Z" },
      { candidateId: "exact-candidate", sourceKeys: [sharedSourceKey], status: "blocked", lookupId: "lookup:exact:1", checkedAt: "2026-11-30T12:00:00Z" },
    ] },
  });
  const product = queue.products[0];
  assert.equal(product.review.candidateId, "exact-candidate");
  assert.equal(product.reviewStatus, "blocked");
  assert.equal(product.lookupId, "lookup:exact:1");
  assertNoApproval(product);
});

test("selects the chronologically latest exact ledger record across different time-zone offsets", () => {
  const olderLocalTime = "2026-12-02T23:50:00+09:00";
  const newerUtcTime = "2026-12-02T15:00:00Z";
  assert.ok(Date.parse(newerUtcTime) > Date.parse(olderLocalTime));
  const queue = buildCatalogReviewQueue([input("base.json", [candidate("time-zone-candidate")])], {
    checkedAt,
    ledger: { records: [
      { candidateId: "time-zone-candidate", sourceKeys: [sharedSourceKey], status: "blocked", lookupId: "lookup:earlier:1", checkedAt: olderLocalTime },
      { candidateId: "time-zone-candidate", sourceKeys: [sharedSourceKey], status: "reviewing", lookupId: "lookup:later:2", checkedAt: newerUtcTime },
    ] },
  });
  const product = queue.products[0];
  assert.equal(product.review.checkedAt, newerUtcTime);
  assert.equal(product.reviewStatus, "reviewing");
  assert.equal(product.lookupId, "lookup:later:2");
  assertNoApproval(product);
});

test("conflicting sizes for the same candidate ID both survive and cannot inherit a ledger match", () => {
  const queue = buildCatalogReviewQueue([
    input("base.json", [candidate("same-id-different-size", { volume: "150ml" })]),
    input("extra.json", [candidate("same-id-different-size", { volume: "300ml" })]),
  ], {
    checkedAt,
    ledger: { records: [{
      candidateId: "same-id-different-size", sourceKeys: [sharedSourceKey],
      status: "reviewed", lookupId: "lookup:previous:1", checkedAt,
    }] },
  });
  assert.equal(queue.products.length, 2);
  assert.equal(new Set(queue.products.map(row => row.id)).size, 2);
  assert.deepEqual(new Set(queue.products.map(row => row.volume)), new Set(["150ml", "300ml"]));
  for (const row of queue.products) {
    assert.equal(row.candidateId, "same-id-different-size");
    assert.equal(row.identityConflict, true);
    assert.equal(row.reviewStatus, "pending");
    assert.equal(row.lookupId, null);
    assert.equal(row.review, null);
    assert.equal(row.next, "resolve_candidate_identity_conflict");
    assertNoApproval(row);
  }
});
