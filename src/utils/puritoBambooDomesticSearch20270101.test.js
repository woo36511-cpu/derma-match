import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";

const products = [
  {
    "id": "listed:7b6590907a6816ca324830b9",
    "name": "퓨리토 서울 마이티 밤부 판테놀 클렌저",
    "brand": "퓨리토 서울",
    "brandAlias": "PURITO SEOUL",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "5100002008719",
    "listingUrl": "https://chicor.com/goods/5100002008719",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:aa4fee48c1d2dcf5e8843b23",
    "name": "퓨리토 서울 마이티 밤부 판테놀 세럼",
    "brand": "퓨리토 서울",
    "brandAlias": "PURITO SEOUL",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "5100002008720",
    "listingUrl": "https://m.chicor.com/goods/5100002008720",
    "listingOnly": true,
    "formulaVerified": false
  }
];
test.each(products)("registers exact domestic full-size Purito offer $id without approval", (row) => {
  expect(row.id).toBe("listed:" + createHash("sha256").update(row.listingUrl).digest("hex").slice(0, 24));
  const product = getRoutineLookupProduct(row.id);
  expect(product).toMatchObject(row);
  expect(exactRoutineLookupProducts(product.name + " " + row.volume, row.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [row.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1, 5, 10]) expect(getRankedProductCandidates(row.category, level).some(candidate => candidate.id === row.id)).toBe(false);
  expect(JSON.stringify(basicApprovals)).not.toContain(row.id);
  expect(JSON.stringify(generalApprovals)).not.toContain(row.id);
});
