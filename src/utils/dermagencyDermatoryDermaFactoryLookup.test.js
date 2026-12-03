import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:2a0d239e4f2a55c98bd177ca","더마젼시 제로카 13 클렌징폼","cleanser","120ml","https://www.dermagency.co.kr/product/detail.html?product_no=14"],
  ["listed:ae3cb2f25799d9f3f5cd5402","더마젼시 제로카 68 클렌징밀크","cleanser","200ml","https://www.dermagency.co.kr/product/detail.html?product_no=15"],
  ["listed:401296a7aa6e1727d4cf34f1","더마젼시 비타민씨 콜라겐 글로우 트리플 캡슐 앰플","serum","40ml","https://www.dermagency.co.kr/product/detail.html?product_no=60"],
  ["listed:32710f0940ec7b0ddde9de62","더마토리 살리시닉 포어 클렌징 클레이 폼","cleanser","150ml","https://clubclio.co.kr/shop/goodsView/0000006464"],
  ["listed:fe5d226a4b054320f574c588","더마토리 세라 NMN 리페어 크림","moisturizer","70ml","https://clubclio.co.kr/shop/goodsView/0000006918"],
  ["listed:b89f76ef5547d970c2c57e20","더마토리 나이아샷 아이피엠피 트러블 블랙 세럼","serum","30ml","https://clubclio.co.kr/shop/goodsView/0000007459"],
  ["listed:6424eeaba64adb5a2e5f876e","더마팩토리 티트리 59% 젤 클렌저","cleanser","150ml","https://www.ssg.com/item/itemView.ssg?itemId=1000578445836"],
  ["listed:2b5c3c5db7bc517a12887545","더마팩토리 호호바 5% 클렌징 오일","cleanser","150ml","https://www.ssg.com/item/itemView.ssg?itemId=1000676271247"],
  ["listed:4388ce68ef9ece49240a6041","더마팩토리 나이아신아마이드 10% 클렌징 폼","cleanser","100g","https://www.coupang.com/vp/products/8622338917?itemId=25382231092&vendorItemId=92376221163"],
  ["listed:23dc4a088eb43ed9061a7382","더마팩토리 판테놀 2% pH 밸런싱 클렌징 폼","cleanser","120g","https://www.ssg.com/item/itemView.ssg?itemId=1000578445823"],
  ["listed:2d76dde06d20f3933b3db805","더마팩토리 나이아신아마이드 11% 워터에센스","toner","150ml","https://www.ssg.com/item/itemView.ssg?itemId=1000578440703"],
  ["listed:659c17cbcf4eabfdb34a5283","더마팩토리 글루타치온 6% 앰플","serum","30ml","https://www.gsshop.com/prd/prd.gs?prdid=1115748754"],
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

test.each(["listed:4c4c2241976bdb9b4d31aa35", "listed:5e687b7d634564205f4ac651", "listed:be96657fce7908d3b682626b", "lookup:dermatory:0000006820"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
