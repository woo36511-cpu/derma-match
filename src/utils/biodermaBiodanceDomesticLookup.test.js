import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:1d4511701c475d9518abcfee","moisturizer","40ml","https://naosmall.kr/product/detail.html?product_no=1346"],
  ["listed:5ec24debdfbeb8c24bbb7818","moisturizer","30ml","https://naosmall.kr/product/detail.html?product_no=1424"],
  ["listed:7bd669ad8aa31d63ecd38075","toner","60매","https://www.biodance.co.kr/product/detail.html?product_no=265"],
  ["listed:eb43b208f1bdc9c46fc270fc","serum","30ml","https://www.biodance.co.kr/product/detail.html?product_no=671"],
])("registers %s for its Korean size and search category", (id, category, volume, listingUrl) => {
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
  ["lookup:bioderma:1474","moisturizer"],
  ["lookup:bioderma:1032","cleanser"],
  ["listed:6ae3cbdec70f15e0cf5ba640","moisturizer"],
  ["lookup:biodance:570","toner"],
  ["lookup:biodance:22","toner"],
])("preserves the existing ID and saved routine lookup for %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
