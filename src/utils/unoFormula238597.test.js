import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const id = "listed:2bc1382c8baba5f629f72ca8";

test("publishes the exact domestic UNO scrub wash formula without recommendation eligibility", () => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "우노",
    category: "cleanser",
    volume: "130g",
    sourceProductId: "A000000238597",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(item.name, "cleanser")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cleanser", 10).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({
    name: item.name,
    category: "cleanser",
    volume: "130g",
    hydrationSignal: false,
  });
  expect(formula.sourceUrl).toBe(item.listingUrl);
  expect(formula.ingredients.slice(17, 20)).toEqual(["토코페릴아세테이트", "비즈왁스", "비에이치티"]);
  expect(formula.ingredients).toHaveLength(24);

  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(3479047064);
  expect(readOfficialFormula(null, { ...item, volume: "30g" })).toBeNull();
});
