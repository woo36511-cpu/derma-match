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
  ["listed:3c8b28e9b88792fa4485d5e4", "cleanser", "cleanser", "150ml", "350", 12, 2957663160],
  ["listed:37b24037b7739d130d2b25f9", "toner", "toner", "50ml", "351", 12, 790940858],
  ["listed:7ad3b7289b7cdce153f0ae43", "serum", "serum", "20ml", "352", 11, 2806265600],
  ["listed:1ce242e4ee81a2622f042768", "moisturizer", "cream", "50ml", "353", 15, 522040862],
])("connects the exact Core by Urang domestic formula to %s", (id, category, slot, volume, sourceProductId, count, hash) => {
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
