import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import App from "./App";
import { skinSurveyQuestions } from "./data/skinSurvey";
import { feedbackQuestions } from "./data/feedbackQuestions";
import * as issueQuestions from "./data/skinIssueQuestions";
import { getVisibleSymptomQuestions } from "./data/symptomQuestions";
import { SAVED_SURVEY_KEY, JOURNEY_HISTORY_KEY } from "./data/storageKeys";
import { getProductById } from "./utils/productCatalog";

const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
function openExistingEntry(name) {
  // The former full-survey accordion is gone. Keep coverage of existing journey
  // flows through the quick shelf and the no-record recheck fallback.
  if (name.test("피부타입 알고 있어요")) {
    click(/피부타입별 화장품/);
    click(/수부지·복합성/);
    click("이 루틴으로 기록하기");
  } else click("증상 변화·악화 재설문");
}
const history = () => JSON.parse(localStorage.getItem(JOURNEY_HISTORY_KEY) || "[]").filter(record => !record.assessmentOnly);

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/");
});

function completeSymptomCheck(overrides = {}, { continueFlow = true } = {}) {
  const values = { concern: "none", breathing: "no", eyeWarning: "no", eruption: "no", change: "stable", surface: "intact", barrier: "none", habit: "observe", area: "face", form: "mixed", comedones: "yes", uniform: "no", itch: "none", follicular: "no", shaving: "no", pain: "none", duration: "under_week", recentProduct: "none", ...overrides };
  for (const question of getVisibleSymptomQuestions(values)) {
    expect(screen.getByRole("heading", { name: question.q })).toBeInTheDocument();
    click(question.options.find(option => option.value === values[question.id]).label);
    const next = screen.queryByRole("button", { name: "다음", exact: true });
    if (next) fireEvent.click(next);
    else {
      const finish = screen.queryByRole("button", { name: "내 피부 관리 보기", exact: true });
      if (finish) fireEvent.click(finish);
    }
  }
  if (continueFlow) click("피부 관리 설문·기록 이어가기");
}

function completeSurvey() {
  if (screen.queryByRole("heading", { name: "지금 피부 상태부터 확인할게요" })) completeSymptomCheck();
  for (const question of skinSurveyQuestions) {
    expect(
      screen.getByRole("heading", { name: question.question }),
    ).toBeInTheDocument();
    click(question.options[question.options.length - 1].label);
    click(
      question === skinSurveyQuestions[skinSurveyQuestions.length - 1]
        ? "피부 고민 선택"
        : "다음",
    );
  }
}

function completeFeedback({ usageDetails = false } = {}) {
  screen
    .getAllByRole("button", { name: "꾸준히 사용함", exact: true })
    .forEach((button) => fireEvent.click(button));
  if (usageDetails) {
    for (const [label, value] of [
      ["실제 사용한 날 수", "14"], ["사용 빈도", "daily"],
      ["권장량과 비교한 사용량", "recommended"], ["사용 중 쉬거나 중단했나요?", "false"],
      ["사용할 때 따가움·붉어짐이 있었나요?", "false"], ["안내한 사용법대로 사용했나요?", "true"],
    ]) {
      screen.getAllByLabelText(label).forEach((input) => fireEvent.change(input, { target: { value } }));
    }
  }
  for (const question of feedbackQuestions) {
    const option = usageDetails && question.id === "usageDuration" ? question.options[2] : question.options[0];
    screen
      .getAllByRole("button", { name: option.label, exact: true })
      .forEach((button) => fireEvent.click(button));
  }
  click("피부 상태 다시 확인하기");
  for (const question of skinSurveyQuestions) {
    const label = question.options[question.options.length - 1].label;
    screen
      .getAllByRole("button", { name: label, exact: true })
      .forEach((button) => fireEvent.click(button));
  }
  click("변화 저장하고 다음 추천 보기");
}

