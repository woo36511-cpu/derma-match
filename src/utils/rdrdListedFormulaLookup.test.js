import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:3a01fb4d194fe341814b911a", "lookup:rdrd:41", 27],
  ["listed:3ec22e8b5c561a158900d497", "lookup:rdrd:39", 41],
  ["listed:ce3d2b51b270840093a00a73", "lookup:rdrd:40", 42],
  ["listed:7c529294f229101dc2c763bc", "lookup:rdrd:41", 27],
  ["listed:4997ad79e8290b790d5a5968", "lookup:rdrd:38", 37],
])("reuses only the matching domestic rdrd 30ml serum formula for %s", (id, formulaLookupId, ingredientCount) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, formulaLookupId, category: "serum", volume: "30ml", listingOnly: true, formulaVerified: false });
  expect(product.experienceLookupId).toBeUndefined();
  expect(searchRoutineProducts(product.name, 12, false, ["serum"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z"));
  expect(formula).toMatchObject({ category: "serum", volume: "30ml", hydrationSignal: true });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "999ml" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/product/1" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
