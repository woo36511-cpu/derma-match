import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:ba2739261faf762fde3bd1f5", "toner", "150ml"],
  ["listed:e3da20b31873639fe8a8940c", "moisturizer", "200ml"],
  ["listed:603944a76d9eb224c3e67d07", "cleanser", "150ml"],
  ["listed:352408c64fd7994618573c8a", "moisturizer", "50ml"],
  ["listed:a99be887ee99eafc2ffea7cf", "moisturizer", "120ml"],
  ["listed:7e05a124896299f29bcbe5ce", "serum", "50ml"],
  ["listed:a0fb7c3bd5f2e215518683fb", "moisturizer", "60ml"],
  ["listed:da358bac2c6a81b29f9c1207", "serum", "40ml"],
])("finds Beyond listing %s under its exact category and preserves it in a routine", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
