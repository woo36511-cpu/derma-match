import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const id = "listed:086400a1745c1b1811423eeb";
const name = "퓨리토 서울 원더 릴리프 센텔라 토너 언센티드";
const originalReviewedAt = Date.parse("2026-12-30T09:49:15Z");
const reviewedAt = Date.parse("2026-12-30T16:42:50Z");

test("retains the exact domestic 200ml Purito search and routine identity independently of approval", () => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id, name, category: "toner", volume: "200ml", sourceProductId: "5100002008716", listingOnly: true, formulaVerified: false});
  expect(exactRoutineLookupProducts(name, "toner")).toEqual([product]);
  expect(searchRoutineProducts(name, 30, false, ["toner"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("toner", 5).some(p => p.id === id)).toBe(false);
  expect(basicApprovals.records.filter(row => row.lookupId === id)).toEqual([
    expect.objectContaining({lookupId:id, status:"reviewed_basic", formulaHash:"0a32aeeadd019d582e9fcd595f5b6a631de0879a50713f364e2014ed73a69f38", name, volume:"200ml", scope:"general_adult_daily_formula_toner", hydrationLevel:null, texture:null, tolerability:"unconfirmed", sensitivitySafe:false}),
  ]);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});

test("exposes the exact Korean legal disclosure with quantity annotation and rejects different size or market", () => {
  const product = getRoutineLookupProduct(id);
  // The current record was actually rechecked after the original review.
  // Do not allow future evidence to leak into an earlier simulated date.
  expect(readOfficialFormula(null, product, originalReviewedAt)).toBeNull();
  const formula = readOfficialFormula(null, product, reviewedAt);
  expect(formula).toEqual(formulas[id]);
  expect(formula).toMatchObject({name, category: "toner", volume: "200ml", sourceUrl: "https://purito.com/ko/product/%EC%9B%90%EB%8D%94-%EB%A6%B4%EB%A6%AC%ED%94%84-%EC%84%BC%ED%85%94%EB%9D%BC-%ED%86%A0%EB%84%88-%EC%96%B8%EC%84%BC%ED%8B%B0%EB%93%9C/", checkedAt: "2026-12-30T16:42:50Z"});
  expect(formula.ingredients).toHaveLength(19);
  expect(formula.ingredients[5]).toBe("병풀추출물(6,000 ppm)");
  expect(createHash("sha256").update(JSON.stringify([
    formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients
  ])).digest("hex")).toBe("0a32aeeadd019d582e9fcd595f5b6a631de0879a50713f364e2014ed73a69f38");
  expect(readOfficialFormula(null, {...product, volume: "30ml"}, reviewedAt)).toBeNull();
  expect(readOfficialFormula(null, {...product, sourceMarket: "US"}, reviewedAt)).toBeNull();
});
