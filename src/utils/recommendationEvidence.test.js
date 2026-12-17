import { products } from "../data/products";
import { isProductAllowedForContext } from "./productCatalog";
import { getProductEvidenceStatus, PRODUCT_CARE_AXES } from "./productEvidence";
import { getProductCareProfile } from "./productCareProfile";
import { getConcernMatchScore, getRecommendationBreakdown } from "./recommendationScoring";
import { getRankedProductCandidates, buildDynamicRoutine, pickAlternativeNonExfoliatingProduct } from "./routineRecommendation";
import { buildRecommendationReasons } from "./recommendationExplanation";
import { getRoutineLookupProduct } from "./routineLookup";
const contexts = [
  { hydrationNeed: 9, barrierCareNeed: 7 }, { lightTextureNeed: 9, congestionCareNeed: 7 },
  { soothingNeed: 9, inflammationCareNeed: 8 }, {},
];
test("all newly ranked candidates, including alternatives, have domestic formula and reviewed profile data", () => {
  const unverified = products.filter(p => !getProductEvidenceStatus(p).eligible).map(p => p.id);
  expect(unverified).toEqual(expect.arrayContaining([8, 18, 20, 27, 29, 31, 34, 50]));
  expect(unverified).not.toContain(2);
  expect(unverified).not.toContain(44);
  for (const level of [1, 3, 5, 7, 10]) for (const careNeeds of contexts) for (const isSensitive of [false, true]) {
    const ctx = { mainConcern: "none", careNeeds, isSensitive, basicOnly: true };
    const routine = buildDynamicRoutine(level, ctx);
    for (const category of ["cleanser", "toner", "serum", "cream"]) {
      expect(getProductEvidenceStatus(routine.products[category]).eligible).toBe(true);
      const ranked = getRankedProductCandidates(category, level, ctx);
      for (const p of ranked) expect(getProductEvidenceStatus(p).eligible).toBe(true);
      const alternate = pickAlternativeNonExfoliatingProduct(category === "cleanser" ? "cleanser" : category, level, ctx);
      expect(!alternate || getProductEvidenceStatus(alternate).eligible).toBe(true);
      expect(!isSensitive || routine.products[category].sensitivitySafe).toBe(true);
    }
  }
});
test.each([
  [1, "toner", "200ml"],
  [12, "cream", "350ml"],
  [79, "serum", "30ml"],
  [94, "toner", "145ml"],
  [130, "cleanser", "320ml"],
])("a recheck hold preserves catalog ID %s and excludes it from recommendations", (id, category, volume) => {
  const product = products.find(product => product.id === id);
  expect(product.isAvailable).not.toBe(false);
  expect(getProductEvidenceStatus(product)).toMatchObject({ formulaVerified: true, profileReviewed: false, eligible: false });
  expect(getRoutineLookupProduct(id)).toMatchObject({ id, volume });
  for (const level of [2, 5, 8]) {
    expect(getRankedProductCandidates(category, level).some(candidate => candidate.id === id)).toBe(false);
  }
});
test("ingredient and marketing-tag counts cannot invent product support or acne scores", () => {
  const unreviewed = { ingredients: ["판테놀", "세라마이드", "BHA"], concerns: ["acne", "barrier", "blackhead"], sensitivitySafe: true };
  expect(Object.values(getProductCareProfile(unreviewed))).toEqual(PRODUCT_CARE_AXES.map(() => 0));
  expect(getConcernMatchScore(unreviewed, "inflammatory_acne")).toBe(0);
  const product = products.find(p => p.id === 25);
  const decorated = { ...product, concerns: [...product.concerns, "acne", "blackhead", "pores", "sebum"], ingredients: [...product.ingredients, "BHA", "세라마이드"] };
  expect(getProductCareProfile(decorated)).toEqual(getProductCareProfile(product));
  for (const concern of ["inflammatory_acne", "blackhead_sebum", "oiliness"]) expect(getConcernMatchScore(decorated, concern)).toBe(getConcernMatchScore(product, concern));
});
test("a brand study grade, disclosed percentage, price or purchase link is not an efficacy ranking multiplier", () => {
  const p = products.find(p => p.id === 25), context = { mainConcern: "inflammatory_acne", careNeeds: { soothingNeed: 6 } };
  const changed = { ...p, link: "", price: 999999, evidence: { ...p.evidence, evidenceLevel: "A", concentrationDisclosure: "100_percent" }, clinicalEvidence: { satisfaction: 100 } };
  expect(getRecommendationBreakdown(changed, 5, context).total).toBe(getRecommendationBreakdown(p, 5, context).total);
});
test("audited reviews adjust usage fit only for the matching eligible formula and sufficient reports", () => {
  const product = products.find(p => p.id === 105);
  const reviewExperience = {
    formulaReviewedAt: product.catalogAudit.reviewedAt,
    volume: product.volume,
    sources: [{ url: "https://example.com/product/1406", from: "2026-11-01", through: "2026-11-28", count: 32 }],
    moisturizingFeel: { positive: 20, negative: 0 },
    lightweight: { positive: 5, negative: 20 },
  };
  const hydration = { careNeeds: { hydrationNeed: 10 } };
  const getFit = (summary, context = hydration, overrides = {}) => getRecommendationBreakdown({
    ...product, catalogAudit: { ...product.catalogAudit, reviewExperience: summary }, ...overrides,
  }, 5, context).parts.reportedUseFit;
  expect(getFit(reviewExperience)).toBe(0.25);
  expect(getFit(reviewExperience, { careNeeds: { lightTextureNeed: 10 } })).toBeCloseTo(-0.15);
  expect(getFit(reviewExperience, {})).toBeUndefined();
  expect(getFit(reviewExperience, hydration, { isAvailable: false })).toBeUndefined();
  expect(getFit({ ...reviewExperience, formulaReviewedAt: "2026-11-01" })).toBeUndefined();
  expect(getFit({ ...reviewExperience, volume: "75ml" })).toBeUndefined();
  expect(getFit({ ...reviewExperience, moisturizingFeel: { positive: 19, negative: 0 } })).toBeUndefined();
  expect(getFit({ ...reviewExperience, moisturizingFeel: { positive: 40, negative: 0 } })).toBeUndefined();
});
test("saved selection evidence contains the real eligible ranking and an explicit nonclinical score breakdown", () => {
  const ctx = { mainConcern: "none", basicOnly: true, careNeeds: { hydrationNeed: 8 } };
  const routine = buildDynamicRoutine(3, ctx);
  for (const category of ["cleanser", "toner", "serum", "cream"]) {
    const record = routine.selectionEvidence[category];
    expect(record.productId).toBe(getRankedProductCandidates(category, 3, ctx)[0].id);
    expect(record.total).toBeCloseTo(Object.values(record.parts).reduce((a, b) => a + b, 0));
    expect(record.clinicalSuccessProbability).toBeNull();
    expect(record.evidence.clinicalEfficacyValidated).toBe(false);
    expect(record.alternatives.length).toBe(Math.min(2, getRankedProductCandidates(category, 3, ctx).length - 1));
    for (const alternative of record.alternatives) expect(alternative.evidence.eligible).toBe(true);
  }
});
test("recommendation wording uses the actual moisture context and does not promise acne treatment", () => {
  const p = products.find(p => p.id === 25);
  const reasons = buildRecommendationReasons(p, { level: 10, acneSupport: true, careNeeds: { lightTextureNeed: 9 } });
  expect(reasons.join(" ")).toContain("보습감 기준과 차이");
  expect(reasons.join(" ")).toContain("여드름 치료 효과로 순위");
  expect(reasons.join(" ")).not.toContain("현재 수분감 단계와 잘 맞음");
});