test("quick recommendation survives reload and saves two feedback rounds in the same journey", () => {
  const { unmount } = render(<App />);
  openExistingEntry(/피부타입 알고 있어요/);
  completeSymptomCheck();
  click(/지성 \/ 번들거림/);
  expect(screen.getByText("8단계")).toBeInTheDocument();
  const reasonSummary = screen.getByText("이 루틴을 추천한 이유", { selector: "summary" });
  const reason = screen.getByText(/유분과 피지 관리가 필요한 상태라/);
  expect(reason).not.toBeVisible();
  expect(screen.getByRole("heading", { name: "추천 루틴" })).toBeVisible();
  fireEvent.click(reasonSummary);
  expect(reason).toBeVisible();
  fireEvent.click(reasonSummary);
  expect(reason).not.toBeVisible();
  click("이 루틴으로 시작하기");
  expect(history()).toHaveLength(1);
  const initial = history()[0];
  expect(initial.source).toBe("quick");
  expect(initial.result.hydrationLevel).toBe(8);
  expect(initial.productUsagePlan).toHaveLength(5);
  expect(getProductById(initial.routine.sunscreen)).toMatchObject({ category: "sunscreen" });
  expect(initial.journeySchemaVersion).toBe(3);
  expect(initial.skinMeasurement.values.dryness).toBeNull();
  expect(
    screen.getByRole("button", { name: "피부 상태 다시 확인하기" }),
  ).toBeDisabled();
  unmount();
  render(<App />);
  click("첫 체크하기");
  completeSymptomCheck();
  completeFeedback({ usageDetails: true });
  expect(history()).toHaveLength(2);
  expect(history()[1].journeyId).toBe(initial.journeyId);
  expect(history()[1].outcome.followUpSkinState).toBeTruthy();
  expect(history()[1].evaluatedRoutine).toEqual(initial.routine);
  expect(history()[1].outcome.skinComparison.comparableAxisCount).toBe(0);
  expect(history()[1].dataReliability.level).toBe("low");
  expect(history()[1].actualProductUsage[0].actualUsage).toMatchObject({ durationDays: 14, frequency: "daily", usedAsDirected: true });
  expect(history()[1].followUpSurveyAnswers).toBeTruthy();
  expect(screen.queryByText(/비교할 이전 8축 측정이 없어요/)).not.toBeInTheDocument();
  const firstFeedbackId = history()[1].id;
  click("피드백 다시 선택");
  completeFeedback({ usageDetails: true });
  expect(history()).toHaveLength(2);
  expect(history()[1].id).toBe(firstFeedbackId);
  expect(history()[1].evaluatedRecordId).toBe(initial.id);
  expect(history()[1].evaluatedRoutine).toEqual(initial.routine);
  click("처음부터 다시");
  click("2차 체크하기");
  completeSymptomCheck();
  completeFeedback({ usageDetails: true });
  expect(history()).toHaveLength(3);
  expect(new Set(history().map((record) => record.journeyId)).size).toBe(1);
  expect(history()[2].outcome.skinComparison).toMatchObject({ baselineRecordId: firstFeedbackId, complete: true });
  expect(history()[2].dataReliability).toMatchObject({ level: "high", productAttributionReady: false });
  click("처음부터 다시");
  click("변화 기록 보기");
  expect(
    screen.getByRole("heading", { name: "내 피부 변화" }),
  ).toBeInTheDocument();
  expect(screen.getByText(/비교할 이전 8축 측정이 없어요/)).toBeInTheDocument();
});

