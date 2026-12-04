import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:3ef8c8c8fa8e5a9fb62a00ca","cleanser","180ml"],
  ["listed:4ae65892dc5c723fdd053456","cleanser","180ml"],
  ["listed:7b8fade0cf1bd49b9ef06ad1","toner","180ml"],
  ["listed:16ea76a8bf67ec2e212bfaee","toner","120ml"],
  ["listed:f54212d1471f504bcb3e9d4d","toner","60ml"],
  ["listed:2d6d65c570c5944644f1474d","toner","60ml"],
  ["listed:2d9cb5ae0d3bda892d14e37b","toner",null],
  ["listed:3d4790fdd5ed31f4b2e7d972","toner","120ml"],
  ["listed:d2404a5300de01842d9cd898","serum","30ml"],
  ["listed:31c15387050355ee2479bd0a","serum","30ml"],
  ["listed:202f912f5e62cb938bf48a6c","serum","30ml"],
  ["listed:f6d7b27227b13d60409527da","serum",null],
  ["listed:dec07517f53ae59221ec5574","serum","30ml"],
  ["listed:db0cc45cc5803719012974eb","serum","30ml"],
  ["listed:4c192897e13465cecd8d6d1c","serum","30ml"],
  ["listed:9892e14a5ba58753bbcbd86a","moisturizer","52ml"],
  ["listed:719b82a636ba338efccc6b6a","moisturizer","125ml"],
  ["listed:ee7dcea7ccaacfae18d37a63","moisturizer","75ml"],
  ["listed:8e9f4978219ce92f1409a8da","moisturizer","52ml"],
  ["listed:a01548d48a568e4ce751f877","moisturizer","52ml"],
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

test.each(["lookup:lemieux:122","lookup:lemieux:409","lookup:lemieux:482"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);

test.each([
  ["listed:2d9cb5ae0d3bda892d14e37b",["르뮤 오 마이 글로우 액티베이터 240ml","르뮤 오 마이 글로우 액티베이터 480ml"]],
  ["listed:f6d7b27227b13d60409527da",["르뮤 EGF-DNA 세럼 30ml","르뮤 EGF-DNA 세럼 60ml"]],
])("volume options for %s resolve to the same search ID", (id, aliases) => {
  const product = getRoutineLookupProduct(id);
  for (const alias of aliases) {
    expect(exactRoutineLookupProducts(alias, product.category)).toEqual([product]);
  }
});
