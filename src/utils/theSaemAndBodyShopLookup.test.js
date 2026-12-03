import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:da7189650b8c81654d6a764b","더샘 하라케케 피디알엔 너리싱 앰플","serum","50ml","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%EB%84%88%EB%A6%AC%EC%8B%B1-%EC%95%B0%ED%94%8C/563/category/54/display/1/"],
  ["listed:0fbbbd25388d23d28eacb3d9","더샘 하라케케 피디알엔 모이스처 크림","moisturizer","50ml","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%ED%81%AC%EB%A6%BC/562/category/54/display/1/"],
  ["listed:69ec970360fc8d2585bf14cf","더샘 하라케케 피디알엔 밸런싱 에멀젼","moisturizer","150ml","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%EB%B0%B8%EB%9F%B0%EC%8B%B1-%EC%97%90%EB%A9%80%EC%A0%BC/561/category/54/display/1/"],
  ["listed:198c0cada0e02b6fcc267144","더샘 하라케케 피디알엔 폼 클렌저","cleanser","150g","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80/560/category/54/display/1/"],
  ["listed:7a30131d8d7518b52ab3014b","더샘 하라케케 피디알엔 부스팅 토너","toner","200ml","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%EB%B6%80%EC%8A%A4%ED%8C%85-%ED%86%A0%EB%84%88/559/category/54/display/1/"],
  ["listed:73689e3ad05f5e1bcf036942","더샘 하라케케 피디알엔 프레쉬 크림","moisturizer","50ml","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%ED%94%84%EB%A0%88%EC%89%AC-%ED%81%AC%EB%A6%BC/544/category/54/display/1/"],
  ["listed:16b9926665e087527b174ac7","더샘 하라케케 피디알엔 딥 모이스처 크림","moisturizer","50ml","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%EB%94%A5-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%ED%81%AC%EB%A6%BC/543/category/54/display/1/"],
  ["listed:ebf09805d8ba72b4cb270e4f","더샘 하라케케 피디알엔 플렉스 젤 세럼","serum","50g","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94-%ED%94%8C%EB%A0%89%EC%8A%A4-%EC%A0%A4-%EC%84%B8%EB%9F%BC/538/category/54/display/1/"],
  ["listed:25128a1a61e7212375409bd3","더샘 스킨 프렙 밸런싱 밀크 로션","moisturizer","155ml","https://thesaem01.cafe24.com/product/%EC%8A%A4%ED%82%A8-%ED%94%84%EB%A0%99-%EB%B0%B8%EB%9F%B0%EC%8B%B1-%EB%B0%80%ED%81%AC-%EB%A1%9C%EC%85%98/549/category/166/display/1/"],
  ["listed:5c9c3963fdf65ff96bafe083","더바디샵 비타민E 모이스춰라이징토너","toner","250ml","https://api.thebodyshop.co.kr/item/26962?acode=MAIN01104"],
  ["listed:6eacc9660ee1b2e344c77a77","더바디샵 비타민E 바이 페이즈 모이스춰 세럼","serum","30ml","https://api.thebodyshop.co.kr/item/27033?acode=MAIN01104"],
  ["listed:d615624b12cbc0a9ccc25740","더바디샵 비타민E 모이스춰라이징 데이크림","moisturizer","100ml","https://api.thebodyshop.co.kr/item/26967?acode=MAIN01102"],
  ["listed:1baddcf14f3cd754d0a70f64","더샘 씨앤소 에이씨 컨트롤 딥 클렌징 폼","cleanser","120ml","https://thesaem01.cafe24.com/product/%EC%94%A8%EC%95%A4%EC%86%8C-%EC%97%90%EC%9D%B4%EC%94%A8-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%EB%94%A5-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8F%BC/483/category/31/display/1/"],
  ["listed:482334c064e5508fa642e918","더샘 내추럴 컨디션 클렌징 오일 [딥클린]","cleanser","180ml","https://thesaem01.cafe24.com/product/%EB%82%B4%EC%B6%94%EB%9F%B4-%EC%BB%A8%EB%94%94%EC%85%98-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-%EB%94%A5%ED%81%B4%EB%A6%B0/447/category/31/display/1/"],
  ["listed:66b4f493b192beb1d3fca56b","더샘 하라케케 크림","moisturizer","50ml","https://thesaem01.cafe24.com/product/%ED%95%98%EB%9D%BC%EC%BC%80%EC%BC%80-%ED%81%AC%EB%A6%BC/207/category/29/display/1/"],
  ["listed:c206b3fa9f31d14243ac47bd","더샘 트루 머쉬룸 엘엑스 트리트먼트 토너","toner","120ml","https://thesaem01.cafe24.com/product/%ED%8A%B8%EB%A3%A8-%EB%A8%B8%EC%89%AC%EB%A3%B8-%EC%97%98%EC%97%91%EC%8A%A4-%ED%8A%B8%EB%A6%AC%ED%8A%B8%EB%A8%BC%ED%8A%B8-%ED%86%A0%EB%84%88/199/category/29/display/1/"],
  ["listed:a5fcbc2a7dfb3682ed8ad3d1","더샘 내추럴 데일리 스킨 베리어 토너","toner","500ml","https://thesaem01.cafe24.com/product/%EB%82%B4%EC%B6%94%EB%9F%B4-%EB%8D%B0%EC%9D%BC%EB%A6%AC-%EC%8A%A4%ED%82%A8-%EB%B2%A0%EB%A6%AC%EC%96%B4-%ED%86%A0%EB%84%88/362/category/29/display/1/"],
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

test.each(["lookup:dermora:26", "lookup:thesaem:0000000040", "listed:6da774006cc70265e727e407"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
