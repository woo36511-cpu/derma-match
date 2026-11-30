import { act, renderHook } from "@testing-library/react";
import { getSupabaseClient } from "../services/supabaseClient";
import { useUsageFunnel } from "./useUsageFunnel";

jest.mock("../services/supabaseClient");

test("records guest progress once per survey and ignores reopening a saved result", () => {
  sessionStorage.clear();
  const insert = jest.fn().mockResolvedValue({});
  getSupabaseClient.mockReturnValue({ from: () => ({ insert }) });
  const originalCrypto = Object.getOwnPropertyDescriptor(window, "crypto");
  const uuid = jest.fn();
  Object.defineProperty(window, "crypto", { configurable: true, value: { randomUUID: uuid } });

  try {
    uuid.mockReturnValueOnce("visit").mockReturnValueOnce("survey");
    const { result, rerender } = renderHook(
      ([step, index]) => useUsageFunnel(step, index),
      { initialProps: ["start"] }
    );
    rerender(["simpleCare"]);
    rerender(["start"]);
    act(() => result.current.beginSurvey());
    rerender(["skinPhotoStart"]);
    act(() => result.current.markSurveyStage("photo_skipped"));
    rerender(["routineIntake"]);
    act(() => {
      result.current.markFeature("feature_product_search");
      result.current.markFeature("feature_product_search");
    });
    for (const state of [["survey", 0], ["survey", 1], ["survey", 0], ["simpleCare"],
      ["routineReviewFromResult"], ["simpleCare"], ["start"], ["simpleCare"]]) {
      rerender(state);
    }

    expect(insert.mock.calls.flat()).toEqual([
      { event: "visit", event_id: "visit" },
      { event: "survey_entry", event_id: "survey" },
      { event: "photo_screen", event_id: "survey" },
      { event: "photo_skipped", event_id: "survey" },
      { event: "routine_intake", event_id: "survey" },
      { event: "feature_product_search", event_id: "visit" },
      { event: "survey_start", event_id: "survey" },
      { event: "survey_question_1", event_id: "survey" },
      { event: "survey_question_2", event_id: "survey" },
      { event: "survey_result", event_id: "survey" },
      { event: "screen_routineReviewFromResult", event_id: "visit" },
    ]);
  } finally {
    if (originalCrypto) Object.defineProperty(window, "crypto", originalCrypto);
    else delete window.crypto;
    sessionStorage.clear();
  }
});
