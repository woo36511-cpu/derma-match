import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:54fcde6b0a660eb2b69f9006","닥터오라클 21STAY 에이테라 클렌징폼","cleanser","100ml","https://www.droracle.co.kr/product/21stay%C2%AE%EC%97%90%EC%9D%B4%ED%85%8C%EB%9D%BC-%ED%81%B4%EB%A0%8C%EC%A7%95%ED%8F%BC100ml/419/category/147/display/1/)"],
  ["listed:75efa72d33f5b60ea3b971b3","닥터오라클 21STAY 에이테라 토너","toner","120ml","https://www.droracle.co.kr/product/21stay%C2%AE%EC%97%90%EC%9D%B4%ED%85%8C%EB%9D%BC-%ED%86%A0%EB%84%88120ml/361/category/147/display/1/)"],
  ["listed:956b24777abb0d6cca9e2366","닥터오라클 21STAY 히아루로닉 앰플","serum","30ml","https://www.droracle.co.kr/product/21stay%C2%AE%ED%9E%88%EC%95%84%EB%A3%A8%EB%A1%9C%EB%8B%89-%EC%95%B0%ED%94%8C-30ml/367/category/147/display/1/)"],
  ["listed:4d9ffbf10934940ac2ea6ee0","닥터오라클 21STAY 에이테라 크림","moisturizer","50ml","https://www.droracle.co.kr/product/21stay%C2%AE%EC%97%90%EC%9D%B4%ED%85%8C%EB%9D%BC-%ED%81%AC%EB%A6%BC50ml/363/category/147/display/1/)"],
  ["listed:b1ef96d1f1df683c97e85344","닥터오라클 EPL 이피엘 큐어 크림 XD","moisturizer","60ml","https://droracle.co.kr/product/epl-%EC%9D%B4%ED%94%BC%EC%97%98%C2%AE%ED%81%90%EC%96%B4-%ED%81%AC%EB%A6%BC-xd-60ml-%ED%81%90%EC%96%B4%EC%84%B8%EB%9F%BC-%EC%83%98%ED%94%8C-5%EB%A7%A4-%EC%A6%9D%EC%A0%95/220/category/85/display/1/)"],
  ["listed:5e57372c0102ce40bb8ff851","닥터오라클 EPL 이피엘 밸런싱 큐어 세럼 XD","serum","30ml","https://m.droracle.co.kr/product/epl-%EC%9D%B4%ED%94%BC%EC%97%98%C2%AE%EB%B0%B8%EB%9F%B0%EC%8B%B1-%ED%81%90%EC%96%B4-%EC%84%B8%EB%9F%BC-xd-30ml/1124/category/104/display/1/"],
  ["listed:087d0df6617f89b7120d5e60","닥터슈라클 AC 큐어 솔루션 핑크젤","cleanser","50ml","https://www.lghmall.co.kr/goods/goods_view.php?goodsNo=964"],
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

test.each(["lookup:droracle:1015", "lookup:droracle:752", "lookup:drceuracle:1629"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
