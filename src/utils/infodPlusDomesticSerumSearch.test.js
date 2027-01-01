import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "인포디플러스 비타맵스 53 토닝 세럼 30ml",
    "brand": "인포디플러스",
    "brandAlias": "INFOD+",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "48",
    "listingUrl": "https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=48",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:ea2e5b21de0a025d472d44a3"
  },
  {
    "name": "인포디플러스 비타맵스 91 토닝 버블 세럼 95ml",
    "brand": "인포디플러스",
    "brandAlias": "INFOD+",
    "category": "serum",
    "volume": "95ml",
    "sourceProductId": "119",
    "listingUrl": "https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=119",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:455b86c503878ad0e829b575"
  },
  {
    "name": "인포디플러스 씨맵스 86 재생 버블 세럼 95ml",
    "brand": "인포디플러스",
    "brandAlias": "INFOD+",
    "category": "serum",
    "volume": "95ml",
    "sourceProductId": "120",
    "listingUrl": "https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=120",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:32472753edac0e7e4a1f5c12"
  },
  {
    "name": "인포디플러스 히알맵스 77 수분 세럼 30ml",
    "brand": "인포디플러스",
    "brandAlias": "INFOD+",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "133",
    "listingUrl": "https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=133",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:ff83c19b09ed63040d8eb8f2"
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
test("already listed INFOD+ products retain their stable lookup IDs", () => {
  expect(getRoutineLookupProduct("listed:fe34e922b97fe18e61652e20")).toMatchObject({category: "serum", volume: "95ml", sourceProductId: "118"});
  expect(getRoutineLookupProduct("listed:f77fdbe5f2196236c9e44332")).toMatchObject({category: "moisturizer", volume: "50ml", sourceProductId: "14"});
});
