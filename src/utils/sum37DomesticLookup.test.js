import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:ac6731631c4e044fe86cb2ec", "cleanser", "413", "250ml"],
  ["listed:0acde3b477da006f290cad53", "toner", "37", "170ml"],
  ["listed:68e77b0e50970f91117b4e4d", "moisturizer", "38", "120ml"],
  ["listed:ea82ade5df2609aad2bd9211", "serum", "29", "15ml"],
])("finds the domestic Sum37 listing %s without granting recommendation eligibility", (id, category, sourceProductId, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, sourceProductId, volume, listingOnly: true, formulaVerified: false });
  expect(product.image).toMatch(/^https:\/\/www\.sum37\.com\/web\/product\/big\//);
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeFalsy();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
