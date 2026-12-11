import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:7143a12f381cf986c0e907ea", "lookup:rdrd:36", 28],
  ["listed:67aafabc9abeddc87aef6f8b", "lookup:rdrd:37", 36],
  ["listed:925f894938a86966e3bf79c8", "lookup:rdrd:35", 29],
  ["listed:5d6efdd8d595de57d0d116ed", "lookup:rdrd:36", 28],
  ["listed:c7c2dd1c51eecdca29653f23", "lookup:rdrd:34", 24],
])("reuses only the matching domestic rdrd 95g toner formula for %s", (id, formulaLookupId, ingredientCount) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, formulaLookupId, category: "toner", volume: "95g", listingOnly: true, formulaVerified: false });
  expect(product.experienceLookupId).toBeUndefined();
  expect(searchRoutineProducts(product.name, 12, false, ["toner"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse("2026-12-11T00:00:00Z"));
  expect(formula).toMatchObject({ category: "toner", volume: "95g", hydrationSignal: true });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(readOfficialFormula(null, { ...product, volume: "999g" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/product/1" }, Date.parse("2026-12-11T00:00:00Z"))).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
