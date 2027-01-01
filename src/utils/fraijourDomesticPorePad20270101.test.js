import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";

const row = {
  "id": "listed:58ab962a2abdd90289c3b69f",
  "name": "프레쥬 오리지날 허브 자연약쑥 포어 패드",
  "brand": "프레쥬",
  "brandAlias": "FRAIJOUR",
  "category": "toner",
  "volume": "170ml",
  "sourceProductId": "227",
  "listingUrl": "https://www.evasmall.co.kr/shop_view/?idx=227",
  "listingOnly": true,
  "formulaVerified": false
};
test("registers exact domestic Fraijour 60-pad / 170ml toner without formula or recommendation approval", () => {
  expect(row.id).toBe("listed:" + createHash("sha256").update(row.listingUrl).digest("hex").slice(0,24));
  const product = getRoutineLookupProduct(row.id);
  expect(product).toMatchObject(row);
  expect(exactRoutineLookupProducts(product.name + " " + row.volume, row.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [row.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1,5,10]) expect(getRankedProductCandidates(row.category,level).some(candidate => candidate.id === row.id)).toBe(false);
  expect(JSON.stringify(basicApprovals)).not.toContain(row.id);
  expect(JSON.stringify(generalApprovals)).not.toContain(row.id);
});
