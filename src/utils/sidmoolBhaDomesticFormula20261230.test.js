import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("uses the exact current Korean 110ml Sidmool BHA essence disclosure, not the discontinued formulation", () => {
  const id = "lookup:sidmool:77122";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name: "시드물 닥터트럽 바하 에센스", category: "serum", volume: "110ml", officialUrl: "https://www.sidmool.com/shop/shopdetail.html?branduid=77122" });
  expect(searchRoutineProducts(item.name, 30, false, ["serum"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  const checkedAt = Date.parse("2026-12-30T04:48:24Z");
  const formula = readOfficialFormula(null, item, checkedAt);
  expect(formula).toEqual(formulas[id]);
  expect(formula.ingredients).toHaveLength(16);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("d41f9086457058d4d90478cee52c5f0fe65be6f5170364376186bf3ac5c17728");
  expect(formula.ingredients[7]).toBe("살리실릭애씨드(0.5%)");
  expect(formula.sourceUrl).toBe(item.officialUrl);
  expect(formula.evidenceUrl).toBe(item.officialUrl);
  expect(readOfficialFormula(null, { ...item, volume: "100ml" }, checkedAt)).toBeNull();
  expect(readOfficialFormula(null, { ...item, sourceMarket: "US" }, checkedAt)).toBeNull();
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
  expect(getRankedProductCandidates("serum", 5).some(p => p.id === id)).toBe(false);
});
