import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:d35ea13358253d1471bcd168", "cleanser", "150ml", "110"],
  ["listed:6455e409bb0fe2aad1cb42d2", "toner", "210ml", "64"],
  ["listed:55edbb44aef5620aee1876f3", "serum", "50ml", "162"],
  ["listed:0d0b92688f4182a5c28d4d42", "serum", "100ml", "120"],
  ["listed:ceb945010e18b7330efa2540", "serum", "50ml", "100"],
  ["listed:dafd6bdf01f9d9ae7df16de9", "serum", "50ml", "99"],
  ["listed:d33821a07b38a820744c94f6", "serum", "50ml", "98"],
  ["listed:51eb386dd3ba26da204170bd", "moisturizer", "70ml", "165"],
  ["listed:08758904381c756bdd0d4133", "moisturizer", "100ml", "63"],
])("registers starlike product %s in the confirmed adult facial category", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    brand: "스타라이크",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.image).toMatch(/^https:\/\/ecimg\.cafe24img\.com\//);
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("preserves the existing starlike cleansing-oil lookup without duplicating sets or the unclassified mist", () => {
  expect(getRoutineLookupProduct("listed:88d3f03d4f4a9ec84c20f780")).toMatchObject({
    brand: "스타라이크",
    category: "cleanser",
  });
  expect(searchRoutineProducts("스타라이크", 20, false).matches).toHaveLength(10);
  expect(searchRoutineProducts("크림 미스트", 20, false).matches.some(product => product.brand === "스타라이크")).toBe(false);
});
