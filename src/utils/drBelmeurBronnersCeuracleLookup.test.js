import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:7eb40fbdcebecbc7fa63acb8","닥터벨머 데일리리페어 폼 클렌저","cleanser","150ml","https://www.thefaceshop.com/mall/product/product-view.jsp?dpid=AF017447"],
  ["listed:df91082f57f860fdf581aa0e","닥터벨머 데일리리페어 토너","toner","200ml","https://www.thefaceshop.com/mall/product/product-view.jsp?dpid=AF017401"],
  ["listed:684d4f123da4a7bf93085a45","닥터벨머 데일리리페어 모이스처라이저","moisturizer","120ml","https://www.thefaceshop.com/mall/product/product-view.jsp?dpid=AF017402"],
  ["listed:ee1f352b0e9c8d089a2f5607","닥터벨머 클래리파잉 모이스처라이저","moisturizer","120ml","https://www.thefaceshop.com/mall/product/product-view.jsp?dpid=AF016722"],
  ["listed:6e7460b45ab2266704a5b287","닥터벨머 어드밴스드 시카 에멀전","moisturizer","150ml","https://www.thefaceshop.com/mall/product/product-view.jsp?dpid=AF014600"],
  ["listed:793393c024d128e82b6f75ab","닥터벨머 클래리파잉 스팟 진정 앰플","serum","22ml","https://www.thefaceshop.com/mall/product/product-view.jsp?dpid=AF016766"],
  ["listed:23b37690a3bfd23fb1045395","닥터브로너스 라벤더 발란싱 스킨 소프트너","toner","240ml","https://drbronnerskorea.com/product/%EB%9D%BC%EB%B2%A4%EB%8D%94-%EB%B0%9C%EB%9E%80%EC%8B%B1%EC%8A%A4%ED%82%A8-%EC%86%8C%ED%94%84%ED%8A%B8%EB%84%88-240ml/323/category/143/display/1/"],
  ["listed:5a955bba26849e5d21c4d93b","닥터슈라클 제주 말차 클레이 마스크 클렌저","cleanser","120ml","https://www.lghmall.co.kr/goods/goods_view.php?goodsNo=1617"],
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

test.each(["listed:2789fdd05856f33516e332f8", "listed:08ace7b6461712623ea89e8d", "listed:20d812fa71b02a5d423df6ee", "listed:02d3397bbcd0ccb1ab793a56", "lookup:drceuracle:1629"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
