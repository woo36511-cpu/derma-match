import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

function ingredientHash(ingredients) {
  const serialized = JSON.stringify(ingredients);
  let hash = 2166136261;
  for (let index = 0; index < serialized.length; index += 1) hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  return hash;
}

test.each([
  ["listed:4f26dfd3b33ba8b64c3a4f07", "150ml", "904", 38, 1415490272],
  ["listed:7665f0a43ad06779f3766393", "70ml", "543", 34, 1518745143],
])("publishes the exact domestic OBgE formula for %s without recommendation eligibility", (id, volume, sourceProductId, count, hash) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand: "오브제", category: "moisturizer", volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(item.name, "moisturizer")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["moisturizer"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cream", 20).map(candidate => candidate.id)).not.toContain(id);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ name: item.name, category: "moisturizer", volume, sourceUrl: item.listingUrl });
  expect(formula.ingredients).toHaveLength(count);
  expect(ingredientHash(formula.ingredients)).toBe(hash);
  expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
});
