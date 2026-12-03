import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:ecff69d95feb6a6d2d665a4a","더스킨하우스 그린티 콜라겐 크림","moisturizer","50ml","https://www.theskinhouse.co.kr/product/%ED%94%BC%EB%B6%80%EC%A7%84%EC%A0%95-%EC%A3%BC%EB%A6%84%EA%B0%9C%EC%84%A0%EA%B7%B8%EB%A6%B0%ED%8B%B0-%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%81%AC%EB%A6%BC-50ml/585/category/63/display/1/"],
  ["listed:7036fce673b1f6e07a3369d5","더스킨하우스 히알루로닉 6000 앰플","serum","30ml","https://www.theskinhouse.co.kr/product/%EC%88%98%EB%B6%84-%EB%BF%9C%EB%BF%9C-%EC%95%B0%ED%94%8C%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%9C%EB%8B%89-6000-%EC%95%B0%ED%94%8C-30ml/595/category/24/display/1/"],
  ["listed:d9ef563ef41e568b7c1d0432","더파이 베타시토 보습장벽 크림","moisturizer","50ml","https://thephi.co.kr/product/%EB%94%94%EB%A0%89%ED%84%B0%ED%8C%8C%EC%9D%B4-made-%EB%8D%94%ED%8C%8C%EC%9D%B4-%EB%B2%A0%ED%83%80%EC%8B%9C%ED%86%A0-%EB%B3%B4%EC%8A%B5%EC%9E%A5%EB%B2%BD-%ED%81%AC%EB%A6%BC-50ml/79/category/77/display/1/"],
  ["listed:e336364fd9d3e27af6dc9070","더파이 레티노치올 타이트닝 세럼","serum","30ml","https://thephi.co.kr/product/%EB%94%94%EB%A0%89%ED%84%B0%ED%8C%8C%EC%9D%B4-made-%EB%8D%94%ED%8C%8C%EC%9D%B4-%EB%A0%88%ED%8B%B0%EB%85%B8%EC%B9%98%EC%98%AC-%ED%83%80%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EC%84%B8%EB%9F%BC-30ml/75/category/77/display/1/"],
  ["listed:3b31f482e7ebe013ae6ab0ed","더페이스샵 오트 판테놀 보습 장벽 토너","toner","250ml","https://www.thefaceshop.com/mall/product/product-view.jsp?dpid=AF017840"],
  ["listed:1d606cf1a697c7a6385b3570","더페이스샵 오트 판테놀 보습 장벽 로션","moisturizer","150ml","https://www.thefaceshop.com/m/mall/product/product-view.jsp?dpid=AF017841"],
  ["listed:bedef48d349d7d6099e5fabd","더페이스샵 올티밋 판테놀 1% 세럼","serum","30ml","https://www.thefaceshop.com/mall/product/product-view.jsp?dpid=AF016704"],
  ["listed:6c01a03a8331f17368a374a5","더페이스샵 미감수 브라이트 클렌징 로션","cleanser","200ml","https://www.thefaceshop.com/m/mall/product/product-view.jsp?dpid=AF018105"],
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

test.each(["lookup:theskinhouse:624", "lookup:faceshop:AF018075", "listed:d7ab4e9cb59c676321c4aa84", "listed:684d4f123da4a7bf93085a45"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
