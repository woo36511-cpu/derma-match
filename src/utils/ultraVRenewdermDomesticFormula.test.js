import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const id = "listed:ad2c21b50aca72b095d2b402";

function ingredientHash(ingredients) {
  let hash = 2166136261;
  const serialized = JSON.stringify(ingredients);
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

test("publishes exact domestic Ultra V Renewderm Plus formula without recommendation eligibility", () => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "울트라브이",
    category: "moisturizer",
    volume: "50ml",
    sourceProductId: "1000000043",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(item.name, "moisturizer")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["moisturizer"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cream", 20).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({
    name: item.name,
    category: "moisturizer",
    volume: "50ml",
    hydrationSignal: true,
    sourceUrl: item.listingUrl,
  });
  expect(formula.ingredients).toHaveLength(44);
  expect(formula.ingredients).toEqual(expect.arrayContaining([
    "알부틴",
    "카바카바잎/뿌리/줄기추출물",
    "에스에이치-올리고펩타이드-1(0.01ppm)",
  ]));
  expect(ingredientHash(formula.ingredients)).toBe(1726422764);
  expect(readOfficialFormula(null, { ...item, volume: "20ml" })).toBeNull();
});
