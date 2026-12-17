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
  ["listed:b9f68f379d8550482981c4e9", "serum", "50ml", "187", 37, 4258167597, "소듐아세틸레이티드하이알루로네이트"],
  ["listed:a8e6c686d2dd89a3a7a5b633", "serum", "50ml", "205", 67, 1666017324, "병풀캘러스세포외소포"],
  ["listed:778da384722af05546b631d1", "serum", "30ml", "176", 55, 572751862, "레틴알(1,000ppm)"],
  ["listed:bef1898647708e41b510ec27", "serum", "30ml", "139", 46, 3061549331, "3-O-에틸아스코빅애씨드(15%)"],
  ["listed:7c5afe09a99282a8803449d7", "moisturizer", "50ml", "210", 75, 1311346369, "병풀캘러스세포외소포"],
  ["listed:5869666cf5b531cb86d2a0ed", "moisturizer", "50ml", "101", 50, 1442063120, "세라마이드엔피"],
])("publishes exact domestic 107 formula for %s without recommendation eligibility", (
  id,
  category,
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
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({
    name: item.name,
    category,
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
