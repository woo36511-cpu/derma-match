import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import sources from "../data/listedFormulaSources.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewed = {
  "listed:afd041766cf533131b5897f7": {
    "id": "listed:afd041766cf533131b5897f7",
    "category": "cleanser",
    "volume": "150ml",
    "count": 17,
    "formulaHash": "bba90d3814d9eb69b52c6a4e28e89ee438cdd1451b09e11c92015ee09498ecea",
    "ingredientHash": "cbf415e9a34427faf829052f7a5993d6e8660ca3effe279402cb5f717476d405",
    "checkedAt": "2027-01-01T07:01:00Z"
  },
  "listed:c97cb3a6b6e72f9761e10a64": {
    "id": "listed:c97cb3a6b6e72f9761e10a64",
    "category": "toner",
    "volume": "250ml",
    "count": 18,
    "formulaHash": "23a144d8539bcf5b7088fb61a1744ad1f051d796079a367fa0f3df913b380a50",
    "ingredientHash": "b8605bad09fd9b018c7973334f9fa8673d9890417947044b278dd230380ea56f",
    "checkedAt": "2027-01-01T07:01:00Z"
  },
  "listed:158b7dca28624aae42f760e2": {
    "id": "listed:158b7dca28624aae42f760e2",
    "category": "serum",
    "volume": "30ml",
    "count": 26,
    "formulaHash": "e80bba423daec476dcbe12867ca0c428693ce30d6aab1403e78fbf5149def700",
    "ingredientHash": "1547c757975941fc63c404cf924f2d143b123b3bc01963a8744e19db13ce6130",
    "checkedAt": "2027-01-01T07:01:00Z"
  },
  "listed:06923a37be6e7b8985413728": {
    "id": "listed:06923a37be6e7b8985413728",
    "category": "moisturizer",
    "volume": "100ml",
    "count": 32,
    "formulaHash": "ed49ee5555a6bdd56f1f1400025894deb0195f8fb86b81f4e01e13a8bf336f44",
    "ingredientHash": "0f72ccb3b7bc561516b763e3b7fff74ed4b7689cff3b0b17203c3d79b55272f3",
    "checkedAt": "2027-01-01T07:01:00Z"
  }
};
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const offers = [
  ["listed:afd041766cf533131b5897f7", "피토메르 로제비자쥐 클렌징 젤", "150ml", "cleanser", "387"],
  ["listed:c97cb3a6b6e72f9761e10a64", "피토메르 오제나제 에뮬지옹 토닉", "250ml", "toner", "112"],
  ["listed:158b7dca28624aae42f760e2", "피토메르 올리고퍼포먼스 프로텍티브 안티옥시던트 세럼", "30ml", "serum", "492"],
  ["listed:06923a37be6e7b8985413728", "피토메르 이드라 오리지널 멜팅크림", "100ml", "moisturizer", "105"],
];

test.each(offers)("finds and restores the exact domestic Phytomer offer %s", (id, name, volume, category, sku) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id, name, volume, category, sourceProductId: sku, listingOnly: true, formulaVerified: false,
  });
  expect(new URL(product.listingUrl).pathname.split("/").filter(Boolean).pop()).toBe(sku);
  expect(exactRoutineLookupProducts(name + " " + volume, category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = formulas[id], source = sources[id], proof = reviewed[id];
  expect(source).toMatchObject({ name, volume, category, sourceProductId: sku, sourceMarket: "KR", officialUrl: product.listingUrl });
  expect(formula.checkedAt).toBe(proof.checkedAt);
  expect(formula.ingredients).toHaveLength(proof.count);
  expect(hash(formula.ingredients)).toBe(proof.ingredientHash);
  expect(hash([formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients])).toBe(proof.formulaHash);
  expect(readOfficialFormula(null, product, Date.parse(proof.checkedAt))).toEqual(formula);
  const slot = category === "moisturizer" ? "cream" : category;
  expect(getRankedProductCandidates(slot, 30).some(candidate => candidate.id === id)).toBe(false);
  expect(JSON.stringify(basicApprovals)).not.toContain(id);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});

test("preserves the independently registered 30ml cream", () => {
  const existing = getRoutineLookupProduct("listed:f2374526c8acf68f97eb3900");
  expect(existing).toBeTruthy();
  expect(exactRoutineLookupProducts("피토메르 이드라 오리지널 멜팅크림 100ml", "moisturizer"))
    .not.toContain(existing);
});
