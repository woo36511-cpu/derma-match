import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const rows = [
  ["listed:cd15f9a7ea84195ef948a666","네오젠 리얼 하트리프 수딩 크림","80g","moisturizer"],
  ["listed:5f5eaf9e231a594255543e10","네오젠 아줄렌 진정 크림","50ml","moisturizer"],
  ["listed:73f866eb90d29c51e74266c5","네오젠 리얼 비타C 크림","50ml","moisturizer"],
  ["listed:98d136d151cb994eede27e15","네이처리퍼블릭 어린녹차 순한 토너","155ml","toner"],
  ["listed:5df541906c6ae692dacef37e","네이처리퍼블릭 진생 로얄 실크 토너","130ml","toner"],
  ["listed:63216ec574724ab0044289b1","네이처리퍼블릭 슈퍼 아쿠아 맥스 수분 토너","150ml","toner"],
  ["listed:c9b944757bf14c9d2fdd8482","네이처리퍼블릭 스네일 솔루션 스킨 부스터","130ml","toner"],
  ["listed:4f51f39cd737b00a6190a7ea","네이처리퍼블릭 어린녹차 순한 크림","55ml","moisturizer"],
  ["listed:09d5a047f9e48106554bc457","네이처리퍼블릭 진생 로얄 실크 워터리 크림","60ml","moisturizer"],
  ["listed:29af9d50bcd4d5945255133e","네이처리퍼블릭 콜라겐 드림 크림","50ml","moisturizer"],
  ["listed:d430e32b67930e86f4a4b0fa","네이처리퍼블릭 스네일 솔루션 크림","52ml","moisturizer"],
  ["listed:17ecf2f3d671688ea9ed0b8c","네이처리퍼블릭 슈퍼 아쿠아 맥스 모이스처 수분크림 (건성용)","80ml","moisturizer"],
  ["listed:ca0c75cc85dd58de245b0033","네이처리퍼블릭 히아테놀 하이드라 크림","50ml","moisturizer"],
  ["listed:99eef9951f0c1a55d9da6775","네이처리퍼블릭 진생 로얄 실크 폼 클렌저","150ml","cleanser"],
  ["listed:fa66f7ac21bfa374328665d0","네이처리퍼블릭 스네일 솔루션 폼클렌징","150ml","cleanser"],
  ["listed:5f17547ed6de8ef51da0b2eb","네이처리퍼블릭 스네일 솔루션 앰플","40ml","serum"],
  ["listed:28340368abe7459195d9f89d","네이처리퍼블릭 진생 로얄 실크 24K 골드 앰플","100ml","serum"],
];

test.each(rows)("the Korean listing %s has a stable search-only identity", (id, name, volume, category) => {
  const entry = getRoutineLookupProduct(id);
  const query = name + " " + volume;
  expect(entry).toMatchObject({ id, volume, category, listingOnly: true, formulaVerified: false });
  expect(new URL(entry.listingUrl).hostname).toMatch(/^(?:neogenlab\.co\.kr|www\.naturerepublic\.com)$/u);
  expect(exactRoutineLookupProducts(query, category).map(match => match.id)).toEqual([id]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["lookup:neogen:619", "lookup:neogen:1100", "lookup:nomadia:11", "listed:c5fbfbab9ee2b2819a452f7d"])(
  "the existing lookup identity %s remains available", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
