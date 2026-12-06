import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test("finds the official Korean Bonajour skin booster under serums and in personal routines", () => {
  const id = "listed:8f0fe71f510aea63f4bbb5";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "serum", volume: "100ml", listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${product.volume}`;
  expect(exactRoutineLookupProducts(query, "serum")).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, ["serum"]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["lookup:bonajour:91", "lookup:bonajour:348", "lookup:bonajour:116"])(
  "preserves the exact lookup and routine entry for %s",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  },
);
