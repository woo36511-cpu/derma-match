import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:332ffa713259ae6e401a0e43","cleanser","200ml"],
  ["listed:c2bb5076259a77f5b5de3386","cleanser","120g"],
  ["listed:a48b84e41acc3ecdd50b1ef9","cleanser","200ml"],
  ["listed:6c5b1a4012ffc9e6db3f204a","serum","150ml"],
  ["listed:30c907273d4912cf489ec21b","moisturizer","80ml"],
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
  ["lookup:leaders:1055", "lookup:leaders:1055"],
  ["lookup:leaders:1511", "lookup:leaders:1511"],
  ["lookup:leaders:1515", 136],
])(
  "existing search ID %s still resolves",
  (id, canonicalId) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(canonicalId);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
