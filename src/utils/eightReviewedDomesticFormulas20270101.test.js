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
    "id": "listed:3ef28fb1bbab70b506c6b18c",
    "category": "toner",
    "volume": "100ml",
    "count": 40,
    "formulaHash": "a989e09fa54b79b883d734f974ea0499d1cce80c02b734838cd473ba4f46e7ae",
    "ingredientHash": "56736dd0d5073acb64316785d6f60e822b96701c5c1113c84384b851cb263871",
    "checkedAt": "2026-12-31T06:47:40Z"
  },
  {
    "id": "listed:b7352ed56fdb0674a07f48a0",
    "category": "cleanser",
    "volume": "200ml",
    "count": 30,
    "formulaHash": "db7dbf208cb0399596165c6a8f9b3a79f86b170de1984ecdb4ef1ce73e4bf35b",
    "ingredientHash": "50a505cc6e12553d4fdf43ebb96a48da21e888a48b03544577de6804e6c6afab",
    "checkedAt": "2026-12-31T08:50:50Z"
  },
  {
    "id": "listed:fbaee5ec8252f94c2c5617f4",
    "category": "toner",
    "volume": "90매",
    "count": 48,
    "formulaHash": "6636b6ea802993b8ef137ea857b2dadea28e3ba76676f79fd1589c1f7f2298a0",
    "ingredientHash": "6b5cfa64f2c31abdf8f6888cb2da60cd6d7cef00f1498c0feedda8ba52d6e507",
    "checkedAt": "2026-12-31T08:50:50Z"
  },
  {
    "id": "listed:c2ebf155cfa0c63265fbaa4e",
    "category": "cleanser",
    "volume": "150ml",
    "count": 16,
    "formulaHash": "be3f42ba8a198dc2064994de204c2981322ce0c635184cf97f56094d83dc72fc",
    "ingredientHash": "121fd8586c6d1eb5ee195be589332e9756f86a432c75217da0fb13000fa96d8d",
    "checkedAt": "2026-12-31T09:48:00Z"
  },
  {
    "id": "listed:500dda5982b7e6ee7871950a",
    "category": "toner",
    "volume": "250ml",
    "count": 18,
    "formulaHash": "741c972a01fc667838fe8d3d5c8bbc1d1c9491d0b8c711822e5787201c925f17",
    "ingredientHash": "cda66982118ee3b2d33a10e8c4cf8797b0c48e00ef4a9d01939256a745373fe4",
    "checkedAt": "2026-12-31T09:48:00Z"
  },
  {
    "id": "listed:771e2b39166b3ddb9d44f827",
    "category": "serum",
    "volume": "30ml",
    "count": 25,
    "formulaHash": "9ef2062ec3db52bb33402df74a569fc65fd39f07363794369d4691d0635d92e0",
    "ingredientHash": "ba04acbfe618521f2a93b589af51a4d7b5845b9413238b5aad8cb16397556613",
    "checkedAt": "2026-12-31T09:48:00Z"
  },
  {
    "id": "listed:cff466d57bd5e5096b51697d",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 51,
    "formulaHash": "4404e63754c4308cec354aaeb4cbb58f5f5e40fce7e7eeb7d7d54974042078f7",
    "ingredientHash": "98d701ccf32010bb0e426353ba99cafd5f841b380b3609fa07956bb51ebf3fd3",
    "checkedAt": "2026-12-31T09:48:00Z"
  },
  {
    "id": "listed:e59f398c40c72c4acc28c5e3",
    "category": "toner",
    "volume": "100ml",
    "count": 13,
    "formulaHash": "0de61a8e682d8177aa10960a74b5f3a5c0ba0f185895e645e21ef337db428516",
    "ingredientHash": "0729f7157848e21f399225e7a11ed2c8860c926a534e088c4ae37d53e9845cf8",
    "checkedAt": "2026-12-31T18:54:00Z"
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

