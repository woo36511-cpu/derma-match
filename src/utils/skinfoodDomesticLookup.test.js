import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:9189b05727a022e0fef622b3", "cleanser", "150g", "10323366"],
  ["listed:56327f2799cd73e527367b1f", "serum", "30ml", "10323696"],
  ["listed:6c4537001c2e0ad2917bf8fb", "cleanser", "150ml", "1463"],
  ["listed:817cc9c751cdc8ead650f96b", "toner", "180ml", "1532"],
  ["listed:3821c95b9194e1cd4e8642bc", "moisturizer", "70ml", "10321856"],
  ["listed:9f1c45cbbe49ffcb62284284", "moisturizer", "180ml", "1531"],
])("registers SKINFOOD product %s in the confirmed search category", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
