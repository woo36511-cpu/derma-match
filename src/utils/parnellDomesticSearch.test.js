import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:e57286ecdce16f5387446057",
    "name": "파넬 시카마누 약산성 젤 클렌저",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "cleanser",
    "volume": "100ml",
    "sourceProductId": "115928627",
    "listingUrl": "https://parnell.kr/products/115928627",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7b046cc3c37aa490872b5e64",
    "name": "파넬 나이아신아마이드 20.35 라이스 브라이트닝 세럼",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "124157778",
    "listingUrl": "https://parnell.kr/products/124157778",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:60d4d58633fd1b1dd2a6131e",
    "name": "파넬 판테놀 3.89 어성초 카밍 캡슐 크림",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "124157802",
    "listingUrl": "https://parnell.kr/products/124157802",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:246760a97ab37487667bd360",
    "name": "파넬 시카마누 세럼 미스트",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "serum",
    "volume": "100g",
    "sourceProductId": "133793019",
    "listingUrl": "https://parnell.kr/products/133793019",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:0e2cde01c00204d38ae37632",
    "name": "파넬 스쿠알란 15.13 미네랄 워터 모이스처 크림",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "124157796",
    "listingUrl": "https://parnell.kr/products/124157796",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e73b9f51c2fae95ff1a23cd5",
    "name": "파넬 바쿠치올 레티놀 참마 2.12 퍼밍 세럼",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "124157768",
    "listingUrl": "https://parnell.kr/products/124157768",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:f2357f1a0abeac4c75d211c2",
    "name": "파넬 바쿠치올 레티놀 참마 퍼밍 크림",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "124157770",
    "listingUrl": "https://parnell.kr/products/124157770",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:5834d0b2306b99040ddb3e83",
    "name": "파넬 나이아신아마이드 라이스 브라이트닝 패드",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "toner",
    "volume": "160g",
    "sourceProductId": "124157791",
    "listingUrl": "https://parnell.kr/products/124157791",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:5544ee7182184c6f4ccef615",
    "name": "파넬 판테놀 5.78 어성초 카밍 세럼",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "4846394",
    "listingUrl": "https://www.musinsa.com/products/4846394",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e855ce2631768d93348fb8b3",
    "name": "파넬 토마토닝 비타 멜팅 세럼",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "serum",
    "volume": "95ml",
    "sourceProductId": "137414424",
    "listingUrl": "https://parnell.kr/products/137414424",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3d1c52478e124bc79bfdaf29",
    "name": "파넬 토마토닝 TXA 부스터 크림",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "moisturizer",
    "volume": "35ml",
    "sourceProductId": "137414452",
    "listingUrl": "https://parnell.kr/products/137414452",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:041c1fa9bbcfa48f0e1245f0",
    "name": "파넬 시카마누 카밍 패드",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "toner",
    "volume": "70매",
    "sourceProductId": "137691526",
    "listingUrl": "https://parnell.kr/products/137691526",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b7d43288e02b9ea0ad92680b",
    "name": "파넬 판테놀 어성초 카밍 패드",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "toner",
    "volume": "170g",
    "sourceProductId": "124157807",
    "listingUrl": "https://parnell.kr/products/124157807",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:2df4966a3984a2a4b556b794",
    "name": "파넬 판테놀 3.28 어성초 카밍 토너",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "124157805",
    "listingUrl": "https://parnell.kr/products/124157805",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:c4cb1283c129c6a877c1dbdf",
    "name": "파넬 아하 오미자 도자기 패드",
    "brand": "파넬",
    "brandAlias": "Parnell",
    "category": "toner",
    "volume": "60매",
    "sourceProductId": "124157755",
    "listingUrl": "https://parnell.kr/products/124157755",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(listings)("exact domestic Parnell search-only identity: $sourceProductId", (listing) => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const reviewedAt = ({"listed:2df4966a3984a2a4b556b794": "2027-01-01T00:48:02Z", "listed:60d4d58633fd1b1dd2a6131e": "2027-01-01T00:48:02Z", "listed:7b046cc3c37aa490872b5e64": "2027-01-01T00:48:02Z", "listed:0e2cde01c00204d38ae37632": "2027-01-01T00:48:02Z", "listed:e73b9f51c2fae95ff1a23cd5": "2027-01-01T01:50:42Z", "listed:f2357f1a0abeac4c75d211c2": "2027-01-01T01:50:42Z", "listed:5834d0b2306b99040ddb3e83": "2027-01-01T01:50:42Z", "listed:246760a97ab37487667bd360": "2027-01-01T01:50:42Z"})[listing.id];
  const actualFormula = reviewedAt ? readOfficialFormula(null, product, Date.parse(reviewedAt)) : readOfficialFormula(null, product);
  expect(actualFormula).toEqual(reviewedAt ? publishedFormulas[listing.id] : null);
  expect(getRankedProductCandidates(listing.category, 100).some(x => x.id === listing.id)).toBe(false);
});

test("the existing Parnell cleanser and serums retain their identifiers", () => {
  expect(getRoutineLookupProduct("listed:258e38a02f62985bcd5f86b4")).toMatchObject({ brand: "파넬", category: "cleanser" });
  expect(getRoutineLookupProduct("listed:4b1a6a657e698be2fa64c98a")).toMatchObject({ brand: "파넬", category: "serum" });
  expect(new Set(listings.map(product => product.id)).size).toBe(listings.length);
});
