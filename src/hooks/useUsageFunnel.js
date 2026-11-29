import { useEffect, useRef } from "react";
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

export function useUsageFunnel(step, surveyVisible) {
  const visit = useRef(null);
  const survey = useRef(null);

  useEffect(() => {
    if (!window.crypto?.randomUUID) return;
    const client = getSupabaseClient();
    if (!client) return;

    if (!visit.current) {
      visit.current = getVisitId();
      void record(client, "visit", visit.current);
    }

    if (step === "start" || step === "skinPhotoStart") survey.current = null;

    if (surveyVisible && !survey.current) {
      survey.current = { id: window.crypto.randomUUID(), completed: false };
      void record(client, "survey_start", survey.current.id);
    }

    if ((step === "simpleCare" || step === "surveyResult") &&
        survey.current && !survey.current.completed) {
      survey.current.completed = true;
      void record(client, "survey_result", survey.current.id);
    }
  }, [step, surveyVisible]);
}
