import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:af1729bc92350224cf2fd3a8","cleanser","125ml"],
  ["listed:9c5043eb9fb9296936125d58","cleanser","200ml"],
  ["listed:5dff71ada5191d67b3e737be","toner","150ml"],
  ["listed:262afa32aa819f928afce110","serum","30ml"],
  ["listed:295a9872049bbaa3d8247061","moisturizer","50ml"],
  ["listed:9fdfa62fad4e0da34bdaae47","moisturizer","50ml"],
  ["listed:48048a6cf373a18050bdc013","moisturizer","75ml"],
  ["listed:58ebf03f576883d75c2d96b6","moisturizer","60ml"],
  ["listed:277f1fcd3aa14297d1da64fd","moisturizer","100ml"],
  ["listed:2d8d142d7bb6a58fb90c899a","moisturizer","50ml"],
  ["listed:e41040fbf60947790e45e18e","cleanser","100ml"],
  ["listed:8b7d05cf1197c5fbabcbd1b7","moisturizer","50ml"],
  ["listed:dbbfa3934773d33a0ea915ce","serum","50ml"],
  ["listed:31a94d71eed7ad6a86b97261","toner","310ml"],
])("the domestic listing %s is searchable and can be saved to a routine", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false });
  const query = product.name + " " + volume;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:6478396cd196168915f4d392", "listed:5d3d53690561077b4d0bcd56", "lookup:labcle:51"])(
  "the existing product %s retains its exact lookup",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
