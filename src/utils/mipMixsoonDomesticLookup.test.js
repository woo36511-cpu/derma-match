import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:3366cd19b7a70aeb7210cdef","moisturizer","200ml"],
  ["listed:e9ac5f03c2af78ad44e77772","toner","180ml"],
  ["listed:34fc11639ec5a074a2f61ee8","toner","180ml"],
  ["listed:55660eb89fffd62a6cc6d347","toner","250ml"],
  ["listed:ed33cb51cca56ad7113e62e5","toner","210ml"],
  ["listed:465bf8f92dd5f0b108154af8","toner","180ml"],
  ["listed:4fe58b37b96d3723b28c35d2","toner","170ml"],
  ["listed:312e912836487b7d7aca20b9","moisturizer","50ml"],
  ["listed:bbeb229c5c4b88272daf08b0","moisturizer","50ml"],
  ["listed:7bbdbe561776768ce3570407","moisturizer","50ml"],
  ["listed:67a27c9b49a27ca29b96362a","moisturizer","30ml"],
  ["listed:cd89e28f90293a9c969f7c6a","serum","50ml"],
  ["listed:2c9af63d142ea21a6f17af8c","serum","50ml"],
  ["listed:db33313be890ec9b75ee961d","serum","50ml"],
  ["listed:204a1301243cc54271db6e9d","serum","30ml"],
])("finds MIP and MIXSOON listing %s and saves it to a routine", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });

  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:5293c122c6c5190529f095ec","cleanser"],
  ["lookup:mixsoon:304","moisturizer"],
  ["lookup:mixsoon:579","serum"],
  ["lookup:mixsoon:211","toner"],
])("preserves existing MIP and MIXSOON listing %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
