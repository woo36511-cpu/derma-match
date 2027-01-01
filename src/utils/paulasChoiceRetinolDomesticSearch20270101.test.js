import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";

const listingUrl = "https://www.kurly.com/goods/5063580";
const id = "listed:" + createHash("sha256").update(listingUrl).digest("hex").slice(0, 24);

test("registers the domestic 30ml Paula's Choice full-size retinol serum without approving it", () => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id, name:"폴라초이스 리지스트 인텐시브 링클 리페어 레티놀 세럼", brand:"폴라초이스", category:"serum", volume:"30ml", sourceProductId:"5063580", listingUrl, listingOnly:true, formulaVerified:false});
  expect(exactRoutineLookupProducts(product.name + " 30ml", "serum")).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, ["serum"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1,5,10]) expect(getRankedProductCandidates("serum", level).some(candidate=>candidate.id===id)).toBe(false);
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});
