import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:9e13d6da74dff6f5742df", "42", "cleanser", "500ml"],
  ["listed:98be3241e286a6d0d8d71", "112", "cleanser", "300ml"],
  ["listed:13584a35bd6e2234b57b6", "83", "moisturizer", "80ml"],
  ["listed:97a7e59a27094284faf92", "116", "moisturizer", "50ml"],
])("finds BeautyRecipe SKU %s by name and size and keeps it out of recommendations", (id, sku, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("product_no")).toBe(sku);
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "cleanser" ? "moisturizer" : "cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:f23b33111b77eb3339da0290", "listed:c517baa267484c556c46b109"])(
  "preserves the existing BeautyRecipe lookup and routine ID %s",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, "cleanser")).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  },
);
