import { buildDynamicRoutine, getRankedProductCandidates } from "./routineRecommendation";
import { trialSunscreen } from "./basicTrialProducts";
import { reviewedSunscreen } from "../data/reviewedSunscreen";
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

test("Zeroid's manually sourced Korean 240ml single item resolves by its stable search ID", () => {
  const result = getRoutineLookupProduct("lookup:zeroid:325");
  expect(result).toMatchObject({ brand: "제로이드", category: "cleanser", volume: "240ml", listingOnly: true, formulaVerified: false });
  expect(searchRoutineProducts("제로이드 포밍 클렌저 240ml").matches).toEqual([result]);
  expect(getReviewedRoutineProduct(result)).toBeNull();
});

test.each([
  [116, "lookup:numbuzin:26", "넘버즈인 1번 판토텐산 액티브 수딩크림 80ml", "80ml", "cream", "넘버즈인"],
  [117, "lookup:numbuzin:28", "넘버즈인 1번 판토텐산 액티브업 수딩세럼 50ml", "50ml", "serum", "넘버즈인"],
  [118, "lookup:numbuzin:31", "넘버즈인 2번 딥클린 생크림 클렌징폼 120ml", "120ml", "cleanser", "넘버즈인"],
  [120, "lookup:etude:31573", "에뛰드 수분가득 콜라겐 에센스 80ml", "80ml", "serum", "에뛰드"],
])("held catalog product %i keeps its search and saved IDs without a recommendation", (id, lookupId, query, volume, category, brand) => {
  const result = searchRoutineProducts(query).matches.find(product => product.id === id);
  expect(result).toMatchObject({ id, brand, volume, formulaVerified: true });
  expect(getRoutineLookupProduct(lookupId)).toBe(result);
  expect(getReviewedRoutineProduct(result)).toBeNull();
  expect(getRankedProductCandidates(category, 5, { mainConcern: "oiliness" }).some(product => product.id === id)).toBe(false);
});

test("a reviewed sunscreen is searchable once and keeps its original lookup ID usable", () => {
  const legacyId = "lookup:etude:31593";
  const result = getRoutineLookupProduct(legacyId);
  expect(result).toMatchObject({ category: "sunscreen", volume: "50ml", formulaVerified: true });
  const matches = searchRoutineProducts(`${result.name} ${result.volume}`, 12, false, ["sunscreen"]).matches;
  expect(matches.filter(product => product.name === result.name && product.volume === result.volume)).toEqual([result]);
});

test("the held Aestura moisturizer stays searchable without a recommended moisture score", () => {
  const result = searchRoutineProducts("에스트라 테라크네365 수딩 액티브 모이스처라이저 60ml").matches[0];
  expect(result).toMatchObject({ id: 42, category: "moisturizer", volume: "60ml", formulaVerified: true });
  expect(getReviewedRoutineProduct(result)).toBeNull();
  const candidates = getRankedProductCandidates("cream", 10, { mainConcern: "oiliness" });
  expect(candidates.length).toBeGreaterThan(0);
  expect(candidates.some(product => product.id === result.id)).toBe(false);
});

test("the existing Round Lab trial sunscreen keeps its identity and verified domestic UV label", () => {
  const result = searchRoutineProducts("라운드랩 자작나무 수분 선크림 50ml", 12, false, ["sunscreen"])
    .matches.filter(product => product.name === trialSunscreen.name && product.volume === trialSunscreen.volume);
  expect(result.map(product => product.id)).toEqual(["lookup:roundlab:138"]);
  expect(trialSunscreen).toMatchObject({
    id: "roundlab-birch-sunscreen",
    volume: "50ml",
    sunProtection: { spf: "50+", pa: "++++" },
    evidence: { domesticFormulaVerified: true, fullIngredientsVerified: true },
  });
  expect(trialSunscreen.fullIngredients).toHaveLength(40);
  expect(trialSunscreen.hydrationLevel).toBeUndefined();
});

