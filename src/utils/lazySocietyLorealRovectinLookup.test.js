import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:2bfa6a87108d35fc3af2c9e4","moisturizer","150g"],
  ["listed:263fbdc77a75f93a5fb147cc","moisturizer","100ml"],
  ["listed:5199f85662ec12618d323474","moisturizer","50ml"],
  ["listed:7c9b8de90a2d867ee8965c1a","moisturizer","120ml"],
  ["listed:b75306f804124f6e0de8d234","moisturizer","50ml"],
  ["listed:6ac4dcd49ee893575cfb11a3","toner","20매"],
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

test.each(["listed:6662d163d66b5952a46555be", "listed:be42bf6322a51f0b6c4b39f8", "listed:3f03b7a16da4fe0c85b18142", "listed:4b90e890bfaedb219f021a66", "lookup:rovectin:691"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
