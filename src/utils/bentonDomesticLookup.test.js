import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:d353be7914b013fbb0a894d8","cleanser","80g"],
  ["listed:955e703672ba906b2e3703b8","toner","210g"],
  ["listed:df404c697daf5e9dfc8f2a27","toner","150ml"],
  ["listed:a1a9e2ee40b0e383d6a1e23f","toner","150ml"],
  ["listed:84fb5f9abbaadb1f1b8310ae","toner","150ml"],
  ["listed:21366fe6f2f58e1d5b16e8da","moisturizer","50g"],
  ["listed:51d85a81764f83971d35a12f","moisturizer","50g"],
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

test.each(["lookup:benton:107","listed:eda5caf515712708e26bba11","listed:30ff8c242a64e803fd3a52c0"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);