test("the existing SKIN1004 fallback uses the current Korean 50 ml label without a moisture score", () => {
  const entry = getRoutineLookupProduct(reviewedSunscreen.id);
  expect(entry).toMatchObject({ id: "lookup:skin1004:322", category: "sunscreen", volume: "50ml" });
  expect(reviewedSunscreen.sunProtection).toEqual({ spf: "50+", pa: "++++" });
  expect(reviewedSunscreen.ingredientDisclosure).toMatch(/^https:\/\/www\.skin1004korea\.com\//);
  expect(reviewedSunscreen.fullIngredients).toHaveLength(42);
  expect(reviewedSunscreen.fullIngredients).toContain("병풀추출물");
  expect(reviewedSunscreen.fullIngredients).not.toContain("병풀추출물(9800ppm)");
  expect(reviewedSunscreen.hydrationLevel).toBeUndefined();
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

test("adult facial search excludes child, scalp and hand products while preserving saved IDs", () => {
  for (const id of ["lookup:aestura:1100", "lookup:goongbe:157", "lookup:goongbe:158", "lookup:goongbe:159", "lookup:benton:729", "lookup:tocobo:136"]) {
    const saved = getRoutineLookupProduct(id);
    expect(saved?.id).toBe(id);
    expect(searchRoutineProducts(saved.name).matches.map(product => product.id)).not.toContain(id);
  }
  expect(searchRoutineProducts("포 맨 1025 독도 올인원 젤로션").matches.map(product => product.id)).toContain("lookup:roundlab:234");
});

test("the documented eye-area gel stays out of facial search without losing its saved ID", () => {
  const id = "lookup:tocobo:51";
  const saved = getRoutineLookupProduct(id);
  expect(saved?.id).toBe(id);
  expect(searchRoutineProducts(saved.name).matches.map(product => product.id)).not.toContain(id);
  expect(getReviewedRoutineProduct(saved)).toBeNull();
});

test("the current COSRX clarifying mist SKU keeps its official title searchable after consolidation", () => {
  const matches = searchRoutineProducts("코스알엑스 아하바하 클래리파잉 토너 미스트 150ml").matches;
  expect(matches.map(product => product.id)).toEqual([49]);
  expect(getRoutineLookupProduct("lookup:cosrx:164")).toBe(matches[0]);
});

test("neck-specific and export-only products stay out of Korean facial search while their IDs resolve", () => {
  for (const id of ["lookup:medipeel:2779", "lookup:medipeel:3218"]) {
    const saved = getRoutineLookupProduct(id);
    expect(saved?.id).toBe(id);
    expect(searchRoutineProducts(saved.name).matches.map(product => product.id)).not.toContain(id);
  }
  expect(searchRoutineProducts("아브카 프로페셔널 링클 퍼밍 넥크림").matches.map(product => product.id)).toContain("lookup:avca:242");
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

test("Zeroid 240ml enters only the evidence-neutral basic cleanser pool", () => {
  const lookupId = "lookup:zeroid:325";
  const result = getRoutineLookupProduct(lookupId);
  const reviewed = getReviewedRoutineProduct(result);
  expect(result).toMatchObject({
    id: 142,
    brand: "제로이드",
    category: "cleanser",
    volume: "240ml",
    formulaVerified: true,
  });
  expect(reviewed?.catalog).toMatchObject({
    id: 142,
    legacyLookupIds: [lookupId],
    concerns: ["cleansing"],
    sensitivitySafe: false,
    careProfile: {
      hydrationSupport: 0,
      lightweightFit: 0,
      soothingSupport: 0,
      congestionSupport: 0,
      barrierSupport: 0,
    },
  });
  expect(getRecommendationBreakdown(reviewed.catalog, 5, {
    mainConcern: "inflammatory_acne",
    careNeeds: { inflammationCareNeed: 8 },
  }).parts.concernSupport).toBe(0);
  expect(getRankedProductCandidates("cleanser", 5, {
    mainConcern: "none",
    basicOnly: true,
  }).some(product => product.id === 142)).toBe(true);
  expect(getRankedProductCandidates("cleanser", 5, {
    mainConcern: "none",
    basicOnly: true,
    isSensitive: true,
  }).some(product => product.id === 142)).toBe(false);
});
