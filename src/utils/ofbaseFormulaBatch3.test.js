import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = [
  [
    "listed:63be833e17959ba29bbae9f6",
    "moisturizer",
    "65ml",
    "190",
    63,
    842113018
  ],
  [
    "listed:9c2c5f957f76a17b22fefb1e",
    "serum",
    "100ml",
    "191",
    44,
    2874778867
  ],
  [
    "listed:e1b95d51454ec369fd9ee363",
    "toner",
    "200ml",
    "192",
    41,
    115028342
  ],
  [
    "listed:43e8fde2b5994800e1aa20db",
    "moisturizer",
    "65ml",
    "193",
    55,
    409313463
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
