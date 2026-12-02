import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:24cf17ade7a7e2a25cbce288","moisturizer","50ml"],
  ["listed:e5f9f998b347a7482db89ff1","cleanser","144ml"],
  ["listed:df719b1346cffbe7e38d33ed","moisturizer","50ml"],
  ["listed:24d5e1fc5df7ab7e60121a27","cleanser","68ml"],
  ["listed:b291af59cc3ca978a2959b5c","toner","120ml"],
])("%s is searchable and can be saved without entering recommendations", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, brand: "글로오아시스", listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).map(item => item.id)).not.toContain(id);
});

test("the existing Glow Oasis Milkdew toner remains searchable under its original ID", () => {
  const existing = getRoutineLookupProduct("listed:4b79b998c2b9aeb462aa4cb1");
  expect(searchRoutineProducts(existing.name, 12, false, ["toner"]).matches[0]).toBe(existing);
});
