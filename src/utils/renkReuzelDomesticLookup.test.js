import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:389709eb2673bf52bfaca274","cleanser",null],
  ["listed:3bcf565abf2459adacd58dc8","moisturizer","50ml"],
  ["listed:a2b67ec25c1bc696bf09a6ec","moisturizer","150ml"],
  ["listed:8fdc15eb8c7243836d0fd7cd","toner","150ml"],
  ["listed:1e0bd4561d49ac544a1753cb","serum","80ml"],
  ["listed:9e69d6ee77bba3b7ac0b4baa","serum",null],
  ["listed:8212ebbd17dc345ca4c1f7bd","moisturizer",null],
  ["listed:794a96493c62d2f7c92440f6","toner",null],
  ["listed:0474c48f6ef5524c292df994","toner",null],
  ["listed:0ca310f12a7609be212875bf","serum",null],
  ["listed:acb1c6d30985ce48a41c830e","toner",null],
  ["listed:074ac2865cb05df2f82857b0","moisturizer",null],
  ["listed:ab48354367ee6b8a70f390b5","serum",null],
  ["listed:004370017fd3353e92a36ab0","toner",null],
  ["listed:62cf4f6275d9cce4a090228a","moisturizer",null],
  ["listed:04f79430e7ec84222e18e3ba","serum",null],
  ["listed:d4b921c8b6126f11c071246d","cleanser",null],
  ["listed:ac94923265e444a4cc885d13","serum",null],
  ["listed:5503f0c87fb84c95897e7c24","serum",null],
  ["listed:01a74b0a363fbceed7368a9e","cleanser",null],
  ["listed:f82289a6352d8aa25183858a","serum",null],
  ["listed:b0341f9c13c0b54aa5abca1b","serum","20ml"],
  ["listed:24ee9613de8fa587070f73ae","moisturizer",null],
  ["listed:5fc5f8d48cbb803c9c73acea","moisturizer",null],
  ["listed:d3c1d76006131327728bbf84","moisturizer",null],
  ["listed:686a0c33475c9e9f4acfa778","serum",null],
  ["listed:97fca2f3119175d643bd779a","moisturizer",null],
  ["listed:e5ce0017f3431d65b80bcae4","cleanser","120ml"],
  ["listed:251d08935e47d65caf671415","moisturizer","100ml"],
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

test.each([
  ["listed:04643882ab6787f6c236b293", "serum"],
  ["listed:c01e15200c212a7b9bc2efdd", "moisturizer"],
  ["listed:c403263e9d11efcbf52d472d", "toner"],
  ["listed:ed1ca8b4b36d88432bdd843a", "cleanser"],
  ["listed:724266a3bd6d5659afca35bd", "toner"],
  ["listed:44ec6cff9e914cbd0aa97350", "toner"],
])("preserves the existing retailer ID %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,category});
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
