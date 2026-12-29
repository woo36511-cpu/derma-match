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
  }
];

test.each(listings)("exact domestic Parnell search-only identity: $sourceProductId", (listing) => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(searchRoutineProducts(listing.name, 30, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 100).some(x => x.id === listing.id)).toBe(false);
});

test("the existing Parnell cleanser and serums retain their identifiers", () => {
  expect(getRoutineLookupProduct("listed:258e38a02f62985bcd5f86b4")).toMatchObject({ brand: "파넬", category: "cleanser" });
  expect(getRoutineLookupProduct("listed:4b1a6a657e698be2fa64c98a")).toMatchObject({ brand: "파넬", category: "serum" });
  expect(new Set(listings.map(product => product.id)).size).toBe(listings.length);
});
