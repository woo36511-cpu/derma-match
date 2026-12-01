import approvals from "../data/catalogRecommendationApprovals.json";
import listings from "../data/routineLookupExpansion.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import { qualifyCatalogProducts } from "./catalogQualification";
import { getRankedProductCandidates } from "./routineRecommendation";
import { applyRequestedRoutine } from "./requestedRoutine";
import { products } from "../data/products";
import { reviewedSunscreen } from "../data/reviewedSunscreen";

test("a formula-locked profile enters the normal candidate pool and drops on reformulation", () => {
  const [approval] = approvals;
  expect(getRankedProductCandidates("cream", 2).map(product => product.id)).toContain(approval.id);
  expect(getRankedProductCandidates("cream", 2, { isSensitive: true }).map(product => product.id)).not.toContain(approval.id);
  const formula = formulas[approval.lookupId];
  expect(qualifyCatalogProducts([approval], listings, {
    [approval.lookupId]: { ...formula, ingredients: formula.ingredients.slice(1) },
  })).toEqual([]);
  const disclosure = { sourceType: "official_domestic_retailer_disclosure", url: "https://example.com/disclosure",
    issuer: "책임판매업자", market: "KR", lookupId: approval.lookupId, versionMatch: "동일 SKU와 용량의 고시" };
  const qualify = fields => qualifyCatalogProducts([approval], listings, {
    [approval.lookupId]: { ...formula, disclosure: { ...disclosure, ...fields } },
  });
  expect(qualify({})[0]?.evidence.sources).toEqual([
    { sourceType: "official_domestic_product_page", url: formula.sourceUrl },
    { sourceType: disclosure.sourceType, url: disclosure.url },
  ]);
  expect(qualify({ sourceType: "third_party_ingredient_database" })).toEqual([]);
});

test("an approved sunscreen can be selected with domestic SPF and PA, subject to the routine filters", () => {
  const [base] = approvals;
  const listing = { ...listings.products.find(product => product.id === base.lookupId), category: "sunscreen" };
  const formula = { ...formulas[base.lookupId], category: "sunscreen" };
  const sunscreens = profile => qualifyCatalogProducts([profile], { products: [listing] }, { [listing.id]: formula });
  const profile = { ...base, id: 9999, category: "sunscreen" };
  expect(sunscreens(profile)).toHaveLength(0);
  const [sunscreen] = sunscreens({ ...profile, sunProtection: { spf: "50+", pa: "++++" } });
  expect(sunscreen).toBeDefined();
  const routine = { hydrationLevel: 2, products: { cream: base } };
  const existingSunscreenIds = products.filter(product => product.category === "sunscreen").map(product => product.id);
  const choose = ({ ownedProductIds = [], ...context }) => applyRequestedRoutine(routine, ["sunscreen"], {
    ...context, ownedProductIds: new Set([...existingSunscreenIds, ...ownedProductIds]),
  }).products.sunscreen;
  const originalLength = products.length;
  products.push(sunscreen);
  try {
    expect(choose({})).toBe(sunscreen);
    expect(choose({ isSensitive: true })).toBeNull();
    expect(choose({ irritated: ["sunscreen"] })).toBeNull();
    expect(choose({ ownedProductIds: new Set([base.lookupId]) })).toBe(reviewedSunscreen);
  } finally {
    products.length = originalLength;
  }
});
