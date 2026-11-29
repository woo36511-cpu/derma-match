import { renderHook } from "@testing-library/react";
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
    const { rerender } = renderHook(
      step => useUsageFunnel(step, step === "survey"),
      { initialProps: "start" }
    );
    for (const step of ["simpleCare", "start", "skinPhotoStart", "survey", "simpleCare",
      "routineReviewFromResult", "simpleCare", "start", "simpleCare"]) {
      rerender(step);
    }

    expect(insert.mock.calls.flat()).toEqual([
      { event: "visit", event_id: "visit" },
      { event: "survey_start", event_id: "survey" },
      { event: "survey_result", event_id: "survey" },
    ]);
  } finally {
    if (originalCrypto) Object.defineProperty(window, "crypto", originalCrypto);
    else delete window.crypto;
    sessionStorage.clear();
  }
});
