import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:30004c6fbdfa498c83c2c", "147", "serum", "150ml"],
  ["listed:7a16fbe5140c3fdb40ba8", "226", "moisturizer", "100ml"],
])("finds Black Monster SKU %s by name and size and keeps it out of recommendations", (id, sku, category, volume) => {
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

test.each(["listed:c9fb9a9b2d4c7b05a1570c79", "listed:0fc5d8a136c38fdd8ae0f753"])(
  "preserves the existing Black Monster lookup and routine ID %s",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  },
);