test("survey answers gate progression and a saved result can be reopened", () => {
  const { unmount } = render(<App />);
  openExistingEntry(/처음이라 설문으로 시작할래요/);
  expect(screen.getByRole("button", { name: "다음" })).toBeDisabled();
  completeSurvey();
  click(/특별한 고민 없음/);
  click("다음");
  expect(history()).toHaveLength(1);
  expect(JSON.parse(localStorage.getItem(SAVED_SURVEY_KEY)).mainConcern).toBe(
    "none",
  );
  unmount();
  render(<App />);
  click("최근 결과 다시 보기");
  completeSymptomCheck();
  expect(
    screen.getByRole("heading", { name: "추천 루틴" }),
  ).toBeInTheDocument();
  click("재검사 시작");
  completeSymptomCheck();
  completeFeedback({ usageDetails: true });
  expect(history()[1].journeyId).toBe(history()[0].journeyId);
  expect(history()[1].outcome.skinComparison).toMatchObject({ complete: true, baselineRecordId: history()[0].id });
  expect(screen.queryByRole("heading", { name: "Before / After · 피부 상태 8축" })).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "다음 단계 기본 루틴" })).toBeVisible();
  click("처음부터 다시"); click("내 피부 변화 보기");
  expect(screen.getByRole("heading", { name: "Before / After · 피부 상태 8축" })).toBeInTheDocument();
  expect(screen.getByText("기록 충분")).toBeInTheDocument();
  expect(screen.getByRole("table", { hidden: true })).not.toBeVisible();
});

const concerns = [
  ["inflammatory_acne", issueQuestions.inflammatoryAcneQuestions],
  ["closed_comedones", issueQuestions.closedComedoneQuestions],
  ["blackhead_sebum", issueQuestions.blackheadSebumQuestions],
  ["dehydration", issueQuestions.dehydrationQuestions],
  ["sensitivity_redness", issueQuestions.sensitivityRednessQuestions],
  ["oiliness", issueQuestions.oilinessQuestions],
];

test.each(concerns)(
  "%s follow-up questions reach the guide and save the selected concern",
  (concernId, questions) => {
    render(<App />);
    openExistingEntry(/처음이라 설문으로 시작할래요/);
    completeSurvey();
    const concern = issueQuestions.skinConcernOptions.find(
      (item) => item.id === concernId,
    );
    click(`${concern.label} ${concern.desc}`);
    click("다음");
    for (let i = 0; i < questions.length; i++) {
      const current = questions.find((question) =>
        screen.queryByRole("heading", { name: question.q }),
      );
      if (!current) break;
      click(current.options[0].label);
      const next = screen.queryByRole("button", { name: "다음", exact: true });
      if (next) fireEvent.click(next);
      else {
        click("분석 결과 보기");
        break;
      }
    }
    expect(history()).toHaveLength(1);
    expect(history()[0].mainConcern).toBe(concernId);
    expect(
      screen.getByRole("heading", { name: "추천 루틴" }),
    ).toBeInTheDocument();
    cleanup();
  },
);

test("browser popstate restores the prior screen", () => {
  render(<App />);
  openExistingEntry(/피부타입 알고 있어요/);
  fireEvent(
    window,
    new PopStateEvent("popstate", { state: { step: "start" } }),
  );
  expect(
    screen.getByRole("button", { name: "증상부터 자세히 확인하기" }),
  ).toBeInTheDocument();
});

test("a failed device write keeps the user on the current routine instead of creating an unsaved journey", () => {
  render(<App />);
  openExistingEntry(/피부타입 알고 있어요/);
  completeSymptomCheck();
  const beforeFailure = history();
  const disk = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  try {
    click("이 루틴으로 시작하기");
    expect(screen.getByRole("button", { name: "이 루틴으로 시작하기" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("저장하지 못했어요");
    expect(history()).toEqual(beforeFailure);
  } finally { disk.mockRestore(); log.mockRestore(); }
});

test("urgent symptoms stop immediately, persist independently and cannot expose products through browser back", () => {
  render(<App />);
  openExistingEntry(/피부타입 알고 있어요/);
  click("갑자기 붓거나 두드러기가 났어요");
  expect(screen.getByRole("alert")).toHaveTextContent("119");
  expect(screen.queryByRole("button", { name: "피부 관리 설문·기록 이어가기" })).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "추천 루틴" })).not.toBeInTheDocument();
  const records = JSON.parse(localStorage.getItem(JOURNEY_HISTORY_KEY));
  expect(records[0]).toMatchObject({ assessmentOnly: true, source: "symptom_check", symptomAssessment: { urgency: "urgent" } });
  expect(records[0]).not.toHaveProperty("skinMeasurement");
  fireEvent(window, new PopStateEvent("popstate", { state: { step: "quickRecommend" } }));
  expect(screen.getByRole("heading", { name: "지금은 새 제품 추천보다 상태 확인이 먼저예요" })).toBeInTheDocument();
});

