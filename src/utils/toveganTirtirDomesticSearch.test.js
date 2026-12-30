import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { makeCurrentRoutineEntry, getCurrentRoutineProduct } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:84b8840011296df2cc6aecd7",
    "name": "티르티르 아이스 쿨링 워터 드롭 세럼",
    "brand": "티르티르",
    "brandAlias": "TIRTIR",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "1843",
    "listingUrl": "https://tirtir.co.kr/product/%EC%95%84%EC%9D%B4%EC%8A%A4-%EC%BF%A8%EB%A7%81-%EC%9B%8C%ED%84%B0-%EB%93%9C%EB%A1%AD-%EC%84%B8%EB%9F%BC/1843",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:6c5e3d38e5d5b69fd2b74418",
    "name": "티르티르 PHA 15% 세럼",
    "brand": "티르티르",
    "brandAlias": "TIRTIR",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "2001",
    "listingUrl": "https://tirtir.co.kr/product/pha-15-%EC%84%B8%EB%9F%BC/2001/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:44c38081c1bd87d4e002760f",
    "name": "티르티르 글로시 코팅 미스트",
    "brand": "티르티르",
    "brandAlias": "TIRTIR",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "1999",
    "listingUrl": "https://www.tirtir.co.kr/product/%EA%B8%80%EB%A1%9C%EC%8B%9C-%EC%BD%94%ED%8C%85-%EB%AF%B8%EC%8A%A4%ED%8A%B8/1999/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:d2367ce7b7813fc026958004",
    "name": "투비건 컬러푸드 시리즈 레드 레미디 토너",
    "brand": "투비건",
    "brandAlias": "Tovegan",
    "category": "toner",
    "volume": "150ml",
    "sourceProductId": "313",
    "listingUrl": "https://yo-go.co.kr/product/%ED%88%AC%EB%B9%84%EA%B1%B4-%EB%A0%88%EB%93%9C-%EB%A0%88%EB%AF%B8%EB%94%94-%ED%86%A0%EB%84%88-150ml/313/category/1023/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:19475fc76f15e85fdecfe749",
    "name": "투비건 컬러푸드 시리즈 오렌지 오아시스 세럼",
    "brand": "투비건",
    "brandAlias": "Tovegan",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "314",
    "listingUrl": "https://yo-go.co.kr/product/%ED%88%AC%EB%B9%84%EA%B1%B4-%EC%98%A4%EB%A0%8C%EC%A7%80-%EC%98%A4%EC%95%84%EC%8B%9C%EC%8A%A4-%EC%84%B8%EB%9F%BC-50ml/314/category/1023/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("$name is searchable for its category and restores the saved listed ID", listing => {
  const product = getRoutineLookupProduct(listing.id);
  const otherCategory = listing.category === "toner" ? "serum" : "toner";

  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 30, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 50).map(candidate => candidate.id)).not.toContain(product.id);
});

test("existing TIRTIR and Tovegan search identities remain available", () => {
  expect(getRoutineLookupProduct("lookup:tirtir:1991")).toMatchObject({ category: "toner" });
  expect(getRoutineLookupProduct("listed:448f1a94444cf78cacf6a03c")).toMatchObject({ category: "serum" });
});
