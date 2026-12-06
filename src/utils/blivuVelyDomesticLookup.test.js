import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:41902962307f7e8861eb9", "77", "moisturizer", "80ml"],
  ["listed:79baa7c9cbb512b6589df", "78", "serum", "30ml"],
  ["listed:30e0ea328bf6ab0984834", "79", "serum", "30ml"],
  ["listed:a0c07cf4b52c3c383d64d", "18101", "serum", "35ml"],
  ["listed:c97cb73410920c28c3ef1", "18214", "moisturizer", "50ml"],
  ["listed:eb7baa3a5eb2c5db403c5", "19460", "moisturizer", "50ml"],
  ["listed:336f5717a519dc98ae9bd", "20284", "toner", "300ml"],
  ["listed:5c5a9fe9d50d437b4d16e", "22050", "moisturizer", "50ml"],
  ["listed:0ea34a0aa93ea32025ef5", "22086", "serum", "100ml"],
  ["listed:0a8c5b446a8fcea2d07a9", "22108", "toner", "165ml"],
  ["listed:14c545eaa7e48f91f4696", "22136", "moisturizer", "50ml"],
])("finds Korean Blivu and Vely Vely SKU %s by name and size and keeps it out of recommendations", (id, sku, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("product_no")).toBe(sku);
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "serum" ? "toner" : "serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:baf9638bb06b80019936d043", "listed:bd610d1b7f635fcce6615c8c"])(
  "preserves the existing Blivu and Vely Vely lookup and routine ID %s",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  },
);
