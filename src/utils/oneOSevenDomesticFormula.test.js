import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

function ingredientHash(ingredients) {
  let hash = 2166136261;
  const serialized = JSON.stringify(ingredients);
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

test.each([
  ["listed:b9f68f379d8550482981c4e9", "50ml", "187", 37, 4258167597, "소듐아세틸레이티드하이알루로네이트"],
  ["listed:a8e6c686d2dd89a3a7a5b633", "50ml", "205", 67, 1666017324, "병풀캘러스세포외소포"],
  ["listed:778da384722af05546b631d1", "30ml", "176", 55, 572751862, "레틴알(1,000ppm)"],
])("publishes exact domestic 107 formula for %s without recommendation eligibility", (
  id,
  volume,
  sourceProductId,
  ingredientCount,
  expectedHash,
  markerIngredient
) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "원오세븐",
    category: "serum",
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(item.name, "serum")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["serum"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("serum", 20).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({
    name: item.name,
    category: "serum",
    volume,
    hydrationSignal: true,
    sourceUrl: item.listingUrl,
  });
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(formula.ingredients).toContain(markerIngredient);
  expect(ingredientHash(formula.ingredients)).toBe(expectedHash);
});

test("does not share a verified 107 formula with an unverified volume option", () => {
  const item = getRoutineLookupProduct("listed:b9f68f379d8550482981c4e9");
  expect(readOfficialFormula(null, { ...item, volume: "30ml" })).toBeNull();
});
