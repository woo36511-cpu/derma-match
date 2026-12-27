import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "name": "연작 알파낙스 더블세럼 50ml",
    "category": "serum",
    "sourceProductId": "100001381",
    "listingUrl": "https://www.yunjac.com/ko/product/view/100001381",
    "brand": "연작",
    "brandAlias": "YUNJAC",
    "volume": "50ml",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:198d4331858ae768bb5f898f"
  },
  {
    "name": "연작 알파낙스 크림 50ml",
    "category": "moisturizer",
    "sourceProductId": "100001382",
    "listingUrl": "https://www.yunjac.com/ko/product/view/100001382",
    "brand": "연작",
    "brandAlias": "YUNJAC",
    "volume": "50ml",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:9bf9c7a53e30f7abe9765b87"
  },
  {
    "id": "listed:f3f9b89a623f2a59958a5f63",
    "name": "연작 알파낙스 에센스 토너 120ml",
    "brand": "연작",
    "brandAlias": "YUNJAC",
    "category": "toner",
    "volume": "120ml",
    "sourceProductId": "100001389",
    "listingUrl": "https://www.yunjac.com/ko/product/view/100001389",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(rows)("looks up the exact Korean YUNJAC ALPHANAX listing $sourceProductId", listing => {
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
