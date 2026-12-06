import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const newListings = [
  ["listed:8825e30068f5861d840f5469", "moisturizer", "100ml", "70"],
  ["listed:8b3bfeb619628cb471dd4eaf", "toner", "170ml", "98"],
  ["listed:68656bd5be5fffa5518013e5", "moisturizer", "50ml", "108"],
  ["listed:c2b615b0993be11d0c797e41", "toner", "120g", "110"],
  ["listed:4ee52584a5d66b1012b71761", "serum", "10g × 3", "50"],
];

test.each(newListings)("registers %s as a domestic search-only listing", (id, category, volume, sourceId) => {
  const product = getRoutineLookupProduct(id);
  const listingUrl = `https://beiskin.com/product/detail.html?product_no=${sourceId}`;
  expect(product).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:9487e050668d27d2d1c6d5a4", "cleanser"],
  ["lookup:varihope:649", "cleanser"],
  ["lookup:varihope:326", "toner"],
  ["lookup:varihope:329", "moisturizer"],
])("preserves the existing Korean lookup and saved routine for %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
