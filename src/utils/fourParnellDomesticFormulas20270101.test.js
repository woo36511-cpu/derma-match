import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import sources from "../data/listedFormulaSources.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = [
  {
    "id": "listed:2df4966a3984a2a4b556b794",
    "category": "toner",
    "volume": "200ml",
    "count": 27,
    "formulaHash": "f42c0c554c51a2af3a530e250d3030fe7f370a566c9d03dca25e2b7ff9d3c39a",
    "ingredientHash": "b40c00082000c98ec2d8215a20fd19b347aed6dddf95703e4243298517750155",
    "checkedAt": "2027-01-01T00:48:02Z"
  },
  {
    "id": "listed:60d4d58633fd1b1dd2a6131e",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 44,
    "formulaHash": "97ad8f9ec2d1cd35731101fbd406d0cb2ab908341c24ad1752805e9ccd3d822d",
    "ingredientHash": "08ec1fb32e8aa34c2bc31ed85c12bd6dd935fa82d82a08d1560c9623338ba9ee",
    "checkedAt": "2027-01-01T00:48:02Z"
  },
  {
    "id": "listed:7b046cc3c37aa490872b5e64",
    "category": "serum",
    "volume": "30ml",
    "count": 34,
    "formulaHash": "d348be0b0df9c587ef5b7c63d331444ea746e69beb34213cad40d2c096429275",
    "ingredientHash": "79dbe305151bf29e9f4ef88df9dcd2a80a9d93f4decb9d8d9f4798fa734cffa8",
    "checkedAt": "2027-01-01T00:48:02Z"
  },
  {
    "id": "listed:0e2cde01c00204d38ae37632",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 37,
    "formulaHash": "014a339522d9738348204e89c36f83f239f8cbe2eb95fe7289b0795e03780074",
    "ingredientHash": "2fffef4f724717c9adf11b199dcdb11e1937d813ab33333987366ee773593a63",
    "checkedAt": "2027-01-01T00:48:02Z"
  }
];
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

test.each(reviewed)("preserves the exact domestic ordered formula and lookup identity for $id", ({id, category, volume, count, formulaHash, ingredientHash, checkedAt}) => {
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
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});

