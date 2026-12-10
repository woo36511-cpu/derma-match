import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test("publishes the exact domestic VT Mild Reedle Shot 50 disclosure without recommendation approval", () => {
  const id = "listed:3cd85b4e973849240336029f";
  const volume = "50ml";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "serum", listingOnly: true, formulaVerified: false });
  expect(product.name).toContain(volume);
  expect(exactRoutineLookupProducts(product.name, "serum")).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, ["serum"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z"));
  expect(formula).toMatchObject({ volume, hydrationSignal: false });
  expect(formula.ingredients).toHaveLength(30);
  expect(readOfficialFormula(null, { ...product, volume: "100ml" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:3e83fc85c61860aaa591f949", "30ml"],
  ["listed:837ae91def8ff1054e80365a", "15ml"],
  ["listed:da915d1f1cb47bee93fb1c4b", "50ml"],
  ["listed:5bc394a7fc70dd3b9c7b6dbb", "30ml"],
])("keeps the unresolved VT listing %s searchable but formula-unpublished", (id, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ formulaVerified: false });
  expect(product.name).toContain(volume);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
});
