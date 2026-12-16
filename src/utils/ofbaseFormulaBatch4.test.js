import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = [
  [
    "listed:cdfaf03b370b882f0d92413b",
    "serum",
    "100ml",
    "194",
    31,
    4192076089
  ],
  [
    "listed:a1afdd69a3fa99842f0b9b6c",
    "moisturizer",
    "50ml",
    "341",
    70,
    3800116277
  ],
  [
    "listed:996adc623f139631d3afa67c",
    "moisturizer",
    "30ml",
    "365",
    34,
    1478633567
  ]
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
