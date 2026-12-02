import { useCallback, useEffect, useRef } from "react";
import { getSupabaseClient } from "../services/supabaseClient";

const VISIT_KEY = "dearsince:usage-visit:v1";

function getVisitId() {
  const id = window.crypto.randomUUID();
  try {
    const existing = sessionStorage.getItem(VISIT_KEY);
    if (existing) return existing;
    sessionStorage.setItem(VISIT_KEY, id);
  } catch {
    // Storage is optional. The hook keeps the ID for this page load.
  }
  return id;
}

async function record(client, event, eventId) {
  try {
    await client.from("usage_funnel_events").insert({ event, event_id: eventId });
  } catch {
    // Tracking must never interrupt a survey or the recommendation screen.
  }
}

const featureScreens = new Set([
  "basicRoutineTrial", "concernCheck", "feedback", "issueSelect", "journey",
  "moisturizerObservation", "procedureGuide", "quickRecommend", "recheck",
  "result", "routineReview", "routineReviewFromResult", "savedRecheck", "starter",
  "symptomCheck", "symptomResult",
]);

function createProgress() {
  return window.crypto?.randomUUID
    ? { id: window.crypto.randomUUID(), stages: new Set() }
    : null;
}

function mark(progress, event) {
  if (!progress || progress.stages.has(event)) return;
  const client = getSupabaseClient();
  if (!client) return;
  progress.stages.add(event);
  void record(client, event, progress.id);
}

export function useUsageFunnel(step, surveyIndex, issueIndex) {
  const visit = useRef(null);
  const survey = useRef(null);
  const beginSurvey = () => {
    survey.current = createProgress();
    mark(survey.current, "survey_entry");
  };
  const markSurveyStage = event => mark(survey.current, event);
  const markRecommendationShown = useCallback(() => {
    mark(survey.current, "survey_recommendation_shown");
  }, []);
  const markFeature = event => mark(visit.current, event);

  useEffect(() => {
    if (!window.crypto?.randomUUID) return;

    visit.current ??= { id: getVisitId(), stages: new Set() };
    mark(visit.current, "visit");
    if (featureScreens.has(step)) mark(visit.current, `screen_${step}`);

    if (step === "start") survey.current = null;
    if (step === "skinPhotoStart") mark(survey.current, "photo_screen");
    if (step === "survey" && surveyIndex != null) {
      survey.current ??= createProgress();
      mark(survey.current, "survey_start");
      mark(survey.current, `survey_question_${surveyIndex + 1}`);
    }
    if (step === "issueDetail" && issueIndex != null) {
      mark(survey.current, `issue_question_${issueIndex + 1}`);
    }
    if (step === "simpleCare") mark(survey.current, "survey_concern_entry");
    if (step === "surveyResult") markRecommendationShown();
  }, [step, surveyIndex, issueIndex, markRecommendationShown]);

  return { beginSurvey, markSurveyStage, markFeature, markRecommendationShown };
}
