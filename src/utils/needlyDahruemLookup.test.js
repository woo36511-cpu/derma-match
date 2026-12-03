import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:6c9a2dbf7f3a332ade41efed","니들리 데일리 토너 패드","80매","toner","https://needly.co.kr/product/detail.html?product_no=78"],
  ["listed:8b986d09be3dd9a142474056","DR다룸 포어 퓨리파잉 폼 클렌저","150ml","cleanser","https://dahruem.com/product/dr%EB%8B%A4%EB%A3%B8-%ED%8F%AC%EC%96%B4-%ED%93%A8%EB%A6%AC%ED%8C%8C%EC%9E%89-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80/51/"],
])("the domestic listing %s is available in search and routine only", (id, name, volume, category, listingUrl) => {
  const entry = getRoutineLookupProduct(id);
  const query = name + " " + volume;
  expect(entry).toMatchObject({ id, volume, category, listingUrl, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(query, category)).toEqual([entry]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["lookup:needly:212", "listed:ccace68c9158210f6d246cd9", "listed:e45d14676cc1722dff8e66ad", "lookup:neutrogena:dc-acne-foaming-cleanser"])(
  "existing listing %s retains its identity", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
