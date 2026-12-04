import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:1582c9a97cbfd82cb675f2ac","cleanser","70g"],
  ["listed:88108ecf215d1c6cfbc24b5e","cleanser","150ml"],
  ["listed:e3da03981288d7526f6f12cf","toner","60매"],
  ["listed:234c06b35bb9caa370f77bd3","toner","80매"],
  ["listed:259caf3f637d161168a0e85f","serum","30ml"],
  ["listed:610ad82364c6cdcac693eb28","serum","30ml"],
])("the domestic listing %s is searchable and available for routine recording", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(product.volume).toBe(volume ?? undefined);
  const query = volume ? product.name + " " + volume : product.name;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:6a864a5b52c87198f8c1e380", "리브엠"],
  ["listed:3a6165e2510496303d6541cd", "리브엠"],
  ["listed:a3ec6fd4c9fbb0318b446e1a", "리솔츠"],
  ["listed:1fd1dc0990c2be1d7a657e6c", "리솔츠"],
  ["listed:e85b773c16acec8361b44039", "리솔츠"],
])("the existing catalog ID %s still resolves exactly", (id, brand) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand });
  expect(exactRoutineLookupProducts(product.name, product.category)).toEqual([product]);
});
