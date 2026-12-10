import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:da915d1f1cb47bee93fb1c4b", "50ml", 47],
  ["listed:3cd85b4e973849240336029f", "50ml", 30],
  ["listed:28a29437994c3f1e46268093", "50ml", 55],
  ["listed:99eefd5f35e5bc35eae3180f", "30ml", 31],
])("publishes the exact domestic VT disclosure for %s without recommendation approval", (id, volume, ingredientCount) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "serum", listingOnly: true, formulaVerified: false });
  expect(product.name).toContain(volume);
  expect(exactRoutineLookupProducts(product.name, "serum")).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, ["serum"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z"));
  expect(formula).toMatchObject({ volume, hydrationSignal: false });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "100ml" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:f664954fef03fbf7e0ef58ec", "cleanser", "80ml", 44],
  ["listed:1e66621dba1ec620f7fe8f94", "moisturizer", "15ml", 88],
])("publishes the exact domestic VT cleanser or moisturizer disclosure for %s", (id, category, volume, ingredientCount) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(product.name).toContain(volume);
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z"));
  expect(formula).toMatchObject({ volume, hydrationSignal: false });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "1000ml" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:3e83fc85c61860aaa591f949", "30ml"],
  ["listed:837ae91def8ff1054e80365a", "15ml"],
  ["listed:5bc394a7fc70dd3b9c7b6dbb", "30ml"],
  ["listed:2779877fadfe95df22580931", "15ml"],
  ["listed:c5cf5aa908dfd2bf055fafdf", "30ml"],
  ["listed:35f933401911aa3610f156cb", "30ml"],
  ["listed:d0621abb9545ae3cd4829758", "50ml"],
  ["listed:689eb65cb531bb63d20c3bdb", "200ml"],
  ["listed:246431013004ed71df61826f", "50ml"],
])("keeps the unresolved VT listing %s searchable but formula-unpublished", (id, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ formulaVerified: false });
  expect(product.name).toContain(volume);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
});