test("overlapping breakout patterns save skin and product observations without automatic medication switching", () => {
  const { unmount } = render(<App />);
  click("증상 변화·악화 재설문");
  completeSymptomCheck({ concern: "breakouts", area: "trunk", form: "pustules", comedones: "no", uniform: "yes", itch: "strong", follicular: "yes", change: "worse", habit: "products", recentProduct: "active" }, { continueFlow: false });
  expect(screen.getByRole("heading", { name: "오늘 해볼 피부 관리" })).toBeInTheDocument();
  expect(screen.getByText("답변에서 확인한 피부 특징")).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: /모낭염 가능성/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "피부 관리 설문·기록 이어가기" })).not.toBeInTheDocument();
  expect(screen.getByText(/처음 바른 날, 피부가 불편해진 날/)).toBeInTheDocument();
  const records = JSON.parse(localStorage.getItem(JOURNEY_HISTORY_KEY));
  expect(records).toHaveLength(1);
  expect(records[0].symptomAssessment.answers).toMatchObject({ recentProduct: "active", habit: "products" });
  unmount();
  render(<App />);
  click("지난 증상 확인 기록");
  expect(screen.getByText(/지난번에 저장한 확인 결과/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "피부 관리 설문·기록 이어가기" })).not.toBeInTheDocument();
});

test("worsening reported during feedback triggers a fresh symptom check before any next routine", () => {
  render(<App />);
  openExistingEntry(/피부타입 알고 있어요/);
  completeSymptomCheck();
  click("이 루틴으로 시작하기");
  screen.getAllByRole("button", { name: "꾸준히 사용함", exact: true }).forEach(button => fireEvent.click(button));
  for (const question of feedbackQuestions) {
    const option = question.id === "trouble" ? question.options[3] : question.options[0];
    screen.getAllByRole("button", { name: option.label, exact: true }).forEach(button => fireEvent.click(button));
  }
  click("원래 있던 트러블이 더 심해졌어요");
  click("피부 상태 다시 확인하기");
  expect(screen.getByRole("heading", { name: "지금 피부 상태부터 확인할게요" })).toBeInTheDocument();
  completeSymptomCheck({ concern: "sensitive", change: "worse" }, { continueFlow: false });
  expect(screen.getByRole("heading", { name: "새 제품보다 악화·자극 원인 확인이 먼저예요" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "다음 단계 기본 루틴" })).not.toBeInTheDocument();
});

const guidedBreakoutBase = {
  concern: "breakouts", change: "stable", surface: "intact", basicRoutine: "both",
  barrier: "none", duration: "under_week", area: "chin", form: "mixed",
  comedones: "yes", itch: "none", follicular: "no", shaving: "no", pain: "none",
  recentProduct: "none", currentActives: "no", facialRedness: "no", secondaryConcerns: ["none"],
};

function answerGuidedCheck(overrides, { hydration = false, recheck = false } = {}) {
  if (!recheck) click("증상부터 자세히 확인하기");
  const answers = { ...guidedBreakoutBase, ...overrides };
  const questions = getVisibleSymptomQuestions(answers, { guided: true });
  for (const [index, question] of questions.entries()) {
    if (recheck && index === 0) continue;
    expect(screen.getByRole("heading", { name: question.q })).toBeVisible();
    const picked = question.multiple ? answers[question.id] : [answers[question.id]];
    for (const value of picked) {
      const label = question.options.find(option => option.value === value).label;
      const button = screen.getByRole("button", { name: label });
      if (!question.multiple || button.getAttribute("aria-pressed") !== "true") fireEvent.click(button);
    }
    if (index < questions.length - 1 || hydration) click("다음");
  }
}

