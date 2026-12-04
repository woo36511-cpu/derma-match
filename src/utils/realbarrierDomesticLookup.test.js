import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:3731cd7d0245ee40af240c15","moisturizer","65ml"],
  ["listed:13005f9702a76136a1e68171","moisturizer","200ml"],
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
  ["lookup:realbarrier:251", "50ml"],
  ["lookup:realbarrier:131", "150ml"],
  ["lookup:realbarrier:379", "75ml"],
])("existing Real Barrier ID %s keeps its current lookup identity", (id, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id, volume});
  expect(exactRoutineLookupProducts(product.name + " " + volume, "moisturizer")).toContain(product);
});
