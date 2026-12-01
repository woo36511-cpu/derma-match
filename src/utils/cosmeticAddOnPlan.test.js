import { getSuggestedCosmeticGoal, buildCosmeticAddOnPlan, snapshotCosmeticAddOn } from "./cosmeticAddOnPlan";
import { buildDynamicRoutine } from "./routineRecommendation";
import { getProductById, hasExfoliatingActive } from "./productCatalog";
import { cleanCosmeticAnswers } from "../data/cosmeticAddOns";
import { getSerumRoutineSummary, readCurrentRoutine } from "./currentRoutineReview";
import { searchRoutineProducts } from "./routineLookup";

const surveyAnswers = { afterWash: "별로 불편하지 않다", afternoonFeel: "얼굴 전체가 번들거린다", areaDifference: "얼굴 전체가 기름진 편이다", creamFeel: "적당히 편안하다", innerDryness: "거의 없다", sensitivity: "거의 없다", mainIssue: "특별한 고민은 없다" };
const profile = { skinType: "지성", hydrationLevel: 8, scores: { sensitivity: 0 }, careNeeds: {} };
const context = { profile, surveyAnswers, carePlan: { answers: { concern: "none" } } };
const choices = { goal: "tone", comfort: "comfortable", actives: ["none"], experience: "new", special: "none" };
test("the same goal picks a different moisture fit for dry and oily skin", () => {
  const dry = buildCosmeticAddOnPlan(choices, { ...context, profile: { ...profile, skinType: "건성", hydrationLevel: 2 } });
  const oily = buildCosmeticAddOnPlan(choices, context);
  expect(dry.product.id).toBe(23); expect(oily.product.id).toBe(69);
  expect(oily.product.hydrationLevel).toBe(6);
  expect(oily.fit).toContain("가벼운 사용감");
});
test("irritation, worsening care plans, unknown actives and poor skin data cannot generate add-ons", () => {
  for (const [answers, ctx] of [[{ ...choices, comfort: "irritated" }, context], [{ ...choices, comfort: "concerning" }, context], [choices, { ...context, carePlan: { blockNewBasics: true } }], [{ ...choices, actives: ["unknown"] }, context], [choices, { ...context, surveyAnswers: {} }]]) {
    expect(buildCosmeticAddOnPlan(answers, ctx).product).toBeNull();
  }
});
test("duplicate niacinamide, active medicine, and vulnerable contexts withhold new treatment cosmetics", () => {
  for (const actives of [["niacinamide"], ["benzoyl"], ["medicine"], ["none", "medicine"]]) expect(buildCosmeticAddOnPlan({ ...choices, actives }, context).product).toBeNull();
  for (const special of ["restricted", "unknown"]) expect(buildCosmeticAddOnPlan({ ...choices, special }, context).product).toBeNull();
  expect(buildCosmeticAddOnPlan(choices, { ...context, carePlan: { answers: { medicine: "patima" } } }).product).toBeNull();
  expect(buildCosmeticAddOnPlan(choices, { ...context, surveyAnswers: { ...surveyAnswers, mainIssue: "붉고 아픈 여드름" } }).product).toBeNull();
});
test("acids are withheld for dry/sensitive skin or alongside acids, retinoids, vitamin C and drugs", () => {
  const acid = { ...choices, goal: "texture" };
  for (const actives of [["acid"], ["retinoid"], ["vitaminC"], ["benzoyl"], ["medicine"]]) expect(buildCosmeticAddOnPlan({ ...acid, actives }, context).product).toBeNull();
  expect(buildCosmeticAddOnPlan({ ...acid, comfort: "dry" }, context).product).toBeNull();
  expect(buildCosmeticAddOnPlan(acid, { ...context, profile: { ...profile, skinType: "민감 지성", scores: { sensitivity: 5 } } }).product).toBeNull();
  expect(buildCosmeticAddOnPlan(acid, context).product).not.toBeNull();
});
test("explicit cosmetic-first selection suppresses the OTC candidate only after all eligibility checks pass", () => {
  const carePlan = { pharmacy: { name: "클리어틴" }, answers: { concern: "acne", shape: "blackhead", medicine: "none" } };
  const acid = { ...choices, goal: "texture", route: "cosmetic_first" };
  const plan = buildCosmeticAddOnPlan(acid, { ...context, carePlan });
  expect(hasExfoliatingActive(plan.product)).toBe(true); expect(plan.suppressPharmacy).toBe(true);
  const held = buildCosmeticAddOnPlan({ ...acid, route: "keep_medicine" }, { ...context, carePlan });
  expect(held.product).toBeNull(); expect(held.suppressPharmacy).toBe(false);
  const unknown = buildCosmeticAddOnPlan({ ...acid, actives: ["unknown"] }, { ...context, carePlan });
  expect(unknown.suppressPharmacy).toBe(false);
});
test("basic overlap is marked as covered and a snapshot never invents actual usage", () => {
  const plan = buildCosmeticAddOnPlan(choices, { ...context, routine: { products: { serum: getProductById(69) } } });
  expect(plan.status).toBe("covered");
  expect(snapshotCosmeticAddOn(plan)).toMatchObject({ recommendedProductId: 69, status: "covered" });
  expect(snapshotCosmeticAddOn(plan)).not.toHaveProperty("actualUsage");
});
test("the held 3.0 essence keeps verified identity and cannot be selected for a new recommendation", () => {
  const product = getProductById(51);
  expect(product.name).toBe("마녀공장 갈락 나이아신 3.0 에센스"); expect(product.volume).toBe("60ml"); expect(product.fullIngredients).toHaveLength(24);
  expect(product.activeIngredients.find(i => i.name === "나이아신아마이드").concentration).toBe(4);
  expect(product.image).toBe("/products/manyo-galac-niacin-3.png"); expect(product.link).toBe(""); expect(product.price).toBeNull();
  expect(product.catalogAudit.status).toBe("recheck_hold");
  expect(product.hydrationLevel).toBeUndefined();
  expect(searchRoutineProducts(`${product.name} 60ml`).matches.map(match => match.id)).toEqual([51]);
  for (let level = 1; level <= 10; level++) {
    expect(Object.values(buildDynamicRoutine(level).products).map(p => p.id)).not.toContain(51);
    for (const goal of ["tone", "lines"]) {
      expect(buildCosmeticAddOnPlan({ ...choices, goal }, {
        ...context, profile: { ...profile, hydrationLevel: level },
      }).product?.id).not.toBe(51);
    }
  }
});
test("changing the goal drops hidden route and restrictions rather than storing stale answers", () => {
  expect(cleanCosmeticAnswers({ ...choices, goal: "support", route: "cosmetic_first" })).toEqual({ goal: "support", comfort: "comfortable", actives: ["none"] });
});

