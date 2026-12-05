import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:c8c2b40573c7b5e98b476bfa", "cleanser", "120ml"],
  ["listed:3e39481d98077e7122a83abb", "cleanser", "150ml"],
  ["listed:67fdeea95371d0950a408c5f", "cleanser", "120ml"],
  ["listed:d69f5a018b3e5df5fa9a1ea4", "cleanser", "200ml"],
  ["listed:b00adf5ae2a30682015702e6", "toner", "200ml"],
  ["listed:1d11ff4480bee443637721f3", "serum", "50ml"],
  ["listed:110beb90b8263bbb27ab4687", "moisturizer", "40ml"],
])("finds MISSHA listing %s and saves it to a routine", (id, category, volume) => {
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
  ["listed:022d244a98e0783415209d27", "cleanser"],
  ["listed:bfe9a9af22bd63ea0d2f5ae3", "moisturizer"],
  ["listed:6f26cce0127e2ee61f9e66cc", "toner"],
])("preserves existing MISSHA listing %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
