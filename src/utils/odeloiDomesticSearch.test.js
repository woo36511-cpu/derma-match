import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "name": "오드로이 스피큘 레티날 샷",
    "brand": "오드로이",
    "brandAlias": "ODELOI",
    "category": "moisturizer",
    "sourceProductId": "83",
    "listingUrl": "https://www.odeloi.com/product/%ED%95%9C%EC%A0%95%EC%88%98%EB%9F%89-11-%EC%9D%B4%EB%B2%A4%ED%8A%B8%EC%98%A4%EB%93%9C%EB%A1%9C%EC%9D%B4-%EC%8A%A4%ED%94%BC%ED%81%98-%EB%A0%88%ED%8B%B0%EB%82%A0-%EC%83%B7-%ED%8C%90%ED%85%8C%EB%86%80-%EB%B9%84%EC%82%AC%EB%B3%B4%EB%A1%A4-%ED%81%AC%EB%A1%9C%EB%A7%88%EB%86%80-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%A0%88%EC%8B%9C%ED%8B%B4-%ED%8E%9C%ED%8B%B8%EB%A0%8C-%EB%A9%94%ED%8B%B8-%ED%94%84%EB%A1%9C-%ED%8C%90%EB%8B%A4%EC%9D%B4%EC%98%AC-%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0-%EC%95%84%EB%A7%88/83/category/56/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:ea0488a72cd87da0edb18c12"
  },
  {
    "name": "오드로이 콜라겐 필샷",
    "brand": "오드로이",
    "brandAlias": "ODELOI",
    "category": "serum",
    "sourceProductId": "80",
    "listingUrl": "https://www.odeloi.com/product/%EC%98%A4%EB%93%9C%EB%A1%9C%EC%9D%B4-%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%95%84%EC%83%B7-%EB%B2%A0%ED%83%80%EC%9D%B8%EC%82%B4%EB%A6%AC%EC%8B%A4%EB%A0%88%EC%9D%B4%ED%8A%B8-pha-%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0%EC%95%84%EB%A7%88%EC%9D%B4%EB%93%9C-%EB%9D%BD%ED%8B%B1%EC%95%A0%EC%94%A8%EB%93%9C/80/category/56/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:1049f2404175f786b488b535"
  },
  {
    "name": "오드로이 모공수축 팩클렌저 약산성 니드솝",
    "brand": "오드로이",
    "brandAlias": "ODELOI",
    "category": "cleanser",
    "sourceProductId": "62",
    "listingUrl": "https://www.odeloi.com/product/%EC%98%A4%EB%93%9C%EB%A1%9C%EC%9D%B4-%EC%82%AC%EC%B2%A0%EC%91%A5-%ED%8C%A9%EC%86%9D-%ED%81%B4%EB%A1%9C%EB%A0%90%EB%9D%BC-%EC%8C%80-%EC%91%A5-%EB%B2%A0%ED%83%80%EC%9D%B8-%ED%94%8C%EB%9D%BC%ED%85%90-%EA%B8%80%EB%9D%BC%EC%9D%B4%EC%BD%9C-%EC%8A%A4%ED%94%BC%EB%A3%B0-%EB%AA%A8%EA%B3%B5-%EC%88%98%EC%B6%95-%ED%8C%A9%EB%B9%84%EB%88%84/62/category/56/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:91e777d03ea7b0d27fe63a8c"
  },
  {
    "name": "오드로이 모공수축 미스트 앰플 시카 83.7 콜라겐 로프디",
    "brand": "오드로이",
    "brandAlias": "ODELOI",
    "category": "serum",
    "sourceProductId": "61",
    "listingUrl": "https://www.odeloi.com/product/%EB%AA%A8%EA%B3%B5%EC%88%98%EC%B6%95-%EB%AF%B8%EC%8A%A4%ED%8A%B8-%EC%95%B0%ED%94%8C-%EC%8B%9C%EC%B9%B4-837-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%A1%9C%ED%94%84%EB%94%94/61/category/56/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:24ba4f62f287b5f40f12efc4"
  },
  {
    "name": "오드로이 모공수축토너 율미 53.7 라이스 로프디",
    "brand": "오드로이",
    "brandAlias": "ODELOI",
    "category": "toner",
    "sourceProductId": "60",
    "listingUrl": "https://www.odeloi.com/product/%EB%AA%A8%EA%B3%B5%EC%88%98%EC%B6%95%ED%86%A0%EB%84%88-%EC%9C%A8%EB%AF%B8-537-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%EB%A1%9C%ED%94%84%EB%94%94/60/category/56/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:34beb4e3419bc1a22ad02be6"
  },
  {
    "name": "오드로이 에난티아 모공수축 토너 패드",
    "brand": "오드로이",
    "brandAlias": "ODELOI",
    "category": "toner",
    "sourceProductId": "56",
    "listingUrl": "https://www.odeloi.com/product/%EC%98%A4%EB%93%9C%EB%A1%9C%EC%9D%B4-%EC%97%90%EB%82%9C%ED%8B%B0%EC%95%84-%EB%AA%A8%EA%B3%B5%EC%88%98%EC%B6%95-%ED%86%A0%EB%84%88-%ED%8C%A8%EB%93%9C-%EC%98%AC%EB%A0%88%EC%95%84%EB%86%80-%EB%B3%91%ED%92%80%EC%9E%8E%EC%88%98-%EC%95%84%EC%9D%B4%EC%86%8C%ED%8E%9C/56/category/56/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:f1bd0c1a02201ae74893c1be"
  },
  {
    "name": "오드로이 라즈베리 살리실산 폼클렌징",
    "brand": "오드로이",
    "brandAlias": "ODELOI",
    "category": "cleanser",
    "sourceProductId": "30",
    "listingUrl": "https://www.odeloi.com/product/%ED%95%9C%EC%A0%95%EC%88%98%EB%9F%89-11-%EC%9D%B4%EB%B2%A4%ED%8A%B8%EB%9D%BC%EC%A6%88%EB%B2%A0%EB%A6%AC-%EC%82%B4%EB%A6%AC%EC%8B%A4%EC%82%B0-%ED%8F%BC%ED%81%B4%EB%A0%8C%EC%A7%95/30/category/58/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:79a7830813668283c12bde51"
  }
];

test.each(rows)("looks up the exact Korean ODELOI listing $sourceProductId", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category === "serum" ? "moisturizer" : "serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 50).map(candidate => candidate.id)).not.toContain(product.id);
});