test("oil-control serum is optional, scoped to the oily area and not doubled with current niacinamide", () => {
  const oil = { ...choices, goal: "sebum", shine: "later", oilArea: "tzone" };
  const candidate = buildCosmeticAddOnPlan(oil, context);
  expect(candidate.product?.id).toBe(75);
  expect(candidate.fit).toContain("이마·코 주변");
  expect(candidate.product.activeIngredients.find(x => x.name === "나이아신아마이드").concentration).toBeNull();
  expect(buildCosmeticAddOnPlan({ ...oil, shine: "immediate" }, context).title).toContain("무거운 제품 하나");
  expect(buildCosmeticAddOnPlan({ ...oil, shine: "fine" }, context).product).toBeNull();
  expect(buildCosmeticAddOnPlan({ ...oil, oilArea: "unknown" }, context).product).toBeNull();
  expect(buildCosmeticAddOnPlan(oil, { ...context, knownSerumFamilies: ["niacinamide"] }).title).toContain("이미 쓰는 나이아신아마이드");
  expect(buildCosmeticAddOnPlan(oil, { ...context, serumIrritation: true }).product).toBeNull();
  expect(buildDynamicRoutine(7).products.serum?.id).not.toBe(75);
});

test("a previously saved search-only PDRN serum keeps its reaction and blocks duplicate niacinamide", () => {
  const legacy = { id: "lookup:anua:359", reaction: "comfortable" };
  const result = readCurrentRoutine({ getItem: () => JSON.stringify([legacy, { ...legacy, id: 76 }]) }, "guest");
  expect(result).toEqual([{ id: 76, reaction: "comfortable" }]);
  expect(searchRoutineProducts("재생 세럼").matches).toEqual([expect.objectContaining({ id: 76, formulaVerified: true })]);
  const current = getSerumRoutineSummary([legacy]);
  expect(current.skipBasicSerum).toBe(true);
  expect(current.knownSerumFamilies).toEqual(expect.arrayContaining(["pdrn", "niacinamide"]));
  expect(buildCosmeticAddOnPlan({ ...choices, goal: "sebum", shine: "later", oilArea: "tzone" }, { ...context, ...current }).product).toBeNull();
});

