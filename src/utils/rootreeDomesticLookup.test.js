import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:a020ee4a1efd4e05eadc0677","toner","125ml"],
  ["listed:70675d29cb5720f6b6665efb","serum","50ml"],
  ["listed:4b0df45c2099078535574e64","serum","50ml"],
  ["listed:11e41b586ce27b0f2bb76441","moisturizer","60g"],
  ["listed:dd0fb0f9f29790eb90206a04","toner","125ml"],
  ["listed:7ca1e92a24a4b95647d56c92","moisturizer","50g"],
  ["listed:de3e421e7dff99877a488711","toner","200ml"],
  ["listed:8b773cfdcb7aa7c3ebebbbcf","moisturizer","50g"],
  ["listed:a5e444a425ea5fcc469e26c9","cleanser","120ml"],
  ["listed:c8c8dbba654415ee708816d8","serum","40ml"],
  ["listed:027a8ab242729a7b29512943","moisturizer","50g"],
  ["listed:0ff0f61711ebdb392ca73970","cleanser","150g"],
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

test.each(["listed:53ae23a1fe5a99c394b4aa2d","listed:878df90f41ca854a5020c286","listed:9e2896980f9ab46a0821196c"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
