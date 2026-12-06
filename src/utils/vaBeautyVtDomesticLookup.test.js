import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:cfa39c3a850ae0351e144", "1000000039", "cleanser", "135ml"],
  ["listed:78ff9f4de4c1409a5bdbe", "1000000676", "toner", "120ml"],
  ["listed:7fb3400fac460cdd7d447", "1000000678", "serum", "68ml"],
  ["listed:a1cf808333cc8fcbb83b8", "1000000679", "moisturizer", "100ml"],
  ["listed:10be02daf5b129a074122", "2472", "serum", "30ml"],
])("finds V&A Beauty and VT SKU %s by name and size and keeps it out of recommendations", (id, sku, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get(product.brand === "브이티" ? "product_no" : "goodsNo")).toBe(sku);
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "cleanser" ? "moisturizer" : "cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:bca7a3af320227c64074affe", "listed:45e2f606be26cf60e93efb23"])(
  "preserves the existing V&A Beauty and VT lookup and routine ID %s",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  },
);
