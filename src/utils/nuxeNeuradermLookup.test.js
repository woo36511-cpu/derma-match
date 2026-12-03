import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const rows = [
  ["listed:d2f835e8a15ac1a3b9a6faa5","눅스 베리로즈 리프레쉬 토너","toner","200ml"],
  ["listed:b55e3f913259ba40c7a071f7","눅스 슈퍼 세럼 10","serum","30ml"],
  ["listed:510a7df2b4d8f1786867399e","눅스 베리로즈 무스폼 클렌저","cleanser","150ml"],
  ["listed:bf7d0d64984b4ec5bb23a940","뉴라덤 약산성 카밍 폼 클렌저","cleanser","100ml"],
  ["listed:3db19837923af8413b7a7473","뉴라덤 뉴로락토 토너","toner","150ml"],
  ["listed:6a1acba9574b67a08fd26b5d","뉴라덤 딥카밍 미스트","toner","100ml"],
  ["listed:1fb79ca4e5a7c8e10ec30987","뉴라덤 코어타임 앰플","serum","50ml"],
  ["listed:11683c1c7e1fda13278057b3","뉴라덤 코어타임 시너지 에센스","serum","155ml"],
  ["listed:6cd5c0bb42c9634f92e199d3","뉴라덤 뉴로락토 모이스처라이저","moisturizer","80ml"],
];

test.each(rows)("the Korean retail listing %s has a stable search-only identity", (id, name, category, volume) => {
  const entry = getRoutineLookupProduct(id);
  const query = name + " " + volume;
  expect(entry).toMatchObject({ id, category, volume, formulaVerified: false, listingOnly: true });
  expect(entry.listingUrl).toMatch(/^https:\/\//u);
  expect(exactRoutineLookupProducts(query, category)).toEqual([entry]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["listed:6c07316eebfe75e2ec3defa7", "listed:48648752529021af2bea5471", "listed:c9b649e2ffa4d48eac91c9bd", "listed:2d86b91c5ed2f760613de7d5"])(
  "the previously searchable %s retains its ID", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
