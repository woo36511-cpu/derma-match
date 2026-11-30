import { buildDynamicRoutine } from "./routineRecommendation";
import { buildRoutineSurveyContext, getReviewedRoutineProduct, makeManualRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, officialExpansionCount, searchRoutineProducts } from "./routineLookup";
import { buildRecommendationReasons } from "./recommendationExplanation";
import { getRecommendationBreakdown } from "./recommendationScoring";

test("official listings can be found and recorded but do not imply formula verification or enter recommendations", () => {
  expect(officialExpansionCount).toBeGreaterThan(400);
  const result = searchRoutineProducts("넘버즈인 3번 보들보들 모공결 세럼 30ml").matches[0];
  expect(result).toMatchObject({ id: "lookup:numbuzin:179", brand: "넘버즈인", volume: "30ml", listingOnly: true, formulaVerified: false });
  expect(getRoutineLookupProduct(result.id)).toBe(result);
  expect(getReviewedRoutineProduct(result)).toBeNull();
  expect(buildRoutineSurveyContext("yes", [{ id: result.id, reaction: "comfortable" }]).serum.band).toBe("unknown");
  for (const level of [2, 5, 8]) expect(Object.values(buildDynamicRoutine(level).products).every(p => p === null || typeof p.id === "number")).toBe(true);
});

test("a promoted lookup entry resolves to its reviewed recommendation", () => {
  const result = searchRoutineProducts("넘버즈인 1번 판토텐산 액티브업 수딩세럼 50ml").matches[0];
  expect(result).toMatchObject({ id: 117, brand: "넘버즈인", volume: "50ml", formulaVerified: true });
  expect(getReviewedRoutineProduct(getRoutineLookupProduct("lookup:numbuzin:28"))?.catalog.id).toBe(117);
});

test("a reviewed sunscreen is searchable once and keeps its original lookup ID usable", () => {
  const legacyId = "lookup:etude:31593";
  const result = getRoutineLookupProduct(legacyId);
  expect(result).toMatchObject({ category: "sunscreen", volume: "50ml", formulaVerified: true });
  const matches = searchRoutineProducts(`${result.name} ${result.volume}`, 12, false, ["sunscreen"]).matches;
  expect(matches.filter(product => product.name === result.name && product.volume === result.volume)).toEqual([result]);
});

test("a sunscreen without reviewed moisturizing feel shows no midpoint label or score", () => {
  const entry = getRoutineLookupProduct("lookup:etude:31593");
  const { label, catalog } = getReviewedRoutineProduct(entry);
  expect(label).toBe("보습감 미확인");
  const score = getRecommendationBreakdown(catalog, 5);
  expect(score.moistureDistance).toBeNull();
  expect(score.parts).not.toHaveProperty("moistureFit");
  expect(buildRecommendationReasons(catalog, { level: 5 })).toContain("보습감은 미확인이에요.");
});

test("shared product names need a volume before reusing a reviewed formula", () => {
  const name = "스킨1004 마다가스카르 센텔라 앰플";
  expect(getReviewedRoutineProduct(makeManualRoutineEntry(name, "serum"))).toBeNull();
  expect(getReviewedRoutineProduct(makeManualRoutineEntry(`${name} 55ml`, "serum"))).toBeNull();
  expect(getReviewedRoutineProduct(makeManualRoutineEntry(`${name} 100ml`, "serum"))?.catalog.id).toBe(25);
});

test("skincare search omits fragrance and makeup but retains masks", () => {
  expect(searchRoutineProducts("샹스 오 땅드르").matches).toHaveLength(0);
  expect(getRoutineLookupProduct("lookup:beyond:1058")).toBeNull();
  expect(getRoutineLookupProduct("lookup:thesaem:1768801816")).toBeNull();
  expect(getRoutineLookupProduct("lookup:thesaem:0000000685")?.category).toBe("mask");
});

test("routine lookup accepts mixed-language brand names, compact queries, and isolated typos", () => {
  const expected = expect.objectContaining({ name: expect.stringContaining("굿모닝 젤 클렌저") });
  expect(searchRoutineProducts("굿모닝젤클렌저COSRX").matches).toContainEqual(expected);
  expect(searchRoutineProducts("COSRX굿모닝젤클렌저").matches).toContainEqual(expected);
  expect(searchRoutineProducts("COSRX 굿모닝 젤 클렌져").matches).toContainEqual(expected);
  expect(searchRoutineProducts("COSRX 굿모닝 젤 클렌저", 12, false, ["sunscreen"]).matches).toHaveLength(0);
});

test("finds the Senka low-pH cleanser separately from the original Perfect Whip", () => {
  const id = "lookup:senka:perfect-whip-low-ph-calming-cica-100g";
  expect(searchRoutineProducts("센카 약산성 세안제").matches.map(product => product.id)).toEqual([id]);
  expect(searchRoutineProducts("센카 약산성").matches.map(product => product.id)).toEqual([id]);
  expect(searchRoutineProducts("센카").matches.map(product => product.id)).toEqual(
    expect.arrayContaining([id, "lookup:senka:perfect-whip-fa-120g"])
  );
  expect(getRoutineLookupProduct(id)).toMatchObject({ volume: "100g", formulaVerified: false });
});
