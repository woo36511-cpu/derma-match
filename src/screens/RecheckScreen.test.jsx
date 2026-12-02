import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RecheckScreen } from "./RecheckScreen";
import { saveAesturaExperience, withdrawAesturaExperience } from "../services/aesturaExperience";

jest.mock("../services/aesturaExperience");

const nextLabel = "변화 저장하고 다음 추천 보기";
const useLabel = /젠틀 포밍클렌저 150mL를 써봤나요/;
const existingProfile = { skinState: { dryness: 6, oiliness: 5 }, measurementVersion: "adaptive-skin-axes-v3" };

function recheck(experienceUserId = "user-a") {
  const saveFeedbackResult = jest.fn();
  render(<RecheckScreen questions={[]} feedbackSurveyAnswers={{}} feedbackSurveyComplete
    saveFeedbackResult={saveFeedbackResult} experienceUserId={experienceUserId} experienceSkinProfile={existingProfile} />);
  return saveFeedbackResult;
}

function answer() {
  fireEvent.change(screen.getByLabelText(useLabel), { target: { value: "yes" } });
  fireEvent.change(screen.getByLabelText("어디에서 구매했나요?"), { target: { value: "official_link" } });
  fireEvent.change(screen.getByLabelText(/가볍게 느껴졌나요/), { target: { value: "1" } });
}

beforeEach(() => jest.resetAllMocks());

test("guest recheck keeps the existing flow and does not collect usage answers", () => {
  const save = recheck(null);
  expect(screen.queryByLabelText(useLabel)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  expect(save).toHaveBeenCalledTimes(1);
  expect(saveAesturaExperience).not.toHaveBeenCalled();
});

test("saves voluntary experience with the selected purchase route using the normal recheck action", async () => {
  saveAesturaExperience.mockResolvedValue(true);
  const save = recheck();
  answer();
  expect(screen.getByRole("link", { name: "안내한 아모레몰 150mL 단품 확인" })).toHaveAttribute("href", expect.stringContaining("onlineProdSn=68370"));
  expect(screen.queryByText(/포장 표시/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  expect(saveAesturaExperience).toHaveBeenCalledWith("user-a", expect.objectContaining({ purchaseSource: "official_link", lightweight: "1", moisturizingFeel: "", consented: true }), existingProfile);
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
});

test("answering without consent never submits the optional experience", () => {
  const save = recheck();
  answer();
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  expect(save).toHaveBeenCalledTimes(1);
  expect(saveAesturaExperience).not.toHaveBeenCalled();
});

test("an optional save failure offers a route to finish the recheck", async () => {
  saveAesturaExperience.mockResolvedValue(false);
  const save = recheck();
  answer();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  const skip = await screen.findByRole("button", { name: "사용감 건너뛰고 재검사 저장" });
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(skip);
  expect(save).toHaveBeenCalledTimes(1);
});

test("the account can withdraw its prior experience response", async () => {
  withdrawAesturaExperience.mockResolvedValue(true);
  recheck();
  fireEvent.click(screen.getByRole("button", { name: "이전에 보낸 사용감 답변 철회하기" }));
  expect(withdrawAesturaExperience).toHaveBeenCalledWith("user-a");
  expect(await screen.findByText("이전에 보낸 사용감 답변을 철회했어요.")).toBeInTheDocument();
});

test("Coupang is separate and a tightness response can be submitted by itself", async () => {
  saveAesturaExperience.mockResolvedValue(true);
  const save = recheck();
  fireEvent.change(screen.getByLabelText(useLabel), { target: { value: "yes" } });
  fireEvent.change(screen.getByLabelText("어디에서 구매했나요?"), { target: { value: "coupang" } });
  fireEvent.change(screen.getByLabelText(/헹군 직후 피부가 당겼나요/), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  expect(saveAesturaExperience).toHaveBeenCalledWith("user-a", expect.objectContaining({ purchaseSource: "coupang", tightness: "1" }), existingProfile);
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
});