test("mixed chin acne clues can surface a pharmacy candidate while keeping a comfortable basic routine", () => {
  render(<App />);
  answerGuidedCheck({});
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "턱의 작은 붉은 뾰루지에만 애크논크림을 써볼 수 있어요." })).toBeVisible();
  expect(screen.getByText("잘 맞던 세안제와 보습제는 유지해요.")).toBeVisible();
  expect(screen.getByRole("heading", { name: "애크논크림" })).toBeVisible();
  expect(screen.getByRole("img", { name: "애크논크림 제품 포장" })).toBeVisible();
  fireEvent.click(screen.getByText("성분·사용 전 주의사항", { selector: "summary" }));
  expect(screen.getByText(/임신 3기에는 사용하지 마세요/)).toBeVisible();
  expect(screen.getByRole("link", { name: "식약처 허가사항 보기" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "보습제 후보 한 가지" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "피부 관리 설문·기록 이어가기" })).not.toBeInTheDocument();
});

test("guided check asks about hydration for tightness and suggests only one basic moisturizer", () => {
  render(<App />);
  answerGuidedCheck({ basicRoutine: "cleanser", barrier: "dry" }, { hydration: true });
  expect(screen.getByRole("heading", { name: "오후가 되면 피부가 보통 어떤가요?" })).toBeVisible();
  click("건조하고 당기는 느낌이 이어져요");
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "세안 후 보습제 한 가지만 먼저 써봐요." })).toBeVisible();
  expect(screen.getByRole("heading", { name: "보습제 후보 한 가지" })).toBeVisible();
  expect(screen.getAllByRole("img")).toHaveLength(1);
  expect(screen.getByText(/추정 수분감 3단계/)).not.toBeVisible();
  fireEvent.click(screen.getByText("왜 이렇게 안내했나요?", { selector: "summary" }));
  expect(screen.getByText(/추정 수분감 3단계/)).toBeVisible();
  expect(screen.getByText(/땀을 흘린 뒤에는 순하게 씻고, 돌기는 짜지 않아요/)).toBeVisible();
  expect(history()).toHaveLength(0);
});

test("guided check prioritizes repeated stinging and does not offer new products", () => {
  render(<App />);
  answerGuidedCheck({ barrier: "stinging" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "새 제품보다 악화·자극 원인 확인이 먼저예요" })).toBeVisible();
  expect(screen.getByText(/편안했던 세안·보습만 유지해요/)).toBeVisible();
  expect(screen.queryByRole("heading", { name: "보습제 후보 한 가지" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "피부 관리 설문·기록 이어가기" })).not.toBeInTheDocument();
});

test("blackhead guidance offers one cosmetic at a time and a separate pharmacy discussion option", () => {
  render(<App />);
  answerGuidedCheck({ concern: "blackheads", blackheadPattern: "dark", currentActives: "no" });
  click("내 피부 관리 보기");
  expect(screen.getByText("코스알엑스 살리실산 데일리 젠틀 클렌저")).toBeVisible();
  expect(screen.getByText("잘 맞던 세안제와 보습제는 유지해요.")).toBeVisible();
  expect(screen.getByText("코스알엑스 BHA 블랙헤드 파워 리퀴드")).not.toBeVisible();
  fireEvent.click(screen.getByText("토너·리퀴드 대안 보기", { selector: "summary" }));
  expect(screen.getByText("코스알엑스 BHA 블랙헤드 파워 리퀴드")).toBeVisible();
  expect(screen.getByRole("heading", { name: "클리어틴외용액 2%" })).toBeVisible();
});

