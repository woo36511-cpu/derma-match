import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:a693e7be19f09ae790609356","toner","55ml"],
  ["listed:17053ebb2e70637fa4084c0f","cleanser","90ml"],
  ["listed:aa150eb1262727487ae06008","toner","55ml"],
  ["listed:d3b42f07a1fb598ef8cf6c46","toner","100ml"],
  ["listed:552e28f07d3d1aa878a5430e","toner","60매"],
])("finds millimilli and Milk Touch listing %s and saves it to a routine", (id, category, volume) => {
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
  ["listed:70fc7f5a3d76bbea8c5a8ee3","serum"],
  ["lookup:milktouch:1272","serum"],
  ["lookup:milktouch:1357","moisturizer"],
])("preserves existing millimilli and Milk Touch listing %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
