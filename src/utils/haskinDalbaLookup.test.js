import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:c594a20a9732388695843de7","닥터하스킨 미라클아토 에이씨 폼클렌저","cleanser","120ml","https://drhaskin.co.kr/product/%EB%AF%B8%EB%9D%BC%ED%81%B4%EC%95%84%ED%86%A0-%EC%97%90%EC%9D%B4%EC%94%A8-%ED%8F%BC%ED%81%B4%EB%A0%8C%EC%A0%80/39/"],
  ["listed:fe774f4c41e8d78600b89988","닥터하스킨 아로마 에센셜 폼클렌저","cleanser","150ml","https://drhaskin.co.kr/product/%EC%95%84%EB%A1%9C%EB%A7%88-%EC%97%90%EC%84%BC%EC%85%9C-%ED%8F%BC%ED%81%B4%EB%A0%8C%EC%A0%80/76/"],
  ["listed:8e28d4553e7f884091718bf0","닥터하스킨 미라클아토 에이씨 토너","toner","150ml","https://drhaskin.co.kr/product/%EB%AF%B8%EB%9D%BC%ED%81%B4%EC%95%84%ED%86%A0-%EC%97%90%EC%9D%B4%EC%94%A8-%ED%86%A0%EB%84%88/37/"],
  ["listed:f14bcacd7bcc0ec6c60d5910","닥터하스킨 미라클아토 에이씨 포어세럼","serum","50ml","https://drhaskin.co.kr/product/%EB%AF%B8%EB%9D%BC%ED%81%B4%EC%95%84%ED%86%A0-%EC%97%90%EC%9D%B4%EC%94%A8-%ED%8F%AC%EC%96%B4%EC%84%B8%EB%9F%BC-50ml/38/"],
  ["listed:c8791804a6b662c2e24a8efa","닥터하스킨 미라클아토 에이씨 카밍 스팟 세럼","serum","20ml","https://drhaskin.co.kr/product/%EB%AF%B8%EB%9D%BC%ED%81%B4%EC%95%84%ED%86%A0-%EC%97%90%EC%9D%B4%EC%94%A8-%EC%B9%B4%EB%B0%8D-%EC%8A%A4%ED%8C%9F-%EC%84%B8%EB%9F%BC/123/"],
  ["listed:3adac0de5075f859dcaf928b","닥터하스킨 다카포 리멤버 트리플 밸런스 에센셜 세럼","serum","120ml","https://drhaskin.co.kr/product/%EB%8B%A4%EC%B9%B4%ED%8F%AC-%EB%A6%AC%EB%A9%A4%EB%B2%84-%ED%8A%B8%EB%A6%AC%ED%94%8C-%EB%B0%B8%EB%9F%B0%EC%8A%A4-%EC%97%90%EC%84%BC%EC%85%9C-%EC%84%B8%EB%9F%BC/30/"],
  ["listed:18c557fcbcc47c095026ebe4","닥터하스킨 다카포 화이트닝 앰플","serum","50ml","https://drhaskin.co.kr/product/%EB%8B%A4%EC%B9%B4%ED%8F%AC-%ED%99%94%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EC%95%B0%ED%94%8C/77/"],
  ["listed:b25c558dee7f090a2bdccee5","닥터하스킨 다카포 타임리스 리프팅 부스트 에센스","serum","130ml","https://drhaskin.co.kr/product/%EB%8B%A4%EC%B9%B4%ED%8F%AC-%ED%83%80%EC%9E%84%EB%A6%AC%EC%8A%A4-%EB%A6%AC%ED%94%84%ED%8C%85-%EB%B6%80%EC%8A%A4%ED%8A%B8-%EC%97%90%EC%84%BC%EC%8A%A4/187/"],
  ["listed:c20f0ff639b94e9a04c56c4a","닥터하스킨 다카포 타임리스 리프팅 앰플","serum","60ml","https://drhaskin.co.kr/product/%EB%8B%A4%EC%B9%B4%ED%8F%AC-%ED%83%80%EC%9E%84%EB%A6%AC%EC%8A%A4-%EB%A6%AC%ED%94%84%ED%8C%85-%EC%95%B0%ED%94%8C/188/"],
  ["listed:cd6b59e65b09154edb63e5ca","닥터하스킨 다카포 타임리스 리프팅 크림","moisturizer","50ml","https://drhaskin.co.kr/product/%EB%8B%A4%EC%B9%B4%ED%8F%AC-%ED%83%80%EC%9E%84%EB%A6%AC%EC%8A%A4-%EB%A6%AC%ED%94%84%ED%8C%85-%ED%81%AC%EB%A6%BC/189/"],
  ["listed:08eff188031b832f31027d59","닥터하스킨 다카포 리멤버 더블 이펙트 크림","moisturizer","50ml","https://drhaskin.co.kr/product/%EB%8B%A4%EC%B9%B4%ED%8F%AC-%EB%A6%AC%EB%A9%A4%EB%B2%84-%EB%8D%94%EB%B8%94-%EC%9D%B4%ED%8E%99%ED%8A%B8-%ED%81%AC%EB%A6%BC/31/"],
  ["listed:3705a9c37e104a8f641d3614","닥터하스킨 루비어스 프리미엄 골드 리프팅 크림","moisturizer","50ml","https://drhaskin.co.kr/product/%EB%A3%A8%EB%B9%84%EC%96%B4%EC%8A%A4-%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84-%EA%B3%A8%EB%93%9C-%EB%A6%AC%ED%94%84%ED%8C%85-%ED%81%AC%EB%A6%BC/32/"],
  ["listed:2dd96acdf4367b42673f8662","달바 시그니처 화이트 트러플 90퍼센트 안티에이징 탄력 에센스 토너","toner","120ml","https://www.dalba.co.kr/goods/goods_view.php?goodsNo=1000000830"],
  ["listed:e92b829777525bc41a50a97f","달바 시그니처 펩타이드 엑소좀 40퍼센트 안티에이징 모공 탄력 앰플","serum","50ml","https://www.dalba.co.kr/goods/goods_view.php?goodsNo=1000000889"],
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

test.each(["listed:71065686dc06bc6c40edecc9", "listed:5f6ad2c22dc70ccd05e7acbd", "lookup:drhauschka:34"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
