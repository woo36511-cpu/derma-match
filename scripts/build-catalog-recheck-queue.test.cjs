const assert = require("node:assert/strict");
const { test } = require("node:test");
const { buildCatalogRecheckQueue, formulaHash } = require("./build-catalog-recheck-queue.cjs");

const url = id => `https://official.example/product/detail.html?product_no=${id}`;
const listing = (id, category, volume = "50ml") => ({ id: `lookup:test:${id}`, category, name: `제품 ${id}`, brand: "브랜드", officialUrl: url(id), volume });
const getQueue = overrides => buildCatalogRecheckQueue({
  recommendations: [], approvals: [], fallbacks: [], listings: [], formulas: {}, reviews: {}, discontinued: new Map(),
  ledger: [], pageIdentity: value => new URL(value).searchParams.get("product_no"), ...overrides,
});

test("joins the same recommendation and lookup ID or official SKU without merging different sizes", () => {
  const cleanser = listing(2, "cleanser");
  const cream = listing(3, "moisturizer");
  const active = { ...cleanser, id: 14, legacyLookupIds: [cleanser.id], recommendationEligible: true };
  const otherSize = { ...cream, id: "lookup:test:largest", volume: "100ml" };
  const fallback = { ...listing(4, "sunscreen"), id: "fallback-sun", recommendationEligible: true };
  const queue = getQueue({ recommendations: [active], fallbacks: [fallback], listings: [
    cleanser, { ...cleanser, id: "lookup:test:alias" }, cream, otherSize, listing(5, "mask"),
  ] });
  assert.deepEqual(queue.products.map(p => p.category), ["cleanser", "sunscreen", "cream", "cream"]);
  assert.deepEqual(queue.products[0].lookupIds, [cleanser.id, "lookup:test:alias"]);
  assert.deepEqual(queue.products[0].recommendationIds, [14]);
  assert.equal(queue.counts.activeRecommendation, 2);
  assert.equal(queue.counts.remaining, 4);
});

test("requires a new recheck after formula or size changes and puts official signals first", () => {
  const toner = listing(10, "toner");
  const serum = listing(20, "serum");
  const ingredients = ["정제수", "글리세린"];
  const formula = { name: toner.name, volume: toner.volume, sourceUrl: toner.officialUrl, checkedAt: "2026-11-29", ingredients };
  const records = [{ id: toner.id, checkedAt: "2026-12-01", result: "passed", version: { volume: toner.volume, formulaSha256: formulaHash(ingredients) } }];
  const queue = getQueue({ listings: [toner, serum],
    formulas: { [toner.id]: formula }, ledger: records });
  assert.equal(queue.counts.passed, 1);
  assert.equal(queue.products.at(-1).id, toner.id);
  const changedFormula = { ...formula, ingredients: ["정제수"], status: "formula_analysis_ready_for_review", officialUrl: toner.officialUrl, formulaChanged: true };
  const revised = getQueue({ listings: [toner, serum], formulas: { [toner.id]: formula },
    reviews: { [toner.id]: changedFormula }, ledger: records, discontinued: new Map([[serum.id, { id: serum.id }]]) });
  assert.equal(revised.counts.passed, 0);
  assert.deepEqual(revised.products.map(p => p.signal), ["official_version_needs_review", "official_discontinued"]);
  const resized = getQueue({ listings: [{ ...toner, volume: "80ml" }], formulas: { [toner.id]: formula }, ledger: records });
  assert.equal(resized.products[0].signal, "official_version_needs_review");
  const archivedApproval = { ...toner, id: 52, legacyLookupIds: [toner.id], fullIngredients: ingredients, evidence: { domesticFormulaVerified: true } };
  const resizedWithArchive = getQueue({ listings: [{ ...toner, volume: "80ml" }], recommendations: [archivedApproval], ledger: records });
  assert.equal(resizedWithArchive.counts.passed, 0);
  assert.equal(resizedWithArchive.products.find(p => p.id === 52).result, "pending");
});

test("orders previously collected items by oldest source date across the five product categories", () => {
  const early = listing(9, "cleanser");
  const late = listing(3, "cleanser");
  const toner = listing(10, "toner");
  const queue = getQueue({ listings: [late, early, toner], reviews: {
    [early.id]: { attemptedAt: "2026-09-01", status: "official_source_unavailable" },
    [late.id]: { attemptedAt: "2026-10-12" },
  } });
  assert.deepEqual(queue.products.map(p => p.id), [early.id, toner.id, late.id]);
  assert.deepEqual(queue.products[0].sources, [{ url: early.officialUrl, checkedAt: "2026-09-01", access: "official_source_unavailable" }]);
});

test("does not translate a foreign discontinuation into a domestic one", () => {
  const archive = { ...listing(3, "cleanser"), id: 32,
    availabilityReason: "official_discontinued_domestic_current_distribution_not_verified" };
  const queue = getQueue({ recommendations: [archive], listings: [{ ...listing(5, "serum"), sourceMarket: "US" }] });
  assert.equal(queue.products.length, 1);
  assert.equal(queue.products[0].officialDiscontinued, false);
  assert.equal(queue.products[0].signal, "domestic_availability_needs_review");
});
