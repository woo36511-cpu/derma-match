import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:933c3fc36043d51613f740ec","다슈 보이 파란 수분초 스킨","toner","150ml","https://hairwax.co.kr/product/detail.html?product_no=6283"],
  ["listed:3f1c60a75a8977294f58b8d9","다슈 보이 파란 수분초 로션","moisturizer","150ml","https://hairwax.co.kr/product/detail.html?product_no=6284"],
  ["listed:a907a797f6eea019e8a89d23","다슈 보이 파란 수분초 수분크림","moisturizer","150ml","https://hairwax.co.kr/product/detail.html?product_no=6285"],
  ["listed:93476d0c2cd29b3e98d65b85","다슈 맨즈 아쿠아 딥 워터풀 올인원 로션","moisturizer","153ml","https://hairwax.co.kr/product/detail.html?product_no=4388"],
  ["listed:b18ee38570d6296a2358663d","다슈 맨즈 아쿠아 리얼 모이스트 올인원 크림","moisturizer","153ml","https://hairwax.co.kr/product/detail.html?product_no=4457"],
  ["listed:0741bba36a7b0c9e025b0e69","닥터디퍼런트 CEQ 항산화 기미 세럼","serum","15ml","https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000159468"],
])("the domestic listing %s remains a stable search and routine entry", (id, name, category, volume, listingUrl) => {
  const entry = getRoutineLookupProduct(id);
  const query = name + " " + volume;
  expect(entry).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(query, category)).toEqual([entry]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["lookup:drdifferent:18", "listed:cbf0ee0ca1be5196f649b688", "lookup:drmelaxin:2547"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