test("serum preferences respect moisture fit, irritation, active overlap and vitamin C experience", () => {
  const fit = { ...context, profile: { ...profile, hydrationLevel: 6 } };
  const support = { ...choices, goal: "support", serumFocus: "pdrn" };
  const supportPlan = buildCosmeticAddOnPlan(support, fit);
  expect(supportPlan.product?.id).toBe(2);
  expect(supportPlan.detail).toContain("같은 목적의 다른 후보");
  expect(buildCosmeticAddOnPlan(support, { ...fit, knownSerumFamilies: ["niacinamide"] }).product?.id).toBe(2);
  expect(buildCosmeticAddOnPlan({ ...support, serumFocus: "panthenol" }, fit).product?.id).toBe(2);
  const lines = { ...choices, goal: "lines", serumFocus: "peptide" };
  expect(buildCosmeticAddOnPlan(lines, fit).product?.id).toBe(81);
  expect(buildCosmeticAddOnPlan(lines, { ...fit, knownSerumFamilies: ["peptide"] }).product?.id).not.toBe(81);
  const vitamin = { ...choices, experience: "tolerated_vitamin_c" };
  expect(buildCosmeticAddOnPlan(vitamin, fit).product?.id).toBe(80);
  expect(buildCosmeticAddOnPlan(choices, fit).product?.id).not.toBe(80);
  for (const bad of [{ comfort: "dry" }, { comfort: "irritated" }, { special: "restricted" }, { actives: ["retinoid"] }, { actives: ["acid"] }, { actives: ["vitaminC"] }, { actives: ["peptide"] }]) {
    expect(buildCosmeticAddOnPlan({ ...vitamin, ...bad }, fit).product?.id).not.toBe(80);
  }
  expect(buildCosmeticAddOnPlan(vitamin, { ...fit, profile: { ...fit.profile, scores: { sensitivity: 5 } } }).product?.id).not.toBe(80);
});

test("observations choose one additional goal with active issues and irritation taking priority", () => {
  const assess = { canRecommendActives: true, resolvedObservations: { observedOil: "tzone" } };
  const withShape = shape => ({ concern: "acne", shape, areaState: "comfortable", medicine: "none" });
  expect(getSuggestedCosmeticGoal({ answers: withShape("dark_mark") }, assess)).toBe("tone");
  expect(getSuggestedCosmeticGoal({ answers: withShape("blackhead") }, assess)).toBe("texture");
  expect(getSuggestedCosmeticGoal({ answers: { ...withShape("blackhead"), breakoutExtent: "multiple" } }, assess)).toBeUndefined();
  expect(getSuggestedCosmeticGoal({ answers: { ...withShape("dark_mark"), shapes: ["dark_mark", "red"] } }, assess)).toBeUndefined();
  expect(getSuggestedCosmeticGoal({ answers: { concern: "none" } }, assess)).toBe("sebum");
  const dry = { ...assess, resolvedObservations: { observedOil: "tzone", drynessTiming: "persistent" } };
  expect(getSuggestedCosmeticGoal({ answers: { concern: "none" } }, dry)).toBe("support");
  expect(getSuggestedCosmeticGoal({ answers: { concern: "none" } }, { ...dry, currentIrritation: true })).toBeUndefined();
});