test.each([
  { blackheadPattern: "dark", currentActives: "yes" },
  { blackheadPattern: "even" },
  { blackheadPattern: "dark", barrier: "stinging" },
])("blackhead check avoids adding exfoliants or OTC products for %j", overrides => {
  render(<App />);
  answerGuidedCheck({ concern: "blackheads", ...overrides });
  click("내 피부 관리 보기");
  expect(screen.queryByText("코스알엑스 살리실산 데일리 젠틀 클렌저")).not.toBeInTheDocument();
  expect(screen.queryByText(/클리어틴외용액/)).not.toBeInTheDocument();
});

test("mild acne-like bumps and folliculitis-like bumps do not get the same pharmacy advice", () => {
  render(<App />);
  answerGuidedCheck({ form: "papules", currentActives: "no" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "애크논크림" })).toBeVisible();
  click("시작 화면으로");
  answerGuidedCheck({ form: "pustules", comedones: "no", follicular: "yes" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "고름 돌기에는 깨끗한 온찜질부터 해봐요" })).toBeVisible();
  expect(screen.getByText(/깨끗한 수건을 따뜻한 물에 적셔/)).toBeVisible();
  expect(screen.queryByText(/약국 일반의약품 후보/)).not.toBeInTheDocument();
});

test.each([
  ["건조하고 당기는 느낌이 이어져요", /라운드랩 약콩 판테놀 크림/],
  ["번들거림이 더 신경 쓰여요", /퓨리토 오트 인 카밍 젤 크림|일리윤 세라마이드 아토 수딩 젤/],
])("beginner check offers four basic slots matched to %s", (afternoon, cream) => {
  render(<App />);
  answerGuidedCheck({ concern: "none", basicRoutine: "neither" }, { hydration: true });
  click(afternoon);
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "피부에 맞는 기초 제품 네 가지" })).toBeVisible();
  expect(screen.getAllByRole("img")).toHaveLength(4);
  expect(screen.getByRole("img", { name: cream })).toBeVisible();
  expect(screen.getAllByText("선택", { exact: true })).toHaveLength(2);
  expect(screen.queryByText(/약국 일반의약품 후보/)).not.toBeInTheDocument();
});

test("wrinkle care keeps a well-tolerated sunscreen instead of adding another one", () => {
  render(<App />);
  answerGuidedCheck({ concern: "wrinkles", usesSunscreen: "yes" });
  click("내 피부 관리 보기");
  expect(screen.getByText("잘 맞던 선크림과 기초 관리는 유지해요.")).toBeVisible();
  expect(screen.queryByText("라운드랩 자작나무 수분 선크림")).not.toBeInTheDocument();
});

test.each([
  [{ concern: "oily", usesToner: "no" }, "이즈앤트리 그린티 프레쉬 토너"],
  [{ concern: "sensitive", sensitiveCare: "comfortable_no_serum" }, "스킨1004 마다가스카르 센텔라 앰플"],
  [{ concern: "wrinkles", usesSunscreen: "no" }, "라운드랩 자작나무 수분 선크림"],
])("guided care suggests a missing optional product for %j", (answers, name) => {
  render(<App />);
  answerGuidedCheck(answers);
  click("내 피부 관리 보기");
  // Assert the recommendation label, not the duplicate text in a missing-photo fallback.
  expect(screen.getByText(name, { selector: "p.font-semibold" })).toBeVisible();
});

test("an irritated beginner does not get a four-product starter routine", () => {
  render(<App />);
  answerGuidedCheck({ concern: "sensitive", basicRoutine: "neither", sensitiveCare: "irritated" });
  click("내 피부 관리 보기");
  expect(screen.getByText("피부 반응이 확인될 때까지 새 제품을 추가하지 않아요.")).toBeVisible();
  expect(screen.queryByRole("heading", { name: "피부에 맞는 기초 제품 네 가지" })).not.toBeInTheDocument();
});


