import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:55db7b505942e67a0e181619","cleanser","200ml"],
  ["listed:6de9d211cde8e882194d15b1","cleanser","300ml"],
  ["listed:39f767ea9d3882fe7ada7dd3","cleanser","120ml"],
  ["listed:423624f5fbf549f215df282f","cleanser","300ml"],
  ["listed:f4b6104073701d96edc013a4","cleanser","200ml"],
  ["listed:df942469c2bf862c6e7565fe","cleanser","200ml"],
  ["listed:ea439f9b056b362d16787c02","toner","220ml / 60매"],
  ["listed:2f044f267a93888f5735c056","toner","250ml"],
  ["listed:6d305ce230b2fd6cd788568f","toner","250ml"],
  ["listed:c5402588c18c9a3dda4e8b3e","serum","100ml"],
  ["listed:c1cf2e64d08d5cdfdfe53aa2","serum","50ml"],
  ["listed:98040eb4b6b00841ce217c25","serum","50ml"],
  ["listed:4d979d7a682ef3b1050cbac0","serum","30ml"],
  ["listed:329917e98add289067e883d4","serum","30ml"],
  ["listed:c2d1f76bf710479616dd3b3a","moisturizer","50g"],
  ["listed:0581cf7acf153ecdae041deb","moisturizer","80g"],
  ["listed:19ece3efa920824002dfe848","moisturizer","100ml"],
  ["listed:bab8ccaf013bd60b5812557e","moisturizer","100g"],
  ["listed:d39bc85638a4a96cf548a1f8","moisturizer","60ml"],
  ["listed:a4942f42e0dbb143882078e7","moisturizer","120ml"],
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
  ["listed:bceab2ce22b30b5f633492b8","serum"],
  ["listed:e7537802136f7a32e4165c7a","serum"],
  ["listed:58147d0a5ecd03e58d5652fb","serum"],
  ["lookup:manyo:1867","cleanser"],
  ["listed:7d7c6485a957e1e9f8cbbc1a","cleanser"],
  ["listed:9be8c5040840f6a9ecbed6d6","cleanser"],
  ["lookup:manyo:1906","moisturizer"],
  ["listed:137095fc5e33f0d8419abbad","moisturizer"],
])("preserves the existing product identity %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,category});
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
