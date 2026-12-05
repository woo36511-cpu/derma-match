import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  [
    "listed:2dccb26db414d9b88470c3e4",
    "moisturizer",
    "100ml"
  ],
  [
    "listed:4194cb4f243e69219be4f6ed",
    "toner",
    "70매"
  ],
  [
    "listed:34da8dbcc06fb6a403df332c",
    "serum",
    "50ml"
  ],
  [
    "listed:06e51f5d5dd6af1cbd2077b2",
    "moisturizer",
    "80ml"
  ],
  [
    "listed:a58154cc2f86c21b8af1cf13",
    "serum",
    "50ml"
  ],
  [
    "listed:38fde51f40793f9838a4a6ea",
    "moisturizer",
    "50ml"
  ],
  [
    "listed:e6e559a67a038316959fae67",
    "serum",
    "145ml"
  ]
])("finds domestic listing %s under its exact category and preserves it in a routine", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:5b5173bc6c4786b0b4ea2744", "listed:6cc0b6599bd7bbcf65054936"])(
  "retains the saved routine lookup for existing Bartera and Barle ID %s",
  id => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id });
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  },
);
