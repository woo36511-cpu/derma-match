import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:f277261bf7d9361be2b8762d", "디마프 판테놀 10% 앰플", "serum", "60ml", "https://demaf.kr/product/detail.html?product_no=10238"],
  ["listed:89050d2565c21d63a1563b6e", "디마프 그린 시카 포어 앰플", "serum", "60ml", "https://demaf.kr/product/detail.html?product_no=10190"],
  ["listed:046a416f97e5d735303024b1", "디마프 EGF 펩타이드 앰플", "serum", "60ml", "https://demaf.kr/product/detail.html?product_no=10071"],
  ["listed:4a18ad450ade6f9713d843cc", "디마프 크림스컴트루 장벽 크림 라이트", "moisturizer", "50ml", "https://demaf.kr/product/detail.html?product_no=10255"],
  ["listed:46698bd6a59e54c81a31f0a5", "디어도어 더 히든 율무 라이스 클레이 팩 클렌저", "cleanser", "100ml", "https://deardoer.kr/product/detail.html?product_no=164"],
  ["listed:5da0b965cefb32bb7140d248", "디어도어 대즐링 비타민 피디알엔 스킨부스터 퀵 버블세럼", "serum", "110ml", "https://deardoer.kr/product/detail.html?product_no=115"],
  ["listed:d7ab947b687007f1ec23f2b8", "디어도어 대즐링 비타트리 비타민C 세럼 패드", "toner", "70매", "https://deardoer.kr/product/detail.html?product_no=116"],
  ["listed:b66ca1f05ee059ff1f0bfd44", "디어도어 브레이크 PDRN 레티놀 세럼 패드", "toner", "70매", "https://deardoer.kr/product/detail.html?product_no=117"],
  ["listed:575701220b90a14c992aa79b", "클레어스 프레쉴리 쥬스드 비타민 드롭", "serum", "35ml", "https://klairs.co.kr/product/detail.html?product_no=23"],
  ["listed:e37ab4399cd8ecfb9c0e1040", "클레어스 펀더멘탈 워터리 오일 드롭", "serum", "50ml", "https://klairs.co.kr/product/detail.html?product_no=39"],
])("the domestic listing %s remains a stable search and routine entry", (id, name, category, volume, listingUrl) => {
  const entry = getRoutineLookupProduct(id);
  const query = volume ? name + " " + volume : name;
  expect(entry).toMatchObject({ id, category, listingUrl, listingOnly: true, formulaVerified: false });
  expect(entry.volume).toBe(volume ?? undefined);
  expect(exactRoutineLookupProducts(query, category)).toEqual([entry]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["listed:adfeffdd9fa2491e4a957d71", "listed:363a4cda85508faa47b25177", "listed:080e39ba607fa59b0cf4ba60", "lookup:klairs:16", "listed:1c344f6b953607129e921095"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
