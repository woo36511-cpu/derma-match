import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:1e283b75553d86cb1ac83d48","serum","2ml × 14개 (28ml)"],
  ["listed:449ac1e9391a49ecd30b341e","toner","220ml / 60매"],
  ["listed:90e8c8fac67a61f160418727","serum","30ml"],
  ["listed:511ce7530fa02f7330bf2263","toner","100ml"],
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
  ["lookup:rejuran:46","toner"],
  ["lookup:rejuran:45","moisturizer"],
  ["lookup:rejuran:105","serum"],
  ["lookup:rejuran:558","cleanser"],
  ["listed:b1bfc2283d44bd4a8a236c63","serum"],
  ["listed:c8b303f900ed1883e33f4177","moisturizer"],
])("preserves the existing product identity %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,category});
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
