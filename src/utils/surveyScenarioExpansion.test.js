import { adaptiveObservationQuestions, getAdaptiveObservationQuestions, cleanAdaptiveObservationAnswers } from "../data/adaptiveObservationSurvey";
import { analyzeAdaptiveSkinSurvey } from "./analyzeAdaptiveSkinSurvey";
import { searchRoutineProducts } from "./routineLookup";
import { buildRoutineAdvice, getRoutinePreferences } from "./routineAdvice";
import { buildRoutineSurveyContext, getCurrentRoutineContext } from "./currentRoutineReview";

test("redness without stinging can be reported and clarified without overwriting tightness", () => {
  const wash = adaptiveObservationQuestions.find(q => q.id === "washResponse");
  const answers = { washResponse: wash.options.find(o => o.value === "tight_red").label };
  const duration = getAdaptiveObservationQuestions(answers).find(q => q.id === "washRednessDuration");
  expect(analyzeAdaptiveSkinSurvey({ ...answers, washRednessDuration: duration.options[0].label }).observationAssessment.resolvedObservations.washResponse).toBe("tight");
  expect(analyzeAdaptiveSkinSurvey({ ...answers, washRednessDuration: duration.options[1].label }).observationAssessment.currentIrritation).toBe(true);
  expect(cleanAdaptiveObservationAnswers({ washResponse: wash.options[0].label, washRednessDuration: duration.options[1].label })).not.toHaveProperty("washRednessDuration");
});

test("an all-in-one moisturiser enters the survey as one existing step without inferring its formula", () => {
  const { matches } = searchRoutineProducts("라운드랩 독도", 12, true);
  const lotion = matches.find(p => p.id === "lookup:roundlab:234");
  expect(lotion).toBeDefined();
  const { total } = searchRoutineProducts("all-in-one", 0);
  expect(searchRoutineProducts("all-in-one", total).matches).toContainEqual(lotion);
  const context = buildRoutineSurveyContext("yes", [{ id: lotion.id, reaction: "heavy" }]);
  expect(context.cream).toMatchObject({ band: "unknown", reaction: "heavy", allInOne: true });
  expect(context).not.toHaveProperty("toner");
  expect(getAdaptiveObservationQuestions({ routineIntake: context }).find(q => q.id === "moisturizerUse").question).toMatch(/올인원/);
});

test("survey discomfort can unlock a replacement for an all-in-one without a separate product rating", () => {
  const current = getCurrentRoutineContext([{ id: "lookup:roundlab:234", reaction: null }]);
  expect(getRoutinePreferences(current, { moisturizerUse: "comfortable" }).suppressedSlots.has("cream")).toBe(true);
  expect(getRoutinePreferences(current, { moisturizerUse: "heavy" }).suppressedSlots.has("cream")).toBe(false);
});

test("a comfortable cream remains visible but allows a comparison when daytime tightness persists", () => {
  const currentRoutine = { irritated: [], slotReactions: {}, rowsBySlot: {
    cream: [{ name: "기존 크림", reaction: "comfortable" }],
  } };
  const observed = { moisturizerUse: "comfortable", drynessTiming: "day" };
  const preferences = getRoutinePreferences(currentRoutine, observed);
  expect(preferences.retained.cream).toEqual(["기존 크림"]);
  expect(preferences.suppressedSlots.has("cream")).toBe(false);
  expect(getRoutinePreferences(currentRoutine, { ...observed, drynessTiming: "wash" }).suppressedSlots.has("cream")).toBe(true);
  const advice = buildRoutineAdvice({
    currentRoutine, retained: preferences.retained, plan: {},
    assessment: { resolvedObservations: observed },
    routine: { products: { cream: { name: "비교 크림" } } },
  });
  expect(advice).toMatchObject({ slot: "cream", detail: expect.stringContaining("비교 크림") });
});
