import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:61a0682d8706cb9d67fbe1bc",
    "name": "히디프 로얄 판테놀 수딩 크림",
    "brand": "히디프",
    "brandAlias": "HIDIFF",
    "category": "moisturizer",
    "volume": "80ml",
    "sourceProductId": "162",
    "listingUrl": "https://hidiff.co.kr/product/detail.html?cate_no=24&display_group=1&product_no=162",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:874d14ff5834ef081ee423de",
    "name": "히야 감초 퍼스트 에센스",
    "brand": "히야 (HYAAH)",
    "brandAlias": "HYAAH",
    "category": "serum",
    "volume": "200ml",
    "sourceProductId": "64",
    "listingUrl": "https://www.hyaah.co.kr/product/%EA%B0%90%EC%B4%88-%ED%8D%BC%EC%8A%A4%ED%8A%B8-%EC%97%90%EC%84%BC%EC%8A%A4-200ml/64/category/1/display/2/?icid=MAIN.product_listmain_1",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:45c9daa11c3b08cf2573ca0d",
    "name": "히야 골든 호호바 10 프로텍션 크림",
    "brand": "히야 (HYAAH)",
    "brandAlias": "HYAAH",
    "category": "moisturizer",
    "volume": "50g",
    "sourceProductId": "35",
    "listingUrl": "https://www.hyaah.co.kr/product/%EA%B3%A8%EB%93%A0-%ED%98%B8%ED%98%B8%EB%B0%94-10-%ED%94%84%EB%A1%9C%ED%85%8D%EC%85%98-%ED%81%AC%EB%A6%BC-50g/35/category/1/display/2/?icid=MAIN.product_listmain_1",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:73b088f006ed548365172f87",
    "name": "히야 올데이 에센셜 워터",
    "brand": "히야 (HYAAH)",
    "brandAlias": "HYAAH",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "19",
    "listingUrl": "https://www.hyaah.co.kr/product/%EC%98%AC%EB%8D%B0%EC%9D%B4-%EC%97%90%EC%84%BC%EC%85%9C-%EC%9B%8C%ED%84%B0-100ml/19/category/1/display/2/?icid=MAIN.product_listmain_1",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:27eb91c9ca94bc9e0856306f",
    "name": "히야 올인원 엑토인 로션",
    "brand": "히야 (HYAAH)",
    "brandAlias": "HYAAH",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "65",
    "listingUrl": "https://www.hyaah.co.kr/product/%EC%98%AC%EC%9D%B8%EC%9B%90-%EC%97%91%ED%86%A0%EC%9D%B8-%EB%A1%9C%EC%85%98-100ml/65/category/1/display/2/?icid=MAIN.product_listmain_1",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:81eaaeae69d2ff851a29fcc3",
    "name": "히야 세범 밸런싱 크림",
    "brand": "히야 (HYAAH)",
    "brandAlias": "HYAAH",
    "category": "moisturizer",
    "volume": "50g",
    "sourceProductId": "46",
    "listingUrl": "https://www.hyaah.co.kr/product/%EC%84%B8%EB%B2%94-%EB%B0%B8%EB%9F%B0%EC%8B%B1-%ED%81%AC%EB%A6%BC/46/category/43/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:660d639f06e743c84d30d7d8",
    "name": "히이즈 리프트업 올인원",
    "brand": "히이즈",
    "brandAlias": "HE IS",
    "category": "moisturizer",
    "volume": "120ml",
    "sourceProductId": "412",
    "listingUrl": "https://he-is.co.kr/product/detail.html?item_code=P00000PW000B&product_no=412",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:03d04f6b17e3574e2387bcdf",
    "name": "히이즈 아쿠아젠 올인원",
    "brand": "히이즈",
    "brandAlias": "HE IS",
    "category": "moisturizer",
    "volume": "110ml",
    "sourceProductId": "335",
    "listingUrl": "https://he-is.co.kr/product/detail.html?product_no=335",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:829e48d68a729ae4d460deb5",
    "name": "히이즈 엑소토닝 비타 올인원",
    "brand": "히이즈",
    "brandAlias": "HE IS",
    "category": "serum",
    "volume": "110ml",
    "sourceProductId": "441",
    "listingUrl": "https://he-is.co.kr/product/%EC%97%91%EC%86%8C%ED%86%A0%EB%8B%9D-%EB%B9%84%ED%83%80-%EC%98%AC%EC%9D%B8%EC%9B%90/441/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e7d0c93dc7f8f6eec89d5034",
    "name": "히이즈 베리어 로션",
    "brand": "히이즈",
    "brandAlias": "HE IS",
    "category": "moisturizer",
    "volume": "150ml",
    "sourceProductId": "594",
    "listingUrl": "https://he-is.co.kr/product/%EB%B2%A0%EB%A6%AC%EC%96%B4-%EB%A1%9C%EC%85%98/594/category/125/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("searches, filters, and restores $name", listing => {
  const item = getRoutineLookupProduct(listing.id);
  const category = listing.category;
  const query = `${listing.name} ${listing.volume}`;
  const otherCategory = category === "toner" ? "cleanser" : "toner";
  expect(item).toMatchObject(listing);
  expect(item.id).toBe(`listed:${createHash("sha256").update(item.listingUrl).digest("hex").slice(0, 24)}`);
  expect(exactRoutineLookupProducts(query, category)).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [otherCategory]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(candidate => candidate.id === item.id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(item.id);
});

test("keeps existing search IDs available", () => {
  expect(getRoutineLookupProduct("lookup:hidiff:11").category).toBe("toner");
  expect(getRoutineLookupProduct("listed:820fe36ccbdf810cec49c34a").category).toBe("cleanser");
  expect(getRoutineLookupProduct("listed:3cf3d241ceb7f6ec12b60c5b").category).toBe("cleanser");
});
