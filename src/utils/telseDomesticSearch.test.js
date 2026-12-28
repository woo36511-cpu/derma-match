import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:b29efc9ac249f0bd166eadb6",
    "name": "티엘스 화이트 티트리 아크 플러스 팩 클렌저(튜브형)",
    "brand": "티엘스",
    "brandAlias": "TELSE",
    "category": "cleanser",
    "volume": "100ml",
    "sourceProductId": "163",
    "listingUrl": "https://telse.co.kr/product/%ED%99%94%EC%9D%B4%ED%8A%B8-%ED%8B%B0%ED%8A%B8%EB%A6%AC-%EC%95%84%ED%81%AC-%ED%94%8C%EB%9F%AC%EC%8A%A4-%ED%8C%A9-%ED%81%B4%EB%A0%8C%EC%A0%80%ED%8A%9C%EB%B8%8C%ED%98%95-100ml/163/category/24/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:730a6f58dd63298481434e50",
    "name": "티엘스 레드 오렌지 나이아신아마이드 잡티 패드",
    "brand": "티엘스",
    "brandAlias": "TELSE",
    "category": "toner",
    "volume": "70매",
    "sourceProductId": "122",
    "listingUrl": "https://telse.co.kr/product/%EB%A0%88%EB%93%9C-%EC%98%A4%EB%A0%8C%EC%A7%80-%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0%EC%95%84%EB%A7%88%EC%9D%B4%EB%93%9C-%EC%9E%A1%ED%8B%B0-%ED%8C%A8%EB%93%9C-70%EB%A7%A4/122/category/24/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:0937f0f95bcae80484b27940",
    "name": "티엘스 레드 오렌지 PDRN 부스트 세럼",
    "brand": "티엘스",
    "brandAlias": "TELSE",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "129",
    "listingUrl": "https://telse.co.kr/product/%EB%A0%88%EB%93%9C-%EC%98%A4%EB%A0%8C%EC%A7%80-pdrn-%EB%B6%80%EC%8A%A4%ED%8A%B8-%EC%84%B8%EB%9F%BC-30ml/129/category/24/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:eaef55b821e555563c886f38",
    "name": "티엘스 레드 오렌지 나이아신아마이드 세럼",
    "brand": "티엘스",
    "brandAlias": "TELSE",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "106",
    "listingUrl": "https://telse.co.kr/product/%EB%A0%88%EB%93%9C-%EC%98%A4%EB%A0%8C%EC%A7%80-%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0%EC%95%84%EB%A7%88%EC%9D%B4%EB%93%9C-%EC%84%B8%EB%9F%BC-30ml/106/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e5d39e9a4176c17b106c71ae",
    "name": "티엘스 블루 아가베 히알루론산 크림",
    "brand": "티엘스",
    "brandAlias": "TELSE",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "108",
    "listingUrl": "https://www.telse.co.kr/product/%EB%B8%94%EB%A3%A8-%EC%95%84%EA%B0%80%EB%B2%A0-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-%ED%81%AC%EB%A6%BC-50ml/108/category/24/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("exact domestic TELSE search-only identity: $sourceProductId", (listing) => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 100).some(x => x.id === listing.id)).toBe(false);
});

test("the original pack cleanser and distinct non-PDRN/ PDRN serum identities remain separate", () => {
  expect(getRoutineLookupProduct("listed:f3308e47725ae1960f29cc0d")).toMatchObject({ brand: "티엘스", category: "cleanser" });
  expect(getRoutineLookupProduct("listed:8cac5e9c1c0f2203648501fa")).toMatchObject({ brand: "티엘스", category: "toner" });
  expect(new Set(listings.map(x => x.id)).size).toBe(5);
});
