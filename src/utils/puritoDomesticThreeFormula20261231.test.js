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
    "id": "listed:6ecd42abffa6a7ad7fc98a7d",
    "category": "cleanser",
    "volume": "150ml",
    "count": 50,
    "formulaHash": "3ddf6492240ab17c6c8a7cb81ddd561bb74de0be516d7b4b749f3939ab0e91d5",
    "ingredientHash": "4bae1c416e8baf8666dee0982c6e3a598c6f89091f7e64c5d4608f6d48566e03",
    "checkedAt": "2027-01-01T09:50:38Z"
  },
  {
    "id": "listed:2b62882fc63c04dbcc79bd05",
    "category": "moisturizer",
    "volume": "100ml",
    "count": 17,
    "formulaHash": "dc0ef2c8b48c092099c5cdef04a1b0cfb55c4809bf8de9f970fcb53e906f0d47",
    "ingredientHash": "050cbded62708c133342b1a836c39de74afa3ab7efb6c801d8fb85aab50ff4c5",
    "checkedAt": "2027-01-01T09:50:38Z"
  },
  {
    "id": "listed:c7fa8bd286012d5700efd9a4",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 38,
    "formulaHash": "3a54ac98524affb030eda9f86e52c8029ca65876a717aee2dd93650bb1eabee6",
    "ingredientHash": "9f97f0b51a5982c6dd08c507d9b633cd1c05d25d336095f01521d3cbb9db25d4",
    "checkedAt": "2027-01-01T09:50:38Z"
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

test("the oat cream listing does not replace the existing curated numeric ID", () => {
  expect(getCurrentRoutineProduct({ id: 78 })).toBe(getRoutineLookupProduct(78));
  expect(getRoutineLookupProduct(78)).toMatchObject({id: 78});
  expect(getRoutineLookupProduct("listed:2b62882fc63c04dbcc79bd05").id).not.toBe(78);
});
