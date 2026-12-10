import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:59ea66c63b55b19c50d0c5e9", "cleanser", "70g", "12"],
  ["listed:1109e4aa6f4db20fa10e9d81", "cleanser", "70g", "13"],
  ["listed:2dbbd40c2553048a49267ded", "cleanser", "70g", "14"],
  ["listed:53e6cf6e26ddcc6ead7954f5", "cleanser", "70g", "134"],
  ["listed:672120d7b52fb92155208639", "moisturizer", "50ml", "11"],
])("registers %s for search and saved routines", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeFalsy();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("preserves the existing Skin Signal cleansing milk lookup", () => {
  const product = getRoutineLookupProduct("listed:f14387e4326a3d48f5ee695a");
  expect(product).toMatchObject({ brand: "스킨시그널", name: "효소 클렌징밀크", category: "cleanser" });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
