import approvals from "../data/catalogRecommendationApprovals.json";
import listings from "../data/routineLookupExpansion.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import { qualifyCatalogProducts } from "./catalogQualification";
import { getRankedProductCandidates } from "./routineRecommendation";

test("a formula-locked profile enters the normal candidate pool and drops on reformulation", () => {
  const [approval] = approvals;
  expect(getRankedProductCandidates("cream", 2).map(product => product.id)).toContain(approval.id);
  expect(getRankedProductCandidates("cream", 2, { isSensitive: true }).map(product => product.id)).not.toContain(approval.id);
  const formula = formulas[approval.lookupId];
  expect(qualifyCatalogProducts([approval], listings, {
    [approval.lookupId]: { ...formula, ingredients: formula.ingredients.slice(1) },
  })).toEqual([]);
});
