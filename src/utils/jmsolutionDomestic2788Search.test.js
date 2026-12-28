import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:0070eb362025910945586204",
    "name": "제이엠솔루션 어성초 모이스처 클렌징 젤",
    "brand": "제이엠솔루션",
    "brandAlias": "JMsolution",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "2788",
    "listingUrl": "https://jmsolution.com/product/detail.html?product_no=2788&cate_no=241&display_group=1",
    "listingOnly": true,
    "formulaVerified": false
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
test("previous JMsolution lookup IDs remain available", () => {
  expect(getRoutineLookupProduct("lookup:jmsolution:2767")).toMatchObject({ category: "moisturizer" });
  expect(getRoutineLookupProduct("listed:e5129d8c9a1b349b6db55df3")).toMatchObject({ category: "cleanser" });
});