test("excludes body-only and uncertain products from facial recommendations", () => {
  const supported = products.find(product => product.id === 25);
  expect(getProductEvidenceStatus(supported).eligible).toBe(true);
  expect(getProductEvidenceStatus(products.find(product => product.id === 53)).eligible).toBe(false);
  expect(getProductEvidenceStatus({ ...supported, usageArea: "body_only" }).eligible).toBe(false);
  expect(getProductEvidenceStatus({ ...supported, name: "예시 바디로션" }).eligible).toBe(false);
  expect(getProductEvidenceStatus({ ...supported, name: "예시 바디로션", usageArea: "face_and_body" }).eligible).toBe(true);
  expect(getProductEvidenceStatus({ ...supported, name: "예시 바디 전용 크림", usageArea: "face_and_body" }).eligible).toBe(false);
  expect(getProductEvidenceStatus({ ...supported, name: "예시 베이비 페이셜 크림", usageArea: "face" }).eligible).toBe(false);
  expect(getProductEvidenceStatus({ ...supported, name: "예시 스칼프 세럼" }).eligible).toBe(false);
});

test("keeps cleansing balms out of the basic cleanser pool", () => {
  const cleanser = getRankedProductCandidates("cleanser", 5)[0];
  expect(isProductAllowedForContext(cleanser, "cleanser")).toBe(true);
  for (const name of ["예시 클렌징밤", "예시 클렌징 밤", "Example Cleansing Balm"]) {
    expect(isProductAllowedForContext({ ...cleanser, name }, "cleanser")).toBe(false);
  }
  expect(isProductAllowedForContext({ ...cleanser, category: "cleansing_balm" }, "cleanser")).toBe(false);
});


test("wash comfort does not assign a bonus from cleanser format alone", () => {
  const product = products.find(p => p.category === "cleanser" && getProductEvidenceStatus(p).eligible);
  expect(product).toBeDefined();
  const context = { slot: "cleanser", observedSkin: { washResponse: "tight" }, careNeeds: { hydrationNeed: 8 }, isSensitive: false };
  const base = getRecommendationBreakdown(product, 3, context);
  for (const category of ["cleanser", "cleansing_milk", "gel_cleanser"]) {
    const result = getRecommendationBreakdown({ ...product, category }, 3, context);
    expect(result.parts.washComfortFit).toBeCloseTo(base.parts.washComfortFit, 10);
    expect(result.cleanserFitRuleVersion).toBe("no-unverified-format-bonus-v1");
  }
  const unreviewed = { ...product, category: "cleansing_milk", catalogAudit: undefined };
  expect(getRecommendationBreakdown(unreviewed, 3, context).parts.washComfortFit).toBe(0);
});
