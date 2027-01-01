import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import sources from "../data/listedFormulaSources.json";
import { expectExactBasicCareTransition } from "./domesticFormulaApprovalTransitionTestHelper";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = [
  {
    "id": "listed:a79a87d840fa03eba99a6073",
    "category": "serum",
    "volume": "30ml",
    "count": 25,
    "formulaHash": "72417d7c5da56247b3ed1c252bcca3fe7fa85d0e3bc66f88e346bce76bc5e12b",
    "ingredientHash": "b7bd57acd9e74b2efdae269adac7bd2eead3ed2e83fa70d1d929954f8559695c",
    "checkedAt": "2026-12-31T22:42:49Z"
  },
  {
    "id": "listed:1f5f4c1dfe1b43d1a9f4df5e",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 35,
    "formulaHash": "ed3d85e5029e4b1c958a7ced9404ebb1358ef81aef4d90622017ad0dda867332",
    "ingredientHash": "c7abd6bd0bf8b385fc14b402af6c21fac66832effb6bc4feaf6e683bda7b1134",
    "checkedAt": "2026-12-31T22:42:49Z"
  },
  {
    "id": "listed:7ba65e5973275463bb77dc0a",
    "category": "cleanser",
    "volume": "198ml",
    "count": 17,
    "formulaHash": "630c708225dbef372dd048ddf808c0146b208e81bea57c81bde46045c1e395f4",
    "ingredientHash": "fe4a495ecfd180085de1a6b72b27d1b19edfd7f3d15dbc610755c6778f2e8697",
    "checkedAt": "2026-12-31T22:42:49Z"
  }
];
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

test.each(reviewed)("preserves the exact domestic ordered formula and lookup identity for $id", async ({id, category, volume, count, formulaHash, ingredientHash, checkedAt}) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  const source = sources[id];
  const now = Date.parse(checkedAt);
  expect(product).toMatchObject({ id, category, volume, listingOnly: true, formulaVerified: false, officialUrl: source.officialUrl, sourceProductId: source.sourceProductId });
  expect(exactRoutineLookupProducts(formula.name, category)).toContain(product);
  expect(searchRoutineProducts(formula.name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(formula.checkedAt).toBe(checkedAt);
  expect(formula.ingredients).toHaveLength(count);
  expect(hash(formula.ingredients)).toBe(ingredientHash);
  expect(hash([formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients])).toBe(formulaHash);
  expect(readOfficialFormula(null, product, now)).toEqual(formula);
  expect(readOfficialFormula(null, product, now - 300_001)).toBeNull();
  expect(readOfficialFormula(null, {...product, volume: "999ml"}, now)).toBeNull();
  expect(readOfficialFormula(null, {...product, sourceMarket: "US"}, now)).toBeNull();
  const slot = category === "moisturizer" ? "cream" : category;
  for (const level of [1, 5, 10]) expect(getRankedProductCandidates(slot, level).some(p => p.id === id)).toBe(false);
  await expectExactBasicCareTransition(id, slot, formula);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});

