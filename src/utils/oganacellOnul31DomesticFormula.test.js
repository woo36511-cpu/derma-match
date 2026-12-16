import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

function ingredientHash(ingredients) {
  const serialized = JSON.stringify(ingredients);
  let hash = 2166136261;
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

test.each([
  ["listed:e98bc1e615b6d596dc8fca89", "cleanser", "cleanser", "120ml", "735", 54, 448608548],
  ["listed:8ce896215126c9495f2751ee", "cleanser", "cleanser", "200ml", "46", 43, 3775834424],
  ["listed:9de348ba55c90ee466d93f41", "serum", "serum", "30ml", "44", 66, 2441804662],
])("connects the exact Oganacell or Onul31 domestic formula to %s", (id, category, slot, volume, sourceProductId, count, hash) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(slot, 20).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ name: item.name, category, volume, sourceUrl: item.listingUrl });
  expect(formula.ingredients).toHaveLength(count);
  expect(ingredientHash(formula.ingredients)).toBe(hash);
});
