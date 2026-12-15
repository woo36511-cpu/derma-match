import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RecheckScreen } from "./RecheckScreen";
import { isProductExperienceAvailable, saveProductExperiences, withdrawProductExperiences } from "../services/productExperience";
import { makeManualRoutineEntry } from "../utils/currentRoutineReview";
import { getRecheckExperienceProducts } from "../utils/recheckProductExperience";

jest.mock("../services/productExperience");

const nextLabel = "변화 저장하고 다음 추천 보기";
const experienceLabel = "써본 제품의 사용감 남기기 (선택)";
const existingProfile = { skinState: { dryness: 6, oiliness: 5 }, measurementVersion: "adaptive-skin-axes-v3" };
const cleanser = { id: "lookup:example:70", name: "젠틀 세안제", volume: "150ml", category: "cleanser", officialUrl: "https://example.com/70" };
const cream = { id: "42", name: "보습 크림", volume: "60ml", category: "moisturizer" };
const serum = { id: "43", name: "수분 세럼", volume: "30ml", category: "serum" };

function recheck(experienceUserId = "user-a") {
  const saveFeedbackResult = jest.fn();
  render(<RecheckScreen questions={[]} feedbackSurveyAnswers={{}} feedbackSurveyComplete
    saveFeedbackResult={saveFeedbackResult} experienceUserId={experienceUserId} experienceSkinProfile={existingProfile}
    experienceProducts={[cleanser, cream, serum]} />);
  return saveFeedbackResult;
}

async function openExperience() {
  const save = recheck();
  fireEvent.click(await screen.findByText(experienceLabel));
  return save;
}

function experienceGroup(product) {
  return within(screen.getByRole("group", { name: `${product.name} · ${product.volume}` }));
}

function selectProduct(product) {
  const group = experienceGroup(product);
  fireEvent.click(group.getByRole("checkbox", { name: "이 제품을 써봤어요" }));
  return group;
}

function consent() {
  fireEvent.click(screen.getByRole("checkbox", { name: /다른 사용자에게 제공하는 피부 상태별 비교 추천 통계에 사용하는 데 동의/ }));
}

beforeEach(() => {
  jest.resetAllMocks();
  isProductExperienceAvailable.mockResolvedValue(true);
});

test("guest recheck keeps the existing flow and does not collect usage answers", () => {
  const save = recheck(null);
  expect(screen.queryByText(experienceLabel)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  expect(save).toHaveBeenCalledTimes(1);
  expect(saveProductExperiences).not.toHaveBeenCalled();
  expect(isProductExperienceAvailable).not.toHaveBeenCalled();
});

test("a missing cloud migration leaves the recheck usable", async () => {
  let finishAvailability;
  isProductExperienceAvailable.mockReturnValue(new Promise(resolve => { finishAvailability = resolve; }));
  const save = recheck();
  await act(async () => finishAvailability(false));
  expect(screen.queryByText(experienceLabel)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  expect(save).toHaveBeenCalledTimes(1);
  expect(saveProductExperiences).not.toHaveBeenCalled();
});

test("saves only selected and rated products together, with cleanser-specific questions", async () => {
  saveProductExperiences.mockResolvedValue(true);
  const save = await openExperience();
  const wash = selectProduct(cleanser);
  const leaveOn = selectProduct(cream);
  expect(experienceGroup(serum).queryByLabelText("어디에서 구매했나요?")).not.toBeInTheDocument();
  expect(leaveOn.queryByLabelText(/피부가 당겼나요/)).not.toBeInTheDocument();
  expect(wash.getByRole("link", { name: "공식 제품 정보" })).toHaveAttribute("href", cleanser.officialUrl);
  expect(leaveOn.queryByRole("option", { name: /공식 링크에서 구매/ })).not.toBeInTheDocument();
  fireEvent.change(wash.getByLabelText("어디에서 구매했나요?"), { target: { value: "coupang" } });
  fireEvent.change(wash.getByLabelText(/피부가 당겼나요/), { target: { value: "1" } });
  fireEvent.change(leaveOn.getByLabelText(/피부가 촉촉하게/), { target: { value: "-1" } });
  consent();
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  expect(saveProductExperiences).toHaveBeenCalledWith("user-a", [
    { product: cleanser, answer: expect.objectContaining({ purchaseSource: "coupang", tightness: "1" }) },
    { product: cream, answer: expect.objectContaining({ moisturizingFeel: "-1", tightness: "" }) },
  ], existingProfile);
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
});

test("newly selected products require renewed batch consent", async () => {
  const save = await openExperience();
  const group = selectProduct(cleanser);
  fireEvent.change(group.getByLabelText(/가볍게 느껴졌나요/), { target: { value: "1" } });
  consent();
  selectProduct(cream);
  expect(screen.getByRole("checkbox", { name: /다른 사용자에게 제공하는 피부 상태별 비교 추천 통계에 사용하는 데 동의/ })).not.toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  expect(save).toHaveBeenCalledTimes(1);
  expect(saveProductExperiences).not.toHaveBeenCalled();
});

test("an optional save failure offers a route to finish the recheck", async () => {
  saveProductExperiences.mockResolvedValue(false);
  const save = await openExperience();
  const group = selectProduct(cleanser);
  fireEvent.change(group.getByLabelText(/가볍게 느껴졌나요/), { target: { value: "1" } });
  consent();
  fireEvent.click(screen.getByRole("button", { name: nextLabel }));
  const skip = await screen.findByRole("button", { name: "사용감 건너뛰고 재검사 저장" });
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(skip);
  expect(save).toHaveBeenCalledTimes(1);
});

test("the account can withdraw its experience responses", async () => {
  withdrawProductExperiences.mockResolvedValue(true);
  await openExperience();
  selectProduct(cleanser);
  fireEvent.click(screen.getByRole("button", { name: "이전에 보낸 사용감 답변 모두 철회하기" }));
  expect(withdrawProductExperiences).toHaveBeenCalledWith("user-a");
  expect(await screen.findByText("이전에 보낸 사용감 답변을 철회했어요.")).toBeInTheDocument();
  expect(experienceGroup(cleanser).getByRole("checkbox")).not.toBeChecked();
});

test("uses canonical routine products and prior actual-use answers without importing manual names", () => {
  const products = getRecheckExperienceProducts(
    [{ id: 56 }, { id: 56 }, { id: 68 }, makeManualRoutineEntry("직접 입력한 크림", "moisturizer")],
    [{ product: { id: 56 } }, { product: { id: 68 } }, { product: { id: 14 } }],
    { 56: { status: "stopped" }, 68: { status: "never_used" }, 14: { status: "occasional" } },
  );
  expect(products.map(product => product.id)).toEqual(["56", "14"]);
  expect(products[0]).toMatchObject({ category: "cleanser", volume: "150ml", officialUrl: expect.stringContaining("68370") });
});

test("explicit neutral is saved while unanswered remains optional", async () => {
  saveProductExperiences.mockResolvedValue(true);
  const save=await openExperience();
  const group=selectProduct(cleanser);
  fireEvent.change(group.getByLabelText(/가볍게 느껴졌나요/),{target:{value:"0"}});
  consent();
  fireEvent.click(screen.getByRole("button",{name:nextLabel}));
  expect(saveProductExperiences).toHaveBeenCalledWith("user-a",[
    {product:cleanser,answer:expect.objectContaining({lightweight:"0",moisturizingFeel:"",tightness:""})}
  ],existingProfile);
  await waitFor(()=>expect(save).toHaveBeenCalledTimes(1));
});
