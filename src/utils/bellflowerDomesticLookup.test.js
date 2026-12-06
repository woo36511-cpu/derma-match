import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:c8b0b4d616a50acd767f55", "moisturizer", "30ml"],
  ["listed:6ee9ce825d65b656530fa6", "serum", "30ml"],
  ["listed:aff11229bf1c9588151b51", "moisturizer", "50ml"],
])("lists Korean Bellflower product %s for search and personal routines", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("preserves exact search and routine access for the original Bellflower serum", () => {
  const product = getRoutineLookupProduct("lookup:bellflower:267");
  expect(product).toMatchObject({ id: "lookup:bellflower:267", category: "serum", volume: "30ml" });
  expect(exactRoutineLookupProducts(`${product.name} 30ml`, "serum")).toEqual([product]);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
