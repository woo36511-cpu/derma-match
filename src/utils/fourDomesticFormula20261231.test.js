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
    "id": "listed:6a730ba537ba459ea5bfd559",
    "category": "cleanser",
    "volume": "280ml",
    "count": 10,
    "formulaHash": "ed4acc7f424abd9fc1bbd563e6a158fa554583254d828fcb366db6396da4efa3",
    "ingredientHash": "4ee0cfc602e9a8a7e83f5faf375090c4f97475601792860c9e4fcf263e724736",
    "checkedAt": "2026-12-30T21:56:07Z"
  },
  {
    "id": "listed:3ece0d2bd67c03c9c2e2818a",
    "category": "toner",
    "volume": "200ml",
    "count": 38,
    "formulaHash": "74f586e301f09d1a56473fe5dbe1f1b2b405fc9e24502284dc3ca56ead3c6a42",
    "ingredientHash": "f9b04cfa8569fb17cf9db3b6f505a72d7e8dbbce4811dc4dcbdf76d00362db24",
    "checkedAt": "2026-12-30T21:56:07Z"
  },
  {
    "id": "listed:f628d1866fdc62d7ce9d758f",
    "category": "serum",
    "volume": "50ml",
    "count": 47,
    "formulaHash": "e98889373d46fa152cfea9a27d443c9c7cbc93758ff9edb49b2b694ca027526f",
    "ingredientHash": "45231b6573538e4af7c119f1bd21f5c3f7f517f2244c85a929bb8c2a3f430e9d",
    "checkedAt": "2026-12-30T21:56:07Z"
  },
  {
    "id": "listed:9aef4f4ba8dace20dfb6d741",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 56,
    "formulaHash": "50151aa63e3cce1d607e46b77a3b0bf23e297b539ab6cfcfed51082ee3cc536c",
    "ingredientHash": "721d02c8b5d64dc01836a4834124ffc7920c5d6459ebcf0b2ee95582abb36b5c",
    "checkedAt": "2026-12-30T21:56:07Z"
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