test("overlapping breakout signs stay separate and do not unlock an OTC option", () => {
  render(<App />);
  answerGuidedCheck({ follicular: "yes" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "서로 다른 트러블 단서가 함께 보여요" })).toBeVisible();
  expect(screen.queryByText(/약국 일반의약품 후보/)).not.toBeInTheDocument();
  const compare = screen.getByText("비슷한 트러블 양상 비교하기", { selector: "summary" });
  expect(screen.getByText("말라세지아 모낭염과 비슷한 양상")).not.toBeVisible();
  fireEvent.click(compare);
  expect(screen.getByText("말라세지아 모낭염과 비슷한 양상")).toBeVisible();
});

test("itchy uniform bumps get a distinct clue without an antifungal suggestion", () => {
  render(<App />);
  answerGuidedCheck({ area: "trunk", form: "papules", comedones: "no", itch: "strong", uniform: "yes" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "땀에 젖은 옷을 갈아입고 돌기 부위를 씻어 말려요" })).toBeVisible();
  expect(screen.getByText(/헐렁한 옷을 입어요/)).toBeVisible();
  expect(screen.queryByText(/니조랄|약국 일반의약품 후보/)).not.toBeInTheDocument();
});


test("chin breakout does not add a second active and tells the user what to review", () => {
  render(<App />);
  answerGuidedCheck({ currentActives: "yes" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "턱이나 얼굴의 돌기 위에 스크럽을 쓰지 않아요." })).toBeVisible();
  expect(screen.getByText(/같은 부위에 쓰는 여드름약이나 각질 제품은 새로 겹치지 않아요/)).toBeVisible();
  expect(screen.queryByRole("heading", { name: "애크논크림" })).not.toBeInTheDocument();
});

test("an unclear breakout offers a concrete action without using an acne treatment as a guess", () => {
  render(<App />);
  answerGuidedCheck({ form: "pustules", comedones: "no" });
  click("내 피부 관리 보기");
  expect(screen.getByText(/돌기 위에 쓰는 스크럽·필링부터 쉬어요/)).toBeVisible();
  expect(screen.queryByText(/약국 일반의약품 후보/)).not.toBeInTheDocument();
});


test("a saved OTC result can start a focused recheck without suggesting the same medicine again", () => {
  const { unmount } = render(<App />);
  answerGuidedCheck({});
  click("내 피부 관리 보기");
  unmount();
  render(<App />);
  click("지난 증상 확인 기록");
  click("그대로예요");
  expect(screen.getByText(/좋아지지 않았다면 사용을 중단해요/)).toBeVisible();
  click("달라진 피부 다시 확인하기");
  answerGuidedCheck({}, { recheck: true });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "이번에는 새 여드름약을 더하지 않아요." })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "애크논크림" })).not.toBeInTheDocument();
});

test("a recently changed cosmetic prompts a concrete review before another product", () => {
  render(<App />);
  answerGuidedCheck({ concern: "dry", barrier: "dry", recentProduct: "moisturizer" });
  click("내 피부 관리 보기");
  expect(screen.getByText(/피부가 불편해진 날을 적어요/)).toBeVisible();
  expect(screen.getByText(/잘 맞던 세안제·보습제는 유지하고/)).toBeVisible();
  expect(screen.queryByRole("heading", { name: "보습제 후보 한 가지" })).not.toBeInTheDocument();
});


test("facial flushing and acne-like bumps get a gentle facial action with prescription details separated", () => {
  render(<App />);
  answerGuidedCheck({ area: "face", form: "papules", comedones: "no", facialRedness: "yes" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "붉은 볼·코에는 스크럽을 쉬고 손끝으로 가볍게 씻어요" })).toBeVisible();
  expect(screen.queryByText("약국 일반의약품 후보")).not.toBeInTheDocument();
  fireEvent.click(screen.getByText("원인이 확인되면 쓰는 치료", { selector: "summary" }));
  expect(screen.getAllByText(/성인 주사의 염증성 돌기에 허가된 처방약/).some(node => node.matches("details[open] *"))).toBe(true);
});

