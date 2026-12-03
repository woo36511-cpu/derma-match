import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:9beca2c22dc563ba60e25d2b", "라네즈 워터뱅크 블루 히알루로닉 에멀젼 지·복합용", "moisturizer", "120ml", "https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=111970001220&onlineProdSn=50915"],
  ["listed:5e783839b0a3e4b2bc6b15e1", "라네즈 워터뱅크 블루 히알루로닉 에멀젼 중·건성용", "moisturizer", "120ml", "https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=111970001219&onlineProdSn=50914"],
  ["listed:a02a92e22cfcb3865a390475", "라니쥬 쌀 푸딩 팩 클렌저", "cleanser", null, "https://laniju.store/product/detail.html?product_no=51"],
  ["listed:13b74d3107a5730b4526268f", "라니쥬 기미토닝 앰플", "serum", null, "https://laniju.store/product/detail.html?product_no=36"],
  ["listed:bc433741cf89af8a66085f10", "라니쥬 리텐셜 앰플", "serum", null, "https://laniju.store/product/%EB%9D%BC%EB%8B%88%EC%A5%AC-%EB%A6%AC%ED%85%90%EC%85%9C-%EC%95%B0%ED%94%8C/52/"],
  ["listed:82e40c84b2f4d708af00e06e", "라니쥬 컨투어 리프팅 크림", "moisturizer", null, "https://www.laniju.store/product/%ED%83%84%EB%A0%A5-%ED%8A%B9%ED%97%88-%EB%9D%BC%EB%8B%88%EC%A5%AC-%EC%BB%A8%ED%88%AC%EC%96%B4-%EB%A6%AC%ED%94%84%ED%8C%85-%ED%81%AC%EB%A6%BC/50/category/42/display/1/"],
  ["listed:526e11824bd3a545720cb80e", "라돌프 퓨어파지 토너 RX", "toner", "150ml", "https://ladolf.co.kr/product/%EB%9D%BC%EB%8F%8C%ED%94%84-%ED%93%A8%EC%96%B4%ED%8C%8C%EC%A7%80%ED%86%A0%EB%84%88rx/18/category/24/display/1/"],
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

test.each(["lookup:laneige:101", "listed:128d1264557c99881246be37", "listed:482b20dd8f476f5e8ae91168", "listed:6494f58f1a9c4e1731ac20c2", "listed:b33a1f2636f22493f9f7a794"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
