import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:91952b178a414bf812f78", "12", "serum", "50ml"],
  ["listed:6239dbdedba5d6d63466d", "23", "serum", "50ml"],
  ["listed:be8041a234edf809ef670", "35", "serum", "50ml"],
  ["listed:6ad72cae0ae1189b04a63", "486", "cleanser", "150ml"],
  ["listed:5cffb0511e2072e30723a", "505", "serum", "50ml"],
  ["listed:f44b260a51f8f137a4243", "59", "serum", "50ml"],
])("finds Blithe SKU %s by name and size and keeps it out of recommendations", (id, sku, category, volume) => {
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

test.each(["listed:eea4114673b6564e747d2309", "listed:1c9f1307109d29c92c0830c4"])(
  "preserves the existing Blithe lookup and routine ID %s",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  },
);
