import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listing = {
  "id": "listed:6a730ba537ba459ea5bfd559",
  "name": "티스 딥 오프 클렌징 오일 N",
  "brand": "티스",
  "brandAlias": "TISS",
  "category": "cleanser",
  "volume": "280ml",
  "sourceProductId": "1128228843",
  "listingUrl": "https://m.gsshop.com/prd/prd.gs?prdid=1128228843",
  "listingOnly": true,
  "formulaVerified": false
};

test("TISS domestic 280ml standalone oil is searchable without borrowing the 320ml or blue-oil IDs", () => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(searchRoutineProducts("티스 딥 오프 클렌징 오일 N", 30, false, ["cleanser"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRoutineLookupProduct("listed:c3f0a9b0b16d47e9a0218229")).toMatchObject({ listingUrl: expect.stringContaining("A000000184371") });
  expect(getRoutineLookupProduct("listed:fb0b1ded2e9e2c4ad3e71663")).toMatchObject({ brand: "티스", category: "cleanser" });
  expect(readOfficialFormula(null, product, Date.parse("2026-12-30T21:56:07Z")).ingredients).toHaveLength(10);
  expect(getRankedProductCandidates("cleanser", 50).map(candidate => candidate.id)).not.toContain(product.id);
});
