import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:fd89e00aef7c7a3c892a919e", "라빠레뜨 뷰티 비타 옐로 프레쉬 클렌저", "cleanser", null, "https://www.lapalettebeauty.com/product/%EB%B9%84%ED%83%80-%EC%98%90%EB%A1%9C-%ED%94%84%EB%A0%88%EC%89%AC-%ED%81%B4%EB%A0%8C%EC%A0%80/147/category/51/display/1/"],
  ["listed:4464a6334f949676658f8242", "라빠레뜨 뷰티 카밍 그린 페이셜 클렌저", "cleanser", null, "https://www.lapalettebeauty.com/product/%EC%B9%B4%EB%B0%8D-%EA%B7%B8%EB%A6%B0-%ED%8E%98%EC%9D%B4%EC%85%9C-%ED%81%B4%EB%A0%8C%EC%A0%80/123/category/51/display/1/"],
  ["listed:b03ddaed03ed73046bea3ba1", "라빠레뜨 뷰티 카밍 그린 리프레쉬 크림", "moisturizer", null, "https://www.lapalettebeauty.com/product/%EC%B9%B4%EB%B0%8D-%EA%B7%B8%EB%A6%B0-%EB%A6%AC%ED%94%84%EB%A0%88%EC%89%AC-%ED%81%AC%EB%A6%BC/113/category/51/display/1/"],
  ["listed:304ad7549820e91e7b4734e8", "라씨엘르 곡물 파우더 워시", "cleanser", "60g", "https://lassieel.com/product/100%EB%A7%8C%EA%B0%9C-%EC%99%84%ED%8C%90%EF%B8%8F-%EA%B3%A1%EB%AC%BC-%ED%8C%8C%EC%9A%B0%EB%8D%94-%EC%9B%8C%EC%8B%9C-60g/61/category/1/display/8/?icid=MAIN.product_listmain_7"],
  ["listed:26091767c3d4fa14ca3b9ee0", "라씨엘르 곡물 파우더 워시", "cleanser", "100g", "https://lassieel.com/product/detail.html?product_no=47"],
  ["listed:ab69b3dd19a93c0a24073755", "라씨엘르 엔자임 신선초 파우더 워시", "cleanser", "60g", "https://lassieel.com/product/%EC%8B%A0%EC%84%A0%EC%B4%88-%ED%8C%8C%EC%9A%B0%EB%8D%94-%EC%9B%8C%EC%8B%9C/153/category/80/display/1/"],
  ["listed:d9062ae09d013b5f12739ee2", "라씨엘르 엔자임 신선초 파우더 워시", "cleanser", "100g", "https://lassieel.com/product/%EC%97%94%EC%9E%90%EC%9E%84-%EC%8B%A0%EC%84%A0%EC%B4%88-%ED%8C%8C%EC%9A%B0%EB%8D%94-%EC%9B%8C%EC%8B%9C-%EB%8C%80%EC%9A%A9%EB%9F%89/143/category/80/display/1/"],
  ["listed:c4d743ab06ee020d531030ce", "라씨엘르 신선초 진정에이징 에센스 미스트", "toner", "50ml", "https://lassieel.com/product/detail.html?product_no=136"],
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

test.each(["listed:fb339620ff7a13e43d4bded5", "listed:aab3c60c8434bcf3a5937bbb", "lookup:lacelltix:33", "lookup:lacelltix:34", "listed:8e523994d51c708f7b647b26", "listed:f577fa73c5b7c4bab5449a23", "listed:08954b43b59ca9809812dcf2"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
