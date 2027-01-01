import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "오휘 더 퍼스트 제너츄어 스킨 소프너 150ml",
    "brand": "오휘",
    "brandAlias": "OHUI",
    "category": "toner",
    "volume": "150ml",
    "sourceProductId": "462",
    "listingUrl": "https://ohui.com/product/%EB%8D%94-%ED%8D%BC%EC%8A%A4%ED%8A%B8-%EC%A0%9C%EB%84%88%EC%B8%84%EC%96%B4-%EC%8A%A4%ED%82%A8-%EC%86%8C%ED%94%84%EB%84%88-150ml/462/category/59/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:084251f3640daed365ebc5e4"
  },
  {
    "name": "오휘 더 퍼스트 제너츄어 에멀전 150ml",
    "brand": "오휘",
    "brandAlias": "OHUI",
    "category": "moisturizer",
    "volume": "150ml",
    "sourceProductId": "463",
    "listingUrl": "https://ohui.com/product/%EB%8D%94-%ED%8D%BC%EC%8A%A4%ED%8A%B8-%EC%A0%9C%EB%84%88%EC%B8%84%EC%96%B4-%EC%97%90%EB%A9%80%EC%A0%84-150ml/463/category/59/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:e85b30e1a0b67c57a2582f4f"
  },
  {
    "name": "오휘 더 퍼스트 제너츄어 크림 인텐시브 55ml",
    "brand": "오휘",
    "brandAlias": "OHUI",
    "category": "moisturizer",
    "volume": "55ml",
    "sourceProductId": "457",
    "listingUrl": "https://ohui.com/product/%EB%8D%94-%ED%8D%BC%EC%8A%A4%ED%8A%B8-%EC%A0%9C%EB%84%88%EC%B8%84%EC%96%B4-%ED%81%AC%EB%A6%BC-%EC%9D%B8%ED%85%90%EC%8B%9C%EB%B8%8C-55ml/457/category/59/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:928e07e9b82991f2015d4b73"
  },
  {
    "name": "오휘 에이지 리커버리 스킨 소프너 150ml",
    "brand": "오휘",
    "brandAlias": "OHUI",
    "category": "toner",
    "volume": "150ml",
    "sourceProductId": "388",
    "listingUrl": "https://ohui.com/product/%EC%97%90%EC%9D%B4%EC%A7%80-%EB%A6%AC%EC%BB%A4%EB%B2%84%EB%A6%AC-%EC%8A%A4%ED%82%A8-%EC%86%8C%ED%94%84%EB%84%88-150ml/388/category/64/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:b56202eac3783bebc8594b29"
  },
  {
    "name": "오휘 에이지 리커버리 에센스 50ml",
    "brand": "오휘",
    "brandAlias": "OHUI",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "386",
    "listingUrl": "https://ohui.com/product/%EC%97%90%EC%9D%B4%EC%A7%80-%EB%A6%AC%EC%BB%A4%EB%B2%84%EB%A6%AC-%EC%97%90%EC%84%BC%EC%8A%A4-50ml/386/category/64/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:2ab094d8300c7e6286e56b1c"
  },
  {
    "name": "오휘 미라클 모이스처 핑크베리어 에멀전 130ml",
    "brand": "오휘",
    "brandAlias": "OHUI",
    "category": "moisturizer",
    "volume": "130ml",
    "sourceProductId": "280",
    "listingUrl": "https://ohui.com/product/%EB%AF%B8%EB%9D%BC%ED%81%B4-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%ED%95%91%ED%81%AC%EB%B2%A0%EB%A6%AC%EC%96%B4-%EC%97%90%EB%A9%80%EC%A0%84-130ml/280/category/62/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:ed4cdd526bfacfdf64342793"
  },
  {
    "name": "오휘 미라클 모이스처 핑크베리어 에센스 50ml",
    "brand": "오휘",
    "brandAlias": "OHUI",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "179",
    "listingUrl": "https://ohui.com/product/%EB%AF%B8%EB%9D%BC%ED%81%B4-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%ED%95%91%ED%81%AC%EB%B2%A0%EB%A6%AC%EC%96%B4-%EC%97%90%EC%84%BC%EC%8A%A4-50ml/179/category/62/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:4940aef38fe3980b9f87a2ad"
  },
  {
    "name": "오휘 에이지 리커버리 크림 50ml",
    "brand": "오휘",
    "brandAlias": "OHUI",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "384",
    "listingUrl": "https://ohui.com/product/%EC%97%90%EC%9D%B4%EC%A7%80-%EB%A6%AC%EC%BB%A4%EB%B2%84%EB%A6%AC-%ED%81%AC%EB%A6%BC-50ml/384/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:616f7ae7cd9c390e5505ea0c"
  }
];

test.each(listings)("$name is searchable, correctly categorized and not recommendation-approved", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, ["cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 50).map(candidate => candidate.id)).not.toContain(product.id);
});
test("existing OHUI cleanser, toner and listed serum identities remain intact", () => {
  expect(getRoutineLookupProduct("listed:b70ba378315696f06a266c32")).toMatchObject({category:"cleanser", volume:"180ml"});
  expect(getRoutineLookupProduct("listed:4dfe006dadcd3fc595a6fd91")).toMatchObject({category:"toner", volume:"150ml"});
  expect(getRoutineLookupProduct("listed:824ed2a05270c55cfc7be6a1")).toMatchObject({category:"serum"});
});
