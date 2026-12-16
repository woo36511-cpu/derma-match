import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

function ingredientHash(ingredients) {
  const serialized = JSON.stringify(ingredients);
  let hash = 2166136261;
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

const verifiedProducts = [
  ["listed:8ce896215126c9495f2751ee", "cleanser", "200ml", "46", 43, 3775834424],
  ["listed:9de348ba55c90ee466d93f41", "serum", "30ml", "44", 66, 2441804662],
];

test.each(verifiedProducts)("publishes the exact domestic Onul31 formula for %s without recommendation eligibility", (id, category, volume, sourceProductId, ingredientCount, hash) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand: "오늘31", category, volume, sourceProductId, listingOnly: true });
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category, 10).map(candidate => candidate.id)).not.toContain(id);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ name: item.name, category, volume, sourceUrl: item.listingUrl });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(ingredientHash(formula.ingredients)).toBe(hash);
  expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
});
