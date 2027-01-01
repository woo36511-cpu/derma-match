import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const id = "listed:8664c330f89ee9f6ac14078e";
const name = "퓨리토 서울 오트 피디알엔 젠틀 리파이닝 토너";
const originalReviewedAt = Date.parse("2026-12-30T12:45:24Z");
const reviewedAt = Date.parse("2026-12-30T16:42:50Z");

test("preserves exact Korean 200ml Oat toner search and routine identity independently of strict approval", () => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id, name, category: "toner", volume: "200ml", sourceProductId: "5100002003610", listingOnly: true, formulaVerified: false});
  expect(exactRoutineLookupProducts(name, "toner")).toEqual([product]);
  expect(searchRoutineProducts(name, 30, false, ["toner"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("toner", 5).some(p => p.id === id)).toBe(false);
  expect(basicApprovals.records.filter(row => row.lookupId === id)).toEqual([
    expect.objectContaining({lookupId:id, status:"reviewed_basic", formulaHash:"c67e2356e0538d1d4f6ceb1d308479ce60ef0589988beb45cb42a5d377f8e09e", name, volume:"200ml", scope:"general_adult_daily_formula_toner", hydrationLevel:null, texture:null, tolerability:"unconfirmed", sensitivitySafe:false}),
  ]);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});

test("preserves declared ingredient order and four quantity annotations without inferring raw material purity", () => {
  const product = getRoutineLookupProduct(id);
  // The current record was actually rechecked after the original review.
  // Do not allow future evidence to leak into an earlier simulated date.
  expect(readOfficialFormula(null, product, originalReviewedAt)).toBeNull();
  const formula = readOfficialFormula(null, product, reviewedAt);
  expect(formula).toEqual(formulas[id]);
  expect(formula).toMatchObject({name, category:"toner", volume:"200ml", sourceUrl:"https://purito.com/ko/product/%EC%98%A4%ED%8A%B8-pdrn-%EC%A0%A0%ED%8B%80-%EB%A6%AC%ED%8C%8C%EC%9D%B4%EB%8B%9D-%ED%86%A0%EB%84%88/?sort=toner-essence", checkedAt:"2026-12-30T16:42:50Z"});
  expect(formula.ingredients).toHaveLength(19);
  expect([formula.ingredients[0], formula.ingredients[12], formula.ingredients[13], formula.ingredients[15]]).toEqual(["귀리씨수(80%)", "귀리추출물(130 ppm)", "베타-글루칸(40 ppm)", "소듐디엔에이(5 ppm)"]);
  expect(createHash("sha256").update(JSON.stringify([formula.name, formula.category, formula.volume, formula.sourceUrl, formula.ingredients])).digest("hex")).toBe("c67e2356e0538d1d4f6ceb1d308479ce60ef0589988beb45cb42a5d377f8e09e");
  expect(readOfficialFormula(null, {...product, volume: "30ml"}, reviewedAt)).toBeNull();
  expect(readOfficialFormula(null, {...product, sourceMarket: "US"}, reviewedAt)).toBeNull();
});
