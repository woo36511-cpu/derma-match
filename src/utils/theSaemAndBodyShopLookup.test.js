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
