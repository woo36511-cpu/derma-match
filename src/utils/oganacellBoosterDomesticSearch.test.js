import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "id": "listed:e69fba71585e5f2a0044af51",
    "name": "오가나셀 더마알엑스 브이모드 300 부스터샷",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "sourceProductId": "755",
    "listingUrl": "https://www.oganacell.com/product/%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-300-%EB%B6%80%EC%8A%A4%ED%84%B0%EC%83%B7/755/category/110/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:c951e15f62ed7d486dfc4c74",
    "name": "오가나셀 더마알엑스 브이모드 600 부스터샷",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "sourceProductId": "753",
    "listingUrl": "https://www.oganacell.com/product/%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-600%EB%B6%80%EC%8A%A4%ED%84%B0%EC%83%B7/753/category/110/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:0cc597992a5c66f14df4425c",
    "name": "오가나셀 더마알엑스 브이모드 1100 부스터샷",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "sourceProductId": "751",
    "listingUrl": "https://www.oganacell.com/product/%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-1100-%EB%B6%80%EC%8A%A4%ED%84%B0%EC%83%B7/751/category/110/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(rows)("looks up the exact Korean OGANACELL booster listing $sourceProductId", listing => {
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

