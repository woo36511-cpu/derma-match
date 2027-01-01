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
    "id": "listed:e73b9f51c2fae95ff1a23cd5",
    "category": "serum",
    "volume": "30ml",
    "count": 53,
    "formulaHash": "8dcf23c79f3a1b345d2d772b422c91e9cd2d628bedf44f49531ff29dc59183ec",
    "ingredientHash": "151299e4d2062c5a0adf1e955e1468e93158500e775cec44c2847d8445faaa29",
    "checkedAt": "2027-01-01T01:50:42Z"
  },
  {
    "id": "listed:f2357f1a0abeac4c75d211c2",
    "category": "moisturizer",
    "volume": "50ml",
    "count": 49,
    "formulaHash": "876af4c40001c79a9ba08cf9ad2400324c08b66725f4eba36c58209b64447bbc",
    "ingredientHash": "f8212a47a38f59e1a285b84bea0709235f403c9cef3c45d4e63c4a2f73ae25ef",
    "checkedAt": "2027-01-01T01:50:42Z"
  },
  {
    "id": "listed:5834d0b2306b99040ddb3e83",
    "category": "toner",
    "volume": "160g",
    "count": 37,
    "formulaHash": "5c8bea553f41bf33291f2442a464c359805d4272b54bab78a5a42ade0e80d2b8",
    "ingredientHash": "553fc5d795f5b0924e440f063c48f0b9c5af333391f8af15afde2d24a9513d79",
    "checkedAt": "2027-01-01T01:50:42Z"
  },
  {
    "id": "listed:246760a97ab37487667bd360",
    "category": "serum",
    "volume": "100g",
    "count": 51,
    "formulaHash": "b676a10d196c201ddf353d3c65cc4972f7a31a61cd812d234c41f52c386d1a05",
    "ingredientHash": "0a52f1b6e34ba7149b5e253f778b5d42911ec9559f2de3eb2ff19a343c44fba0",
    "checkedAt": "2027-01-01T01:50:42Z"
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

