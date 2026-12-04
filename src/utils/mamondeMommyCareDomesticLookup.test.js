import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:433fe6d7e8a18bf01d79c137","moisturizer","180ml"],
  ["listed:ebfc4533c9ba30d750412497","cleanser",null],
  ["listed:af1d7b65eebe7782ad95efe1","cleanser","50g"],
  ["listed:91716222d4b4925cfdc1502f","cleanser","50g"],
  ["listed:620d69ef1027ece2bfa3e33d","cleanser",null],
  ["listed:1c13f06540eb031a677e842c","toner",null],
  ["listed:8b5d4e29250d58e0216aa184","toner","200ml"],
  ["listed:ea8193a475b29f4ef2abe025","toner","60매"],
  ["listed:cf0cd54a3503bcfe89dc9b82","toner",null],
  ["listed:89feaed098cfd5cfab086efa","toner",null],
  ["listed:bbfc3c038e5dc4618bd1f3be","serum","50ml"],
  ["listed:3155c10f148d4f7cb0b46c41","serum",null],
  ["listed:fa58fff219794646411b73b3","serum",null],
  ["listed:ba8a622340aead990859f206","serum",null],
  ["listed:1729a30c4897aa92ba5dc06b","serum",null],
  ["listed:f6b219039e7ef1795e31baa3","serum","50ml"],
  ["listed:8abe24d3de6afc555f0456b3","serum",null],
  ["listed:227c9a07adeee8901d036a0b","moisturizer",null],
  ["listed:c9e4f0b515cac020daa538ce","moisturizer","50g / 80g"],
  ["listed:6f4fe17447f20e1526ad490e","moisturizer",null],
  ["listed:927352d416cf164e05103a18","moisturizer",null],
  ["listed:23843523e9475fbd1e7ddc99","moisturizer",null],
  ["listed:297e6366dd48714053bf1c40","moisturizer",null],
  ["listed:dbfff08ba159738efc42288c","moisturizer",null],
  ["listed:d97e61e05a6fea0c11a1fa2f","moisturizer",null],
  ["listed:2ef4e0d1f565878076da85ce","moisturizer",null],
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
  ["lookup:mamonde:81","moisturizer"],
  ["lookup:mamonde:82","toner"],
  ["lookup:mamonde:85","toner"],
  ["listed:bd66135e63d6e67802c4e0e0","cleanser"],
  ["listed:d7cf725118ab691533e797c6","cleanser"],
  ["listed:27815da67518d9cb702ea716","serum"],
  ["listed:af9868de937cc672376c71d8","serum"],
])("preserves the existing product identity %s", (id, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,category});
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
});
