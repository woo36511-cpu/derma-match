import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:3ed46284fde250b4b28f3bb4", "땡큐파머 바쿠비타 트리트먼트 토너", "toner", "200ml", "https://tyfmall.co.kr/product/%EB%B0%94%EC%BF%A0%EB%B9%84%ED%83%80-%ED%8A%B8%EB%A6%AC%ED%8A%B8%EB%A8%BC%ED%8A%B8-%ED%86%A0%EB%84%88-200ml/99/category/72/display/1/"],
  ["listed:cda8d0811397a01b235a3f9f", "땡큐파머 피토 릴리풀 시카 토너 패드", "toner", "100매", "https://tyfmall.co.kr/product/%ED%94%BC%ED%86%A0-%EB%A6%B4%EB%A6%AC%ED%92%80-%EC%8B%9C%EC%B9%B4-%ED%86%A0%EB%84%88-%ED%8C%A8%EB%93%9C-210ml-100%EB%A7%A4%EC%9E%85/72/category/72/display/1/"],
  ["listed:abb362751e4e2b69a0f10ddc", "땡큐파머 루 아이크림 페이스 앤 넥", "moisturizer", "30ml", "https://tyfmall.co.kr/product/%EB%A3%A8-%EC%95%84%EC%9D%B4%ED%81%AC%EB%A6%BC-%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%95%A4-%EB%84%A5-30ml/69/category/72/display/1/"],
  ["listed:283447aa0ef3ca132be2a2fc", "라끄베르 딥 앤 모이스트 클렌징 티슈", "cleanser", "80매", "https://www.lgcaremall.com/product/detail/A50002063"],
  ["listed:09a246d3261a95f56d58d126", "라끄베르 옴므 리차지 올인원 에센스", "serum", "150ml", "https://www.lgcaremall.com/product/detail/A50019055"],
  ["listed:38efc3c8f0d65b9795bd890f", "라끄베르 옴므 리차지 올인원 로션", "moisturizer", "150ml", "https://www.lgcaremall.com/product/detail/A50059034"],
  ["listed:356c22e4deb1bdc042b283f8", "라끄베르 옴므 리차지 에멀전", "moisturizer", "180ml", "https://www.lgcaremall.com/product/detail/A50045744"],
  ["listed:3ced355fe4cf333083d0c2ff", "라끄베르 옴므 리차지 시카 에멀전", "moisturizer", "180ml", "https://www.lgcaremall.com/product/detail/A50035853"],
  ["listed:e3fd715272c78a250e31c856", "라끄베르 콜라겐플러스 바이탈 스킨", "toner", "220ml", "https://www.lgcaremall.com/product/detail/A50019036"],
  ["listed:823e3763b8f56c89894fc0b2", "라끄베르 콜라겐플러스 바이탈 에멀젼", "moisturizer", "220ml", "https://www.lgcaremall.com/product/detail/A50000509"],
  ["listed:a9fd67fc46f64b070ebf0a3f", "라끄베르 콜라겐플러스 바이탈 크림", "moisturizer", "60ml", "https://www.lgcaremall.com/product/detail/A50003160"],
  ["listed:8d1935e851665c617e4152bb", "라끄베르 알로에 베라 크림", "moisturizer", "65ml", "https://www.lgcaremall.com/product/detail/A50072569"],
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

test.each(["lookup:tyf:100", "lookup:tyf:85", "lookup:lagom:10", "listed:42f99cb291fdb101ee63f414", "listed:e85838051dda2fc5c24bb22e"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
