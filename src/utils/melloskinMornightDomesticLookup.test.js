import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:2ac4d8004b47b2ab16c1f5e5","cleanser","120ml"],
  ["listed:39e12307c4a96e693e0ced60","serum","50ml"],
  ["listed:023d27d353ed7c1338653f90","cleanser","200ml"],
  ["listed:9cf27235c80f56ec55ad638c","cleanser","100g"],
  ["listed:ae2eb67fa7d8525fb25294c7","cleanser","100g"],
  ["listed:2dcdc2ac70c2ddd5cefb7d06","cleanser","150g"],
  ["listed:8c9f2ade289522d750f1f0d7","cleanser","100g"],
  ["listed:01fcc28946c91930f72c73f1","cleanser","150g"],
  ["listed:b74651024784ef5fc6342dda","cleanser","150g"],
  ["listed:3d3b91c7d4843afda4733484","toner","200ml"],
  ["listed:c6287d1dde13cbc56c5c001a","toner","200ml"],
  ["listed:40c64be7756e6a82de598423","toner","100매"],
  ["listed:14f8f762b08fbbab77282ced","toner","70매"],
  ["listed:e53f37af951585e10b0e3fef","toner","100매"],
  ["listed:afebe7734f5313a8a8178496","serum","50ml"],
  ["listed:9013b19d1ee48ee577438c85","serum","50ml"],
  ["listed:8a6e5d2df08191fc1688f50b","moisturizer","100g"],
  ["listed:b4a9cfba42bb562fb4e22b75","moisturizer","120ml"],
  ["listed:5537531491eb01c32cdfbca2","moisturizer","50g"],
  ["listed:09ff6e16591efd61a6d2ff29","moisturizer","80g"],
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

test.each(["listed:09a3fcf93c95026fcb3df026","listed:5358035e195bd683eb5829e0","listed:338df31edeb3ac771dfa1343","listed:a8934fb7990a762c24f90ed9","listed:817367ae17e5ea8bf45dcaeb"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