test("an uncertain topical product answer can be corrected without repeating the survey", () => {
  render(<App />);
  answerGuidedCheck({ currentActives: "unknown" });
  click("내 피부 관리 보기");
  click("이 답변만 다시 선택하기");
  expect(screen.getByRole("heading", { name: /트러블 부위에 여드름약/ })).toBeVisible();
  click("쓰지 않아요");
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "턱의 작은 붉은 뾰루지에만 애크논크림을 써볼 수 있어요." })).toBeVisible();
});


test("stable breakout, mild tightness and marks are managed together without adding exfoliants", () => {
  render(<App />);
  answerGuidedCheck({ barrier: "dry", secondaryConcerns: ["marks", "blackheads"] });
  click("내 피부 관리 보기");
  expect(screen.getByText("작은 붉은 뾰루지 관리와 보습을 함께")).toBeVisible();
  expect(screen.getByRole("heading", { name: "애크논크림" })).toBeVisible();
  expect(screen.getByText(/SPF 30 이상/)).toBeVisible();
  expect(screen.getByText(/블랙헤드용 각질 제거/)).toBeVisible();
  expect(screen.queryByRole("heading", { name: "클리어틴외용액 2%" })).not.toBeInTheDocument();
});

test("stinging takes priority and holds a new acne treatment while marks get a compatible step", () => {
  render(<App />);
  answerGuidedCheck({ barrier: "stinging", secondaryConcerns: ["marks"] });
  click("내 피부 관리 보기");
  expect(screen.getByText("따가움·당김을 먼저 줄이고 피부 상태 확인")).toBeVisible();
  expect(screen.getByText(/새 여드름약·각질 제품 추가/)).toBeVisible();
  expect(screen.getByText(/SPF 30 이상/)).toBeVisible();
  expect(screen.queryByRole("heading", { name: "애크논크림" })).not.toBeInTheDocument();
});

test("selecting active pimples alongside brown marks asks about the pimples and prioritizes them", () => {
  render(<App />);
  answerGuidedCheck({ concern: "marks", secondaryConcerns: ["breakouts", "oily"] });
  click("내 피부 관리 보기");
  expect(screen.getByText(/갈색 자국도 함께 관리하되/)).toBeVisible();
  expect(screen.getByRole("heading", { name: "애크논크림" })).toBeVisible();
  expect(screen.getByText(/번들거리는 곳만 기름종이/)).toBeVisible();
});

test("non-inflamed closed bumps have their own answer and a localized treatment option", () => {
  render(<App />);
  answerGuidedCheck({ form: "closed" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "붉지 않은 좁쌀에는 살리실산 제품 하나를 써볼 수 있어요." })).toBeVisible();
  expect(screen.getByRole("heading", { name: "클리어틴외용액 2%" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "애크논크림" })).not.toBeInTheDocument();
});

test("pustules with comedones explain what to ask about without recommending a spot medicine", () => {
  render(<App />);
  answerGuidedCheck({ form: "pustules", follicular: "no" });
  click("내 피부 관리 보기");
  expect(screen.getByText(/막힌 피지와 고름 뾰루지가 함께 난다/)).toBeVisible();
  expect(screen.getByText("어떤 치료를 확인하면 되나요?")).toBeVisible();
  expect(screen.queryByText("약국 일반의약품 후보")).not.toBeInTheDocument();
});

test("a deep localized nose bump asks about the medicine and duration then avoids automatic switching", () => {
  render(<App />);
  answerGuidedCheck({ area: "nose_skin", noseExtent: "local", form: "deep", pain: "mild",
    noseMedication: "patima", noseMedicationDuration: "few_days", noseMedicationResponse: "unchanged" });
  click("내 피부 관리 보기");
  expect(screen.getByRole("heading", { name: "파티마겔을 며칠 쓴 것만으로 약을 바꾸지 않아요" })).toBeVisible();
  expect(screen.getByText(/사용 1~3일만으로는/)).toBeVisible();
  expect(screen.queryByRole("heading", { name: "애크논크림" })).not.toBeInTheDocument();
});
