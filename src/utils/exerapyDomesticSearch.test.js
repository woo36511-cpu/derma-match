import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "엑쎄라피 TXA NIACIN 6+3% 이레이저 크림",
    "brand": "엑쎄라피",
    "brandAlias": "EXERAPY",
    "category": "moisturizer",
    "sourceProductId": "81",
    "listingUrl": "https://exerapy.co.kr/product/txa-niacin-63-%EC%9D%B4%EB%A0%88%EC%9D%B4%EC%A0%80-%ED%81%AC%EB%A6%BC/81/category/1/display/2/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:d7be129bde290898ec0a5da4"
  },
  {
    "name": "엑쎄라피 바쿠치올 3% 퍼밍 크림",
    "brand": "엑쎄라피",
    "brandAlias": "EXERAPY",
    "category": "moisturizer",
    "sourceProductId": "35",
    "listingUrl": "https://exerapy.co.kr/product/%EB%B0%94%EC%BF%A0%EC%B9%98%EC%98%AC-3-%ED%8D%BC%EB%B0%8D-%ED%81%AC%EB%A6%BC/35/category/60/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:3b6de0afe5a6125ac66943cd"
  },
  {
    "name": "엑쎄라피 판테놀 20% 리커버리 밤",
    "brand": "엑쎄라피",
    "brandAlias": "EXERAPY",
    "category": "moisturizer",
    "sourceProductId": "17",
    "listingUrl": "https://exerapy.co.kr/product/%ED%8C%90%ED%85%8C%EB%86%80-20-%EB%A6%AC%EC%BB%A4%EB%B2%84%EB%A6%AC-%EB%B0%A4/17/category/60/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:55890400995c716a586b4e79"
  },
  {
    "name": "엑쎄라피 PDRN 5.5% 액티브 크림",
    "brand": "엑쎄라피",
    "brandAlias": "EXERAPY",
    "category": "moisturizer",
    "sourceProductId": "66",
    "listingUrl": "https://exerapy.co.kr/product/pdrn-55-%EC%95%A1%ED%8B%B0%EB%B8%8C-%ED%81%AC%EB%A6%BC/66/category/60/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:9a90ab8ff46b54d20518092b"
  },
  {
    "name": "엑쎄라피 24K 금톡스 모공 세럼",
    "brand": "엑쎄라피",
    "brandAlias": "EXERAPY",
    "category": "serum",
    "sourceProductId": "15",
    "listingUrl": "https://exerapy.co.kr/product/%EC%97%91%EC%8E%84%EB%9D%BC%ED%94%BC-24k-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EC%8D%A8%ED%81%98%EB%9F%AC-%EC%84%B8%EB%9F%BC/15/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:349ad6bb57a06ebbe460d2e4"
  }
];

test.each(listings)("$name is searchable, correctly categorized and not recommendation-approved", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category === "cleanser" ? "toner" : "cleanser"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 50).map(candidate => candidate.id)).not.toContain(product.id);
});
test("the recovery balm is leave-on moisturizer, never a cleanser", () => {
  const product = getRoutineLookupProduct("listed:55890400995c716a586b4e79");
  expect(product.category).toBe("moisturizer");
  expect(searchRoutineProducts(product.name, 30, false, ["cleanser"]).matches).not.toContain(product);
});
