import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:152c25f3337157130119e8cd","toner","150ml"],
  ["listed:6c2fec654c5a7f481c596ba9","serum","50ml"],
  ["listed:82dbfc158edc036787c41524","serum","30ml"],
  ["listed:2b10204e0ad74ceb9cb79b71","serum","30ml"],
  ["listed:522422b06fa9cf0aae96cf43","cleanser","120ml"],
  ["listed:74d1833c12f8c1c79d575129","cleanser","150ml"],
  ["listed:5e0e20b5e550ee5c4dc4b2c1","toner","200ml"],
  ["listed:17f207113832f29d8e621de2","toner","200ml"],
  ["listed:26a889b65f6576d788b700f9","toner","100ml"],
  ["listed:e6af6a4ae176f0e6bc71e0ab","serum","60ml"],
  ["listed:ad1958f8cd8911a47ae20332","serum","40ml"],
  ["listed:f96b8c5f7b28e0cb2705687a","moisturizer","80ml"],
  ["listed:a554827fb4684064ff2d27ed","moisturizer","30ml"],
  ["listed:5d7cb4626b557d4164aa3111","moisturizer","50ml"],
  ["listed:675eb816c50b9d1de440609e","moisturizer","80ml"],
])("the domestic listing %s is searchable and available for routine recording", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(product.volume).toBe(volume ?? undefined);
  const query = volume ? product.name + " " + volume : product.name;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:899dfa3cdd575f10623a44bd", "listed:b8cd006266f3ba2728b1574b", "listed:02465c009715740f15b89e6a"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
