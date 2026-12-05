import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:8b2cd05f8b6c66d19d27fc22","cleanser","200ml","https://www.bobbibrown.co.kr/product/14013/144291/skincare/cleansers-toners/--200ml"],
  ["listed:97aade459f1cbe96ef37f0f2","cleanser","125ml","https://www.bobbibrown.co.kr/product/14013/7748/skincare/cleansers-toners/-125ml-fy24-reno"],
  ["listed:09a77c626d324604f9d175b8","serum","14ml","https://www.bobbibrown.co.kr/product/14015/116664/skincare/serums-treatment/-14ml"],
  ["listed:2614b6c14ace00cb1a479711","serum","30ml","https://www.bobbibrown.co.kr/product/14015/124182/skincare/serums-treatment/--30ml"],
  ["listed:3d1368b02876dc43c21a7d4c","cleanser","150ml","https://www.baell.kr/product/detail.html?product_no=37"],
  ["listed:c2cc475e00b45524fd61fc3d","toner","150ml","https://www.baell.kr/product/detail.html?product_no=39"],
  ["listed:526e61ff554e6d44b12c3f06","moisturizer","70ml","https://www.baell.kr/product/detail.html?product_no=59"],
  ["listed:97ab64ba88beabfa0c810ab1","moisturizer","70ml","https://www.baell.kr/product/detail.html?product_no=91"],
])("connects %s to adult facial search and routine recording", (id, category, volume, listingUrl) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
  const query = product.name + " " + volume;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:9d374101ee55cd813b344865","cleanser","A000000199278"],
  ["listed:6ec96baf440b707f926e893d","moisturizer","A000000156837"],
  ["listed:ffd676ed52df2e409699c89b","moisturizer","A000000159747"],
  ["listed:4677164d864b1cad605ab12c","toner","A000000157768"],
  ["listed:caf420d97f559c42ba00ea4a","serum","A000001006551"],
  ["listed:d3efc89158c24a2639f26733","serum","A000001006552"],
])("preserves the existing exact search and saved routine lookup for %s", (id, category, retailerId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(new URL(product.listingUrl).searchParams.get("goodsNo")).toBe(retailerId);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
