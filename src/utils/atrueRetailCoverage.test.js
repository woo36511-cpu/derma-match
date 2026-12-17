import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:ff772394b48326f412c396de", "serum", "83", undefined, false],
  ["listed:9c0206d2226002549ec42933", "moisturizer", "66", "80g", true],
])("keeps ATRUE listing %s searchable without changing recommendation eligibility", (id, category, sku, volume, formulaConnected) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(item.volume).toBe(volume);
  expect(new URL(item.listingUrl).searchParams.get("product_no")).toBe(sku);
  expect(item.image).toMatch(/^https:\/\/atrue\.co\.kr\/web\/product\//);
  expect(exactRoutineLookupProducts(item.name, category)).toEqual([item]);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).map(candidate => candidate.id)).not.toContain(id);
  expect(Boolean(readOfficialFormula(null, item))).toBe(formulaConnected);
});

test.each([
  "listed:a9b98ac414ea0cff18ba7563",
  "listed:ca2f0f48f3d235c054bd0380",
  "listed:82680f0a1d9f29263d7ab656",
])("preserves the existing ATRUE cleanser lookup %s", id => {
  expect(getRoutineLookupProduct(id)).toMatchObject({ id, category: "cleanser" });
});
