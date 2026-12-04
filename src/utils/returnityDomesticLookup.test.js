import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:d582d8403a2125d847ec900a","toner","255ml"],
  ["listed:fd5be9c293b7281f2b39048c","cleanser","200g"],
  ["listed:c10e390f72cf5cfd43dde303","toner","300ml"],
  ["listed:188db470dc38990ca3e4962b","serum","60ml"],
  ["listed:1bf4bb299301792aae87d1cd","serum","85ml"],
  ["listed:77ba94defbc8b97f358f3cd8","moisturizer","60ml"],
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
  ["listed:5bf694594b5ef7df30ab0084","serum"],
  ["lookup:rejuvenil:51","moisturizer"],
  ["lookup:rejuvenil:52","moisturizer"],
  ["lookup:rejuvenil:53","toner"],
])("preserves the existing product identity %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,category});
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
