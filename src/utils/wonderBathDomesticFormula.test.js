import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  {
    id: "listed:26bbc76190c4d1528ae121e2",
    category: "moisturizer",
    volume: "70ml",
    sourceProductId: "513",
    ingredientCount: 52,
    ingredientHash: 1145874142,
    checkpoint: ["소듐디엔에이", "소듐하이알루로네이트크로스폴리머", "에틸헥산다이올"],
  },
  {
    id: "listed:b97a2ec28e1a415d28584628",
    category: "toner",
    volume: "130ml",
    sourceProductId: "492",
    ingredientCount: 57,
    ingredientHash: 3046594703,
    checkpoint: ["티아민에이치씨엘", "피리독신", "레티닐팔미테이트"],
  },
];

function ingredientHash(ingredients) {
  let hash = 2166136261;
  const serialized = JSON.stringify(ingredients);
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

test.each(cases)(
  "publishes exact domestic Wonder Bath formula for $id without recommendation eligibility",
  ({ id, category, volume, sourceProductId, ingredientCount, ingredientHash: expectedHash, checkpoint }) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({
      id,
      brand: "원더바스",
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
    expect(formula.ingredients).toEqual(expect.arrayContaining(checkpoint));
    expect(ingredientHash(formula.ingredients)).toBe(expectedHash);
    expect(readOfficialFormula(null, { ...item, volume: "30ml" })).toBeNull();
  },
);
