import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = [
  ["listed:316f83acec575d8b20627c37", "serum", "100ml", "11", 39, 4183494603],
  ["listed:37e1000f89fb8e16f2db12e5", "moisturizer", "65ml", "12", 47, 4216860099],
  ["listed:0ba6c22284a968c2e019835b", "cleanser", "120ml", "13", 51, 3205974381],
  ["listed:8be9553eae671211f1d98a43", "toner", "200ml", "189", 60, 2308378994],
];

test.each(reviewed)("publishes reviewed domestic OFBASE formula %s without recommendation eligibility", (id, category, volume, sourceProductId, ingredientCount, expectedHash) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "오브베이스",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 10).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ name: item.name, category, volume });
  expect(new URL(formula.sourceUrl).pathname).toContain(`/${sourceProductId}/`);
  expect(formula.ingredients).toHaveLength(ingredientCount);

  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(expectedHash);
  expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
});
