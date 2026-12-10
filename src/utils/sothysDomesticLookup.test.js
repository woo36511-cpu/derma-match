import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:523de79aa4dc87eedd1f2f52", "cleanser", "21"],
  ["listed:f34e06e4a78ec797da950f78", "serum", "240"],
])("finds the domestic Sothys listing %s and keeps search-only eligibility", (id, category, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, sourceProductId, volume: "200ml", listingOnly: true, formulaVerified: false });
  expect(product.image).toMatch(/^https:\/\/aespia\.co\.kr\//);
  expect(exactRoutineLookupProducts(`${product.name} ${product.volume}`, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("retains the previously saved professional cleansing milk listing", () => {
  const id = "listed:55433419fd095fbca7c85b31";
  const product = getRoutineLookupProduct(id);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product)).id).toBe(id);
});
