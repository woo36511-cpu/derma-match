import { pricePreferenceQuestion } from "./data/pricePreference";
import { getMakeupCleansingQuestions, makeupUseQuestion } from "./data/makeupCleansingSurvey";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import App from "./App";
import { CombinationMoisturizerGuide, HydrationComparison, SimpleCareScreen } from "./screens/SimpleCareScreen";
import { getAdaptiveObservationQuestions as getObservationQuestions, adaptiveObservationQuestions as observationQuestions, adaptiveSupportQuestions, ADAPTIVE_MEASUREMENT_VERSION as OBSERVATION_MEASUREMENT_VERSION } from "./data/adaptiveObservationSurvey";
import { observationQuestions as previousObservationQuestions, OBSERVATION_SURVEY_VERSION } from "./data/observationSurvey";
import { analyzeObservationSurvey } from "./utils/analyzeObservationSurvey";
import { skinSurveyQuestions } from "./data/skinSurvey";
import { getSimpleCareQuestions } from "./data/simpleCare";
import { analyzeSkinSurvey } from "./utils/analyzeSkinSurvey";
import { feedbackQuestions } from "./data/feedbackQuestions";
import { getVisibleSymptomQuestions } from "./data/symptomQuestions";
import { buildSimpleSkinRecord } from "./utils/simpleSkinRecord";
import { buildSimpleCarePlan } from "./utils/simpleCarePlan";
import { buildDynamicRoutine } from "./utils/routineRecommendation";
import { getCosmeticQuestions } from "./data/cosmeticAddOns";
import { getCosmeticObservationConfig } from "./data/productObservationGoals";
import { COMFORT_QUESTION, OBSERVATION_KINDS } from "./utils/moisturizerObservation";
import { JOURNEY_HISTORY_KEY } from "./data/storageKeys";
import { getReviewedRoutineProduct, makeManualRoutineEntry } from "./utils/currentRoutineReview";

import { products } from "./data/products";

test("shows a single moisturizer approach for oily T-zone and dry cheeks", () => {
  const product = products.find(item => item.category === "cream");
  const profile = drynessTiming => ({ observationAssessment: { resolvedObservations: {
    observedOil: "tzone", drynessArea: "cheeks", drynessTiming,
  } } });
  const { rerender } = render(<CombinationMoisturizerGuide profile={profile("day")} product={product} />);
  expect(screen.getByText(/중간 보습감 기준/)).toBeVisible();
  expect(screen.getByText(/당김이 남는 곳에만 한 겹 더/)).toBeVisible();
  expect(screen.queryByText("볼만 계속 당기면")).not.toBeInTheDocument();
  rerender(<CombinationMoisturizerGuide profile={profile("persistent")} product={product} />);
  expect(screen.getByText("볼만 계속 당기면")).toBeVisible();
});

test("compares only the same skincare category using reviewed hydration scores", () => {
  const reviewed = products.map(product => getReviewedRoutineProduct({ id: product.id })?.catalog)
    .filter(product => product?.category === "cream");
  const [lighter] = [...reviewed].sort((a, b) => a.careProfile.hydrationSupport - b.careProfile.hydrationSupport);
  const richer = reviewed.find(product => product.careProfile.hydrationSupport > lighter.careProfile.hydrationSupport);
  const unknown = makeManualRoutineEntry("미검수 크림", "moisturizer");
  const toner = makeManualRoutineEntry("미검수 토너", "toner");
  const { rerender } = render(<HydrationComparison slot="cream" product={richer} entries={[{ id: lighter.id }, unknown, toner]} />);
  expect(screen.getByText("기존 제품보다 높음")).toBeVisible();
  expect(screen.getByText("비교 자료 부족")).toBeVisible();
  expect(screen.queryByText(toner.name)).not.toBeInTheDocument();
  rerender(<HydrationComparison slot="cream" product={lighter} entries={[{ id: richer.id }]} />);
  expect(screen.getByText("기존 제품보다 낮음")).toBeVisible();
  const similar = reviewed.find(product => product.id !== richer.id && product.careProfile.hydrationSupport === richer.careProfile.hydrationSupport);
  rerender(<HydrationComparison slot="cream" product={richer} entries={[{ id: similar.id }]} />);
  expect(screen.getByText("기존 제품과 비슷함")).toBeVisible();
});

const click = name => fireEvent.click(screen.getByRole("button", { name }));
const expectCollapsed = name => expect(screen.getByText(name, { selector: "summary" }).matches("details:not([open]) > summary")).toBe(true);
const records = () => JSON.parse(localStorage.getItem(JOURNEY_HISTORY_KEY) || "[]");
const values = Object.fromEntries(skinSurveyQuestions.map(q => [q.id, q.type === "multi" ? [q.options[0].label] : q.options[0].label]));
beforeEach(() => { localStorage.clear(); window.history.replaceState({}, "", "/"); });
function baseSurvey(overrides = {}, { setup, allowSurveyReview } = {}) {
  if (setup) {
    click(/지금 쓰는 화장품 찾기/);
    setup();
  }
  click("내 피부에 맞는 루틴 받기"); click("사진 없이 설문 시작");
  if (allowSurveyReview) {
    const checkbox = screen.getByRole("checkbox", { name: "설문 자료 수집·이용에 동의해요 (선택)" });
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
  }
  expect(screen.queryByRole("searchbox", { name: "브랜드나 제품명" })).not.toBeInTheDocument();
  const observed = { skinChange: "steady", observedOil: "tzone", routineOilTiming: overrides.observedOil ?? "tzone", routineDryTiming: "none", drynessArea: "none", moisturizerUse: "comfortable", reactionPattern: "none", washResponse: "comfortable", surfaceObservation: "normal", pricePreference: "any", ...overrides };
  const answers = Object.fromEntries([...observationQuestions, ...adaptiveSupportQuestions, pricePreferenceQuestion].map(q => [q.id, q.options.find(o => o.value === (observed[q.id] ?? "unknown"))?.label]));
  answers.makeupUse = makeupUseQuestion.options.find(option => option.value === (overrides.makeupUse ?? "none")).label;
  const [, makeupRemoval] = getMakeupCleansingQuestions(answers);
  if (makeupRemoval) answers.makeupRemoval = makeupRemoval.options.find(option => option.value === (overrides.makeupRemoval ?? "unknown")).label;
  const questions = getObservationQuestions(answers);
  for (const [index, question] of questions.entries()) {
    expect(screen.getByRole("heading", { name: question.question })).toBeInTheDocument();
    click(answers[question.id]);
    click(index === questions.length - 1 ? "추가 고민 선택" : "다음");
  }
}
function extraCare(input) {
  const answers = { breakoutExtent: "local", ...input };
  const questions = getSimpleCareQuestions(answers);
  for (const [index, q] of questions.entries()) {
    expect(screen.getByRole("heading", { name: q.q })).toBeInTheDocument();
    const picked = q.multiple ? answers.shapes ?? [answers.shape] : [answers[q.id]];
    for (const value of picked) fireEvent.click(screen.getByRole("button", { name: new RegExp(q.options.find(option => option.value === value).label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }));
    if (q.locations) for (const [shape, area] of Object.entries(answers.locations ?? {})) {
      fireEvent.change(screen.getByLabelText(q.options.find(option => option.value === shape).label + " 부위"), { target: { value: area } });
    }
    click(index === questions.length - 1 ? "기본 루틴과 추가 관리 보기" : "다음");
  }
}

test("the basic survey saves price preference and shows official-price guidance for that result", () => {
  render(<App />);
  baseSurvey({ pricePreference: "important" });
  extraCare({ concern: "none" });
  expect(records()[0].surveyAnswers.pricePreference).toBe("비싼 제품은 피하고 싶어요");
  expect(records()[0].surveyAnswers).not.toHaveProperty("makeupRemoval");
  expect(screen.getByText(/가격을 중요하게 선택했어요/)).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "피부타입별 기본 화장품" })).toBeInTheDocument();
});
test("comfortable makeup removal preserves the current cleanser without adding a remover", () => {
  render(<App />);
  baseSurvey({ makeupUse: "light", makeupRemoval: "keep" });
  extraCare({ concern: "none" });
  const makeup = screen.getByRole("region", { name: "지금 쓰는 클렌징 제품을 유지해요." });
  expect(within(makeup).queryByRole("article")).not.toBeInTheDocument();
  expect(records()[0].routine.cleanser).toBeNull();
});
test("point makeup residue presents just the dedicated product and reopens the same advice", () => {
  render(<App />);
  baseSurvey({ makeupUse: "both", makeupRemoval: "point" });
  extraCare({ concern: "none" });
  const regionName = "눈·입술에 남는 화장부터 지워요.";
  const region = screen.getByRole("region", { name: regionName });
  expect(within(region).getByRole("article", { name: "에뛰드 립 앤 아이 리무버" })).toBeVisible();
  expect(within(region).getAllByRole("article")).toHaveLength(1);
  expect(records()[0].routine.cleanser).toBeNull();
  cleanup(); render(<App />); click("최근 결과 다시 보기");
  expect(screen.getByRole("region", { name: regionName })).toBeVisible();
});
test("changing what makeup is used clears the previous removal answer", () => {
  render(<App />);
  baseSurvey({ makeupUse: "base", makeupRemoval: "face" });
  click("이전"); click("이전");
  click("얼굴 화장과 눈·입술 화장을 모두 해요");
  click("다음");
  expect(screen.getByRole("button", { name: "쿠션·베이스 같은 얼굴 화장이 남아요" })).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("button", { name: "추가 고민 선택" })).toBeDisabled();
});
test("current irritation holds a makeup remover even when base makeup is left over", () => {
  render(<App />);
  baseSurvey({ surfaceObservation: "irritated", makeupUse: "base", makeupRemoval: "face" });
  extraCare({ concern: "none" });
  expect(screen.queryByRole("article", { name: "바이오더마 센시비오 H2O" })).not.toBeInTheDocument();
  expect(records()[0].routine).toEqual({});
});

test("main flow preserves skin-type survey, saves five basic categories, and reopens its simple result", () => {
  render(<App />); baseSurvey();
  expect(screen.queryByRole("heading", { name: "지금 쓰는 화장품이 있나요?" })).not.toBeInTheDocument();
  expect(screen.queryByText("쓰는 화장품 검색·직접 입력 (선택)")).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox", { name: /지금 쓰는 세럼은 어때요/ })).not.toBeInTheDocument();
  extraCare({ concern: "none" });
  expect(screen.getByRole("region", { name: "피부타입별 기본 화장품" })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "일반의약품 후보" })).not.toBeInTheDocument();
  expect(Object.keys(records()[0].routine)).toEqual(["cleanser", "toner", "serum", "cream", "sunscreen"]);
  expect(records()[0].source).toBe("simple");
  expect(records()[0]).not.toHaveProperty("surveyReviewConsent");
  expect(records()[0].result.observationAssessment.evidence).toContain("이마·코에 유분, 볼에는 적음");
  expect(records()[0].skinMeasurement.values.acneActivity).toBeNull();
  cleanup(); render(<App />); click("최근 결과 다시 보기");
  expect(screen.getByRole("heading", { name: "피부타입에 맞는 기본 루틴이면 충분해요." })).toBeInTheDocument();
  expect(records()).toHaveLength(1);
});
test("survey review consent is optional at the first question and can be withdrawn after reopening the result", () => {
  render(<App />);
  baseSurvey({}, { allowSurveyReview: true });
  expect(screen.queryByRole("checkbox", { name: /설문 자료 수집/ })).not.toBeInTheDocument();
  extraCare({ concern: "none" });
  const saved = records()[0];
  expect(saved.surveyReviewConsent).toMatchObject({
    version: "survey-product-review-v1", grantedAt: expect.any(String), expiresAt: expect.any(String),
  });
  cleanup(); render(<App />); click("최근 결과 다시 보기");
  click("설문 자료 활용 동의 철회");
  expect(screen.getByText("설문 자료 활용 동의를 철회했어요.")).toBeInTheDocument();
  expect(records()[0]).toMatchObject({ id: saved.id, surveyAnswers: saved.surveyAnswers,
    surveyReviewConsent: { withdrawnAt: expect.any(String) } });
});
test("a first survey keeps a comfortable serum, prioritizes a heavy moisturizer and folds away the second choice", () => {
  render(<App />);
  const serum = "아누아 PDRN 히알루론산 캡슐 100 세럼";
  const cream = "피지오겔 DMT 데일리 모이스쳐 테라피 페이셜 크림";
  const add = (query, name, reaction) => {
    fireEvent.change(screen.getByRole("searchbox", { name: "브랜드나 제품명" }), { target: { value: query } });
    click(name + " 내 루틴에 담기");
    fireEvent.change(screen.getByRole("combobox", { name: name + " 사용 반응" }), { target: { value: reaction } });
  };
  baseSurvey({ moisturizerUse: "heavy" }, { setup: () => {
    add("피지오겔 DMT", cream, "heavy");
    add("아누아 PDRN", serum, "comfortable");
  } });
  extraCare({ concern: "none" });
  const priority = screen.getByRole("region", { name: "추천 근거" });
  expect(priority).toHaveTextContent("보습제부터 한 가지만 점검해요.");
  expect(priority).toHaveTextContent(cream);
  expect(screen.getByRole("region", { name: "지금 쓰는 세럼" })).toHaveTextContent(serum);
  expect(records()[0].routine.serum).toBeNull();
  expect(records()[0].routine.cream).not.toBeNull();
  expectCollapsed("보습제 대안 비교");
});
test("procedure choices are separate from the first result and require a remaining concern", () => {
  render(<App />); baseSurvey();
  extraCare({ concern: "acne", shape: "indented_scar", areaState: "comfortable", medicine: "none" });
  expect(screen.queryByRole("button", { name: "피부과 시술 선택지 보기" })).not.toBeInTheDocument();
  click("시작 화면");
  click("피부과 시술 안내");
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: /아직 충분히 써보지 않았거나/ }));
  expect(screen.getByRole("button", { name: "피부에 맞는 제품 찾기" })).toBeVisible();
  fireEvent.click(screen.getByRole("radio", { name: /고민에 맞는 제품을 써봤고/ }));
  fireEvent.change(screen.getByRole("combobox", { name: /어떤 고민의 시술/ }), { target: { value: "indented_scar" } });
  const shape = screen.getByRole("combobox", { name: /패임이 어떤 모습/ });
  fireEvent.change(shape, { target: { value: "narrow" } });
  expect(screen.getByRole("heading", { name: "TCA CROSS" })).toBeVisible();
  fireEvent.change(shape, { target: { value: "unknown" } });
  expect(screen.queryByRole("heading", { name: "TCA CROSS" })).not.toBeInTheDocument();
  click("돌아가기");
  expect(screen.getByRole("heading", { name: "내 피부에 맞는 제품 찾기" })).toBeVisible();
});

test("active inflamed breakouts with old marks don't offer an elective procedure", () => {
  render(<App />); baseSurvey();
  extraCare({ concern: "acne", shapes: ["red", "indented_scar"], primaryShape: "indented_scar",
    locations: { red: "chin", indented_scar: "cheeks" }, areaState: "comfortable", medicine: "none" });
  expect(screen.queryByRole("button", { name: "피부과 시술 선택지 보기" })).not.toBeInTheDocument();
  expect(screen.queryByText("TCA CROSS")).not.toBeInTheDocument();
});

test("blackheads show licensed visual references and the targeted OTC product beside the basic routine", () => {
  render(<App />); baseSurvey(); extraCare({ concern: "acne", shape: "blackhead", areaState: "comfortable", medicine: "none" });
  const drug = screen.getByRole("region", { name: "일반의약품 후보" });
  expect(within(drug).getByRole("heading", { name: "클리어틴외용액 2%" })).toBeInTheDocument();
  expect(within(drug).getByText(/검은 면포/)).toBeInTheDocument();
  expect(records()[0].mainConcern).toBe("blackhead_sebum");
  click("추가 고민 답변 바꾸기");
  click(/여드름·좁쌀·블랙헤드 또는 자국·흉터가 있어요/); click("다음");
  expect(screen.getByText("실제 사진·구조 그림으로 비교하기")).toBeInTheDocument();
  expect(screen.getByAltText("면포성 여드름 실제 사진")).toHaveAttribute("src", "/skin-examples/closed-comedones.jpg");
});
test("a few days of unchanged Patima does not add a second medication", () => {
  render(<App />); baseSurvey(); extraCare({ concern: "acne", shape: "red", areaState: "comfortable", medicine: "patima", duration: "few_days", response: "same" });
  expect(screen.getByRole("heading", { name: /파티마겔을 며칠 쓴 것만으로/ })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "일반의약품 후보" })).not.toBeInTheDocument();
  expect(records()[0].additionalCare.duration).toBe("few_days");
});
test("small localized acne pustules have a named Acnon candidate", () => {
  render(<App />); baseSurvey(); extraCare({ concern: "acne", shape: "pus", areaState: "comfortable", medicine: "none" });
  expect(screen.getByRole("heading", { name: "애크논크림" })).toBeInTheDocument();
  expect(screen.getByAltText("애크논크림 제품 포장")).toBeInTheDocument();
});
test("different acne appearances and traces retain priority and locations through save and reopen", () => {
  render(<App />); baseSurvey();
  const chosen = { concern: "acne", shapes: ["closed", "red", "dark_mark", "indented_scar"], primaryShape: "red",
    locations: { closed: "forehead", red: "chin", dark_mark: "cheeks", indented_scar: "cheeks" }, areaState: "comfortable", medicine: "none" };
  extraCare(chosen);
  expect(screen.getByText(/먼저 관리할 고민: 고름 없는 작은 붉은 뾰루지 · 턱·턱선/)).toBeInTheDocument();
  const secondary = screen.getByRole("region", { name: "함께 선택한 고민" });
  expect(within(secondary).getByText("살색·하얀 좁쌀 · 이마")).toBeInTheDocument();
  expect(within(secondary).getByText("평평한 갈색·회갈색 자국 · 볼")).toBeInTheDocument();
  expect(within(secondary).getByText(/새 트러블 관리와 평평한 자국 관리는 함께 할 수 있어요/)).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "고민에 맞는 화장품" })).toHaveTextContent("라운드랩 자작나무 수분 선크림");
  expect(within(secondary).getByText("패인 흉터처럼 보여요 · 볼")).toBeInTheDocument();
  for (const label of ["평평한 갈색·회갈색 자국 · 볼", "패인 흉터처럼 보여요 · 볼"]) {
    const concern = within(secondary).getAllByRole("listitem").find(item => within(item).queryByText(label));
    expect(within(concern).getByText("라운드랩 자작나무 수분 선크림")).toBeInTheDocument();
  }
  expect(screen.getAllByRole("region", { name: "일반의약품 후보" })).toHaveLength(1);
  expect(records()[0].additionalCare).toMatchObject({ ...chosen, shape: "red" });
  cleanup(); render(<App />); click("최근 결과 다시 보기");
  expect(screen.getByRole("region", { name: "함께 선택한 고민" })).toHaveTextContent("살색·하얀 좁쌀 · 이마");
  click("추가 고민 답변 바꾸기"); click("다음"); click("다음");
  click(/평평한 갈색·회갈색 자국/); click("다음");
  expect(screen.getByRole("button", { name: /심한 통증·따가움은 없어요/ })).toHaveAttribute("aria-pressed", "false");
});
test("folliculitis shows common care and folded cause-specific information, without a trial antibiotic", () => {
  render(<App />); baseSurvey(); extraCare({ concern: "folliculitis", areaState: "comfortable", medicine: "none" });
  expect(screen.getByRole("region", { name: "모낭염 공통 관리와 약품 정보" })).toBeInTheDocument();
  expectCollapsed("원인별 약품과 구분 단서 보기");
  expect(screen.getByText(/무피로신 외용제/)).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "일반의약품 후보" })).not.toBeInTheDocument();
});
test("spreading swelling interrupts products and does not ask unnecessary medication questions", () => {
  render(<App />); baseSurvey(); extraCare({ concern: "acne", shape: "red", areaState: "concerning" });
  expect(screen.getByRole("heading", { name: /오늘 확인받으세요/ })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "피부타입별 기본 화장품" })).not.toBeInTheDocument();
});
test("save failure is explicit and retry reuses the same record ID", () => {
  const onSave = jest.fn().mockImplementationOnce(() => { throw new Error("quota"); });
  render(<SimpleCareScreen profile={analyzeSkinSurvey(values, skinSurveyQuestions)} surveyAnswers={values} onSave={onSave} onBack={() => {}} onHome={() => {}} />);
  extraCare({ concern: "none" }); expect(screen.getByRole("alert")).toHaveTextContent("저장하지 못했어요");
  click("저장 다시 시도"); expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(onSave.mock.calls[0][0].id).toBe(onSave.mock.calls[1][0].id);
});

test("unknown observations are saved as unknown and never become a normal-skin routine", () => {
  render(<App />); baseSurvey(Object.fromEntries(observationQuestions.map(q => [q.id, "unknown"]))); extraCare({ concern: "none" });
  expect(screen.getByRole("heading", { level: 1, name: /기본 관리부터 시작/ })).toBeInTheDocument();
  expect(screen.getByText("아직 확인되지 않은 항목은 남겨두고, 아래 기본 관리부터 시작해요.")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "지금 시작할 관리" })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "피부타입별 기본 화장품" })).not.toBeInTheDocument();
  const starter = screen.getByRole("region", { name: "기본 5단계 사용해보기" });
  expect(within(starter).getByRole("button", { name: "추천 루틴 기록하기" })).toBeVisible();
  expect(records()[0].routine).toEqual({});
  expect(records()[0].skinMeasurement.measurementVersion).toBe(OBSERVATION_MEASUREMENT_VERSION);
  expect(Object.values(records()[0].skinMeasurement.values).every(v => v === null)).toBe(true);
  cleanup(); render(<App />); click("최근 결과 다시 보기");
  expect(screen.queryByRole("region", { name: "피부타입별 기본 화장품" })).not.toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "추천 근거" }))
    .getByRole("link", { name: "추천에 필요한 질문에 답하기" })).toHaveAttribute("href", "#routine-answer-follow-up");
  const followUp = within(screen.getByRole("region", { name: "추천에 필요한 추가 답변" }));
  for (const [id, value] of [["surfaceObservation", "normal"], ["observedOil", "tzone"]]) {
    const option = observationQuestions.find(question => question.id === id).options.find(item => item.value === value);
    fireEvent.click(followUp.getByRole("button", { name: option.label }));
  }
  click("추가 답변 저장하고 추천 갱신");
  expect(screen.getByRole("region", { name: "피부타입별 기본 화장품" })).toBeVisible();
});
test("current surface irritation overrides a reassuring extra-concern answer", () => {
  render(<App />); baseSurvey({ surfaceObservation: "irritated" }); extraCare({ concern: "acne", shape: "blackhead", areaState: "comfortable", medicine: "none" });
  expect(screen.getByRole("heading", { name: "현재 자극부터 가라앉히는 방향으로 줄여요." })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "기본 5단계 사용해보기" })).not.toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "일반의약품 후보" })).not.toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "피부타입별 기본 화장품" })).not.toBeInTheDocument();
  expect(records()[0].routine).toEqual({});
  fireEvent.click(within(screen.getByRole("region", { name: "추천 근거" }))
    .getByRole("button", { name: "지금 피부 상태 다시 확인" }));
  expect(screen.getByRole("heading", { name: "지금 피부 상태부터 확인할게요" })).toBeVisible();
});

function startFollowUp(onFeedback = () => {}) {
  click("시작 화면");
  click("재검사");
  const symptomValues = { concern: "none", breathing: "no", eyeWarning: "no", eruption: "no", change: "stable", surface: "intact", barrier: "none", habit: "observe", area: "face", form: "mixed", comedones: "yes", uniform: "no", itch: "none", follicular: "no", shaving: "no", pain: "none", duration: "under_week", recentProduct: "none" };
  for (const q of getVisibleSymptomQuestions(symptomValues)) {
    click(q.options.find(o => o.value === symptomValues[q.id]).label);
    click(screen.queryByRole("button", { name: "다음", exact: true }) ? "다음" : "내 피부 관리 보기");
  }
  click("피부 관리 설문·기록 이어가기");
  onFeedback();
  screen.queryAllByRole("button", { name: "전혀 사용하지 않음", exact: true }).forEach(button => fireEvent.click(button));
  for (const q of feedbackQuestions) {
    const option = q.options.find(o => o.value === 0) || q.options[0];
    const container = screen.getByRole("group", { name: q.q });
    fireEvent.click(within(container).getByRole("button", { name: option.label, exact: true }));
  }
  click("피부 상태 다시 확인하기");
}
function completeAdaptiveRecheck(observed) {
  const selections = { pricePreference: "any", makeupUse: "none", ...observed };
  const answers = Object.fromEntries([...observationQuestions, ...adaptiveSupportQuestions,
    pricePreferenceQuestion, makeupUseQuestion].map(q => [
    q.id, q.options.find(o => o.value === (selections[q.id] ?? "unknown"))?.label,
  ]));
  for (const q of getObservationQuestions(answers)) {
    const container = screen.getByRole("group", { name: q.question });
    expect(answers[q.id]).toBeDefined();
    fireEvent.click(within(container).getByRole("button", { name: answers[q.id], exact: true }));
  }
  click("변화 저장하고 다음 추천 보기");
}
function completeStandardRecheck() {
  completeAdaptiveRecheck({
    skinChange: "steady", observedOil: "tzone", drynessArea: "none", moisturizerUse: "comfortable",
    washResponse: "comfortable", reactionPattern: "none", surfaceObservation: "normal",
  });
}
test("recheck keeps the new observation scale and does not invent missing axes", () => {
  render(<App />); baseSurvey(); extraCare({ concern: "none" });
  expect(screen.getByRole("heading", { name: "루틴 사용 시작 후 14일 뒤 재검사" })).toBeVisible();
  startFollowUp();
  completeStandardRecheck();
  const followUp = records().find(record => record.type === "feedback" && !record.assessmentOnly);
  expect(followUp.outcome.skinComparison.after.measurementVersion).toBe(OBSERVATION_MEASUREMENT_VERSION);
  expect(followUp.outcome.skinComparison.comparisonStatus).toBe("partial");
  expect(followUp.outcome.skinComparison.delta.acneActivity).toBeNull();
  expect(followUp.surveyVersion).toBe(records()[0].surveyVersion);
});
test("follow-up prioritizes the first concern and compares saved observations by appearance and area", () => {
  render(<App />); baseSurvey();
  extraCare({ concern: "acne", shapes: ["red", "dark_mark", "indented_scar"], primaryShape: "red",
    locations: { red: "chin", dark_mark: "cheeks", indented_scar: "cheeks" },
    areaState: "comfortable", medicine: "none" });

  startFollowUp(() => {
    const tracker = within(screen.getByRole("region", { name: "고민별 변화 기록" }));
    const red = within(tracker.getByRole("group", { name: /먼저 확인.*붉은 뾰루지.*턱·턱선/ }));
    fireEvent.click(red.getByRole("button", { name: "3~5개" }));
    fireEvent.click(tracker.getByText("다른 고민도 확인하기 (2개)"));
    const mark = within(tracker.getByRole("group", { name: "평평한 갈색·회갈색 자국 · 볼" }));
    fireEvent.click(mark.getByRole("button", { name: "옅어졌어요" }));
  });
  completeStandardRecheck();
  expect(screen.queryByRole("region", { name: "고민별 변화 기록" })).not.toBeInTheDocument();
  const first = records().find(record => record.concernTracking);
  expect(first.concernTracking.sourceRecordId).toBe(records()[0].id);
  expect(first.concernTracking.entries).toMatchObject([
    { shape: "red", area: "chin", value: "three_five" },
    { shape: "dark_mark", area: "cheeks", value: "less" },
  ]);
  expect(Object.keys(first.feedbackAnswers)).not.toContain("concernTracking:red:chin");

  click("처음부터 다시"); click("최근 결과 다시 보기");
  expect(screen.getByRole("heading", { name: "최근 재검사 결과" })).toBeInTheDocument();
  const savedRoutine = within(screen.getByRole("region", { name: "저장된 다음 단계 기본 루틴" }));
  expect(savedRoutine.getAllByRole("article")).toHaveLength(Object.values(first.routine).filter(Boolean).length);
  startFollowUp(() => {
    const tracker = within(screen.getByRole("region", { name: "고민별 변화 기록" }));
    const red = within(tracker.getByRole("group", { name: /붉은 뾰루지.*턱·턱선/ }));
    expect(red.getByText(/이전 기록.*3~5개/)).toBeInTheDocument();
    fireEvent.click(red.getByRole("button", { name: "1~2개" }));
  });
  completeStandardRecheck();
  expect(screen.queryByRole("region", { name: "고민별 변화 기록" })).not.toBeInTheDocument();
  click("처음부터 다시"); click("내 피부 변화 보기");
  expect(screen.getByText("관리 시작 때와 비교 · 옅어졌어요")).toBeInTheDocument();
  expect(screen.getByText("최근 7일 새 돌기 · 1~2개")).toBeInTheDocument();
});
test("unknown follow-up observations suppress a new routine and do not crash on a missing level", () => {
  render(<App />); baseSurvey(Object.fromEntries(observationQuestions.map(q => [q.id, "unknown"]))); extraCare({ concern: "none" }); startFollowUp();
  completeAdaptiveRecheck({});
  const followUp = records().find(record => record.type === "feedback" && !record.assessmentOnly);
  expect(followUp.nextState.hydrationLevel).toBeNull(); expect(followUp.routine.cleanser).toBeNull();
  expect(screen.getByText("지금은 새 제품 추천보다 상태 확인이 먼저예요")).toBeInTheDocument();
  cleanup(); render(<App />); click("최근 결과 다시 보기");
  expect(screen.getByRole("heading", { name: "최근 재검사 결과" })).toBeInTheDocument();
  expect(screen.getByText("이번 재검사에는 저장된 새 제품 후보가 없어요.")).toBeInTheDocument();
  expect(records().find(record => record.id === followUp.id)).toEqual(followUp);
});

test("conflicting answers get a clarification instead of a forced type, and guidance starts folded", () => {
  render(<App />); click("내 피부에 맞는 루틴 받기"); click("사진 없이 설문 시작");
  expectCollapsed("답변 기준 자세히 보기");
  click("시작 화면으로");
  baseSurvey({ drynessArea: "cheeks", drynessTiming: "persistent", moisturizerUse: "comfortable", drynessContext: "unknown", contextDryArea: "unknown" }); extraCare({ concern: "none" });
  expect(screen.getByRole("heading", { name: /유분 중심 관리부터 시작/ })).toBeInTheDocument();
  expect(records()[0].result.observationAssessment.status).toBe("partial");
});

test("historical simple results keep the historical scale until a fresh survey is started", () => {
  const p = analyzeSkinSurvey(values, skinSurveyQuestions);
  const record = buildSimpleSkinRecord(values, p, buildDynamicRoutine(p.hydrationLevel), buildSimpleCarePlan({ concern: "none" }));
  delete record.surveyVersion;
  localStorage.setItem(JOURNEY_HISTORY_KEY, JSON.stringify([record]));
  render(<App />); click("최근 결과 다시 보기");
  expect(screen.getByText("예전 설문 기준으로 저장된 결과예요. 당시 답변과 점수를 유지했어요.")).toBeInTheDocument();
  expect(records()[0].skinMeasurement.measurementVersion).toBe("survey-8-axis-v1");
  click("새 기준으로 다시 확인"); click("사진 없이 설문 시작");
  expect(screen.getByRole("heading", { name: observationQuestions[0].question })).toBeInTheDocument();
  expect(records()[0].skinMeasurement).toEqual(record.skinMeasurement);
});

test("unknown oil is resolved with a face diagram and the refined answer is saved", () => {
  render(<App />); baseSurvey({ observedOil: "coating", oilTouch: "whole" }); extraCare({ concern: "none" });
  expect(screen.getByText("도움 질문에서 확인한 답변도 반영했어요.")).toBeInTheDocument();
  expect(records()[0].result.observationAssessment.resolvedObservations.observedOil).toBe("whole");
  expect(records()[0].result.observationAssessment.refinements.some(item => item.questionId === "oilTouch")).toBe(true);
  cleanup(); render(<App />); click("최근 결과 다시 보기");
  expect(screen.getByRole("region", { name: "피부타입별 기본 화장품" })).toBeInTheDocument();
});
test("before/after context explains different answers without treating them as inconsistent", () => {
  render(<App />); baseSurvey({ drynessArea: "cheeks", drynessTiming: "persistent", moisturizerUse: "comfortable", drynessContext: "before_after", contextReturn: "no" }); extraCare({ concern: "none" });
  expect(records()[0].result.observationAssessment.typeComplete).toBe(true);
  expect(records()[0].skinMeasurement.values.dryness).toBe(3);
  expect(screen.getByRole("region", { name: "피부타입별 기본 화장품" })).toBeInTheDocument();
});
test("a saved v2 observation result keeps its original questionnaire and measurement", () => {
  const answers = Object.fromEntries(previousObservationQuestions.map(q => [q.id, q.options[q.options.length - 1].label]));
  const profile = analyzeObservationSurvey(answers);
  const record = buildSimpleSkinRecord(answers, profile, { products: {} }, buildSimpleCarePlan({ concern: "none" }));
  localStorage.setItem(JOURNEY_HISTORY_KEY, JSON.stringify([record])); render(<App />); click("최근 결과 다시 보기");
  expect(screen.getByRole("heading", { name: /피부 성향 판단 보류/ })).toBeInTheDocument();
  expect(records()[0].surveyVersion).toBe(OBSERVATION_SURVEY_VERSION);
  expect(records()[0].skinMeasurement.measurementVersion).toBe("observed-skin-axes-v2");
  click("피부타입 답변 다시 보기");
  expect(screen.getByRole("heading", { name: previousObservationQuestions[previousObservationQuestions.length - 1].question })).toBeInTheDocument();
  expect(screen.queryByText("답변을 돕는 추가 질문")).not.toBeInTheDocument();
});

test("saved product IDs remain historical when recommendation rules change, and a fresh review is explicit", () => {
  const oldAnswers = Object.fromEntries(previousObservationQuestions.map(q => [q.id, q.id === "observedOil" ? q.options.find(o => o.value === "tzone").label : q.id === "drynessArea" ? q.options.find(o => o.value === "none").label : q.options[0].label]));
  const oldProfile = analyzeObservationSurvey(oldAnswers);
  const record = buildSimpleSkinRecord(oldAnswers, oldProfile, { products: {} }, buildSimpleCarePlan({ concern: "none" }));
  record.routine = { cleanser: 27, toner: 44, serum: 29, cream: 18 };
  delete record.recommendationAssessment;
  localStorage.setItem(JOURNEY_HISTORY_KEY, JSON.stringify([record]));
  render(<App />); click("최근 결과 다시 보기");
  expect(screen.getByText(/저장 당시의 제품 후보/)).toBeInTheDocument();
  expect(screen.getByText("닥터지 약산성 클렌징 젤 폼")).toBeInTheDocument();
  expect(records()[0].routine).toEqual(record.routine);
  click("새 기준으로 다시 확인"); click("사진 없이 설문 시작");
  expect(screen.getByRole("heading", { name: observationQuestions[0].question })).toBeInTheDocument();
});

test("the verified Zeroid 240ml single item can be found by brand and added to the current routine", () => {
  render(<App />);
  click(/지금 쓰는 화장품 찾기/);
  const search = screen.getByRole("searchbox", { name: "브랜드나 제품명" });
  const product = "제로이드 포밍 클렌저 240ml";
  fireEvent.change(search, { target: { value: "제로이드" } });
  expect(screen.getByRole("button", { name: product + " 내 루틴에 담기" })).toBeEnabled();
  fireEvent.change(search, { target: { value: product } });
  click(product + " 내 루틴에 담기");
  expect(screen.getByRole("button", { name: product + " 내 루틴에 담음" })).toBeDisabled();
});

test("Arencia's three verified 120g cleansers are distinct searchable single items", () => {
  render(<App />);
  click(/지금 쓰는 화장품 찾기/);
  const search = screen.getByRole("searchbox", { name: "브랜드나 제품명" });
  const names = ["그린", "로즈힙", "블루 히솝"].map(variant => `아렌시아 프레시 ${variant} 클렌저 떡솝 120g`);
  fireEvent.change(search, { target: { value: "아렌시아" } });
  for (const name of names) {
    expect(screen.getByRole("button", { name: name + " 내 루틴에 담기" })).toBeEnabled();
  }
  fireEvent.change(search, { target: { value: names[1] } });
  click(names[1] + " 내 루틴에 담기");
  expect(screen.getByRole("button", { name: names[1] + " 내 루틴에 담음" })).toBeDisabled();
});

test("current routine review reuses a completed survey and suggests only a different basic moisturizer", () => {
  render(<App />); baseSurvey(); extraCare({ concern: "none" });
  click("지금 쓰는 제품 점검하기");
  const search = screen.getByRole("searchbox", { name: "브랜드나 제품명" });
  fireEvent.change(search, { target: { value: "피지오겔 DMT" } });
  const product = "피지오겔 DMT 데일리 모이스쳐 테라피 페이셜 크림";
  click(product + " 내 루틴에 담기");
  const review = within(screen.getByRole("region", { name: "내 루틴 점검" }));
  expect(review.getByText(/지난 피부 설문.*복합성 성향/)).toBeVisible();
  expect(review.getByRole("button", { name: /같은 제품이라면 지난 설문 답변 적용/ })).toBeVisible();
  fireEvent.change(review.getByRole("combobox", { name: product + " 사용 반응" }), { target: { value: "heavy" } });
  fireEvent.click(review.getByText("대체 후보 보기"));
  expect(review.getByText(/지난 설문과 이번 사용 반응에 맞춰 고른 같은 단계 후보예요/)).toBeVisible();
  const currentProduct = review.getAllByRole("listitem").find(item =>
    within(item).queryByRole("combobox", { name: product + " 사용 반응" }));
  expect(within(currentProduct).getAllByText(product, { exact: true })).toHaveLength(1);

  fireEvent.change(search, { target: { value: "굿모닝 젤 클렌저" } });
  const cleanser = "코스알엑스 약산성 굿모닝 젤 클렌저";
  click(cleanser + " 내 루틴에 담기");
  fireEvent.change(review.getByRole("combobox", { name: cleanser + " 사용 반응" }), { target: { value: "irritation" } });
  expect(review.getByText("자극 먼저 확인")).toBeVisible();
  expect(review.getByText(/새 제품 후보는 잠시 보류할게요/)).toBeVisible();
  expect(review.queryByText(/지난 설문과 이번 사용 반응에 맞춰 고른/)).not.toBeInTheDocument();
});

test("saved concerns can be recorded immediately and the next check restores only that concern's previous count", () => {
  render(<App />); baseSurvey();
  extraCare({ concern: "acne", shapes: ["red", "dark_mark"], primaryShape: "red",
    locations: { red: "chin", dark_mark: "cheeks" }, areaState: "comfortable", medicine: "none" });
  click("시작 화면"); click("고민만 빠르게 체크하기");
  expect(screen.getByRole("heading", { name: "지난 고민만 빠르게 체크" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "변화만 저장" })).toBeDisabled();
  click("3~5개"); click("변화만 저장");
  expect(screen.getByRole("heading", { name: "고민 변화를 저장했어요" })).toBeInTheDocument();
  const saved = records().find(record => record.source === "concern_check");
  expect(saved.concernTracking.entries).toMatchObject([{ shape: "red", area: "chin", value: "three_five" }]);
  expect(saved).not.toHaveProperty("routine");
  expect(saved).not.toHaveProperty("outcome");
  expect(records().filter(record => record.source === "symptom_check")).toHaveLength(0);

  click("내 피부 변화 보기");
  const history = within(screen.getByRole("region", { name: "고민 변화 빠른 기록" }));
  expect(history.getByText("최근 7일 새 돌기 · 3~5개")).toBeVisible();
  click("시작 화면으로 돌아가기"); click("고민 변화 바로 기록");
  expect(screen.getByText(/이전 기록.*3~5개/)).toBeVisible();
});
test("the symptom result can return to the concern draft without allowing a new routine", () => {
  render(<App />); baseSurvey();
  extraCare({ concern: "acne", shape: "red", areaState: "comfortable", medicine: "none" });
  click("시작 화면"); click("고민 변화 바로 기록"); click("1~2개"); click("증상 자세히 확인하기");
  const symptoms = { concern: "breakouts", change: "stable", surface: "intact", barrier: "none",
    duration: "two_six_weeks", area: "face", form: "papules", comedones: "no", itch: "none",
    shaving: "no", pain: "none", recentProduct: "none", habit: "observe" };
  for (const question of getVisibleSymptomQuestions(symptoms)) {
    click(question.options.find(option => option.value === symptoms[question.id]).label);
    click(screen.queryByRole("button", { name: "다음", exact: true }) ? "다음" : "내 피부 관리 보기");
  }
  expect(screen.getByRole("heading", { name: "트러블이 가라앉는지 먼저 살펴봐요" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "피부 관리 설문·기록 이어가기" })).not.toBeInTheDocument();
  click("고민 변화 기록으로 돌아가기");
  expect(screen.getByRole("button", { name: "1~2개" })).toHaveAttribute("aria-pressed", "true");
  click("변화만 저장");
  expect(screen.getByText("최근 7일 새 돌기 · 1~2개")).toBeVisible();
});

test("multiple areas without severe pain do not enter the local medicine path", () => {
  render(<App />); baseSurvey();
  extraCare({ concern: "acne", shape: "red", areaState: "comfortable", breakoutExtent: "multiple", medicine: "none" });
  expect(screen.getByRole("heading", { name: "돌기가 많은 곳에는 국소용 후보를 넓게 바르지 않아요." })).toBeVisible();
  expect(screen.queryByRole("region", { name: "일반의약품 후보" })).not.toBeInTheDocument();
  expect(records()[0].additionalCare).toMatchObject({ areaState: "comfortable", breakoutExtent: "multiple" });
});
test("a previous broad count can be compared subjectively without inventing a count", () => {
  render(<App />); baseSurvey();
  extraCare({ concern: "acne", shape: "red", areaState: "comfortable", breakoutExtent: "crowded", medicine: "none" });
  click("시작 화면"); click("고민 변화 바로 기록"); click("세기 어려울 만큼 많아요");
  expect(screen.queryByText(/지난 기록과 비교해 새로 난 돌기가/)).not.toBeInTheDocument();
  click("변화만 저장"); click("시작 화면으로"); click("고민 변화 바로 기록"); click("세기 어려울 만큼 많아요");
  click("지난번보다 줄었어요");
  click("변화만 저장");
  expect(screen.getByText("최근 7일 새 돌기 · 세기 어려울 만큼 많아요")).toBeVisible();
  expect(screen.getByText("느낀 변화 · 지난번보다 줄었어요")).toBeVisible();
  expect(records().filter(record => record.source === "concern_check").at(-1).concernTracking.entries[0])
    .toMatchObject({ value: "too_many", trend: "less", previous: { value: "too_many" } });
});
test("recent environmental exposure is shown in the first result alongside observed skin traits", () => {
  render(<App />);
  baseSurvey({ skinChange: "changed", recentEnvironment: "dry_air", drynessArea: "cheeks", drynessTiming: "day" });
  extraCare({ concern: "none" });
  expect(screen.getByText("최근 달라진 환경")).not.toBeVisible();
  fireEvent.click(screen.getByText("피부 상태와 추천 근거"));
  expect(screen.getByRole("heading", { name: "최근 달라진 환경" })).toBeVisible();
  expect(screen.getByText(/볼·입 주변의 당김이 노출이 적은 날에도/)).toBeVisible();
  expect(records()[0].result.observationAssessment.environmentContext).toMatchObject({ value: "dry_air" });
  expect(records()[0].result.skinType).toBe("복합성 성향");
});

test("guests can track three product types separately and compare symptom-free days and comfort", () => {
  jest.useFakeTimers();
  try {
    jest.setSystemTime(new Date("2026-11-12T00:00:00Z"));
    render(<App />); baseSurvey({ drynessArea: "cheeks", drynessTiming: "day", washResponse: "tight" });
    extraCare({ concern: "none" });
    const choose = (name, value) => fireEvent.change(screen.getByRole("combobox", { name }), { target: { value } });
    const changeLink = "다음 화장품 고르기";
    const begin = kind => {
      fireEvent.click(screen.getByText("지금 쓰는 제품 기록하기 (선택)"));
      click(new RegExp(`^${OBSERVATION_KINDS[kind].label} ·`));
    };
    expect(screen.queryByRole("button", { name: "보습제 사용 기록 시작" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: changeLink })).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "추천 근거" })).getByRole("button", { name: "이 관리 시작·변화 기록" })).toBeInTheDocument();
    const tracking = screen.getByRole("region", { name: "관리 변화 기록" });
    fireEvent.click(within(tracking).getByRole("button", { name: /^볼 당김 ·.*기록 시작/ }));
    const prompt = OBSERVATION_KINDS.cream.question;
    expect(screen.queryByRole("checkbox", { name: /내부 분석에 동의/ })).not.toBeInTheDocument();
    choose(prompt, "unknown");
    expect(screen.getByRole("button", { name: "시작 기록 저장" })).toBeDisabled();
    choose(prompt, "5"); choose(COMFORT_QUESTION, "3"); choose("오늘 이 제품을 어떻게 쓰기로 했나요?", "keep");
    click("시작 기록 저장");
    fireEvent.click(screen.getByText("내 기록 자세히 보기"));
    expect(screen.getByText(/기존 제품 유지 · 시작 전 볼 당김 5일/)).toBeVisible();

    for (const kind of ["serum", "cleanser"]) {
      click("제품 기록 목록으로");
      begin(kind);
      expect(screen.queryByRole("combobox", { name: prompt })).not.toBeInTheDocument();
      choose(OBSERVATION_KINDS[kind].question, "3"); choose("오늘 이 제품을 어떻게 쓰기로 했나요?", "keep");
      click("시작 기록 저장");
    }

    click("시작 화면으로");
    jest.setSystemTime(new Date("2026-11-26T01:00:00Z"));
    click(changeLink);
    click(/보습제 · 변화 기록 열기/);
    const answerFollowUp = (question, answer) => {
      choose(question, answer);
      choose("이 기간에 실제로 어떤 제품을 썼나요?", "existing");
      choose("얼마나 자주 썼나요?", "daily"); choose("불편함이 있거나 사용을 중단했나요?", "none");
      choose("다른 화장품·약·세안 습관이나 생활 환경도 달라졌나요?", "no");
    };
    answerFollowUp(prompt, "0"); choose(COMFORT_QUESTION, "1");
    click("변화 기록 저장");
    expect(screen.getByText("사용 기록을 저장했어요.")).toBeVisible();
    fireEvent.click(screen.getByText("내 기록 자세히 보기"));
    expect(screen.getByText("재체크: 최근 7일 동안 볼 당김 0일")).toBeVisible();
    expect(screen.getByText("피부 불편함: 많이 → 조금")).toBeVisible();

    click("제품 기록 목록으로"); click(/세안제 · 변화 기록 열기/);
    answerFollowUp(OBSERVATION_KINDS.cleanser.question, "unknown");
    click("변화 기록 저장");
    fireEvent.click(screen.getByText("내 기록 자세히 보기"));
    expect(screen.getByText(/당긴 날을 기억하지 못해 전후 비교는 건너뛰었어요/)).toBeVisible();
    const data = records().filter(row => row.source === "skin_product_observation");
    expect(data).toHaveLength(3);
    expect(data.every(row => row.productObservation.analysisConsent === null)).toBe(true);
    const read = kind => data.find(row => row.productObservation.protocol === OBSERVATION_KINDS[kind].protocol).productObservation;
    expect(read("cream").followUp).toMatchObject({ elapsedDays: 14, used: "existing", days: 0, comfort: 1 });
    expect(read("cleanser").followUp.days).toBeNull();
    expect(read("serum").followUp).toBeUndefined();
  } finally { jest.useRealTimers(); }
});


test("blackhead cosmetic observations are optional and stay outside the recommendation result", () => {
  jest.useFakeTimers();
  try {
    jest.setSystemTime(new Date("2026-11-12T00:00:00Z"));
    render(<App />); baseSurvey(); extraCare({ concern: "acne", shape: "blackhead", areaState: "comfortable", medicine: "none" });
    const input = { goal: "texture", route: "cosmetic_first", comfort: "comfortable", actives: ["none"], experience: "new", special: "none" };
    const questions = getCosmeticQuestions(input, { pharmacy: true, answers: { shape: "blackhead" } });
    click("추가 화장품 후보 찾아보기");
    for (const [index, question] of questions.entries()) {
      const option = question.options.find(o => o.value === (question.multiple ? input[question.id][0] : input[question.id]));
      click(new RegExp(option.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      click(index === questions.length - 1 ? "추가 추천 확인하고 저장" : "다음");
    }
    const productId = records()[0].cosmeticAddOn.recommendedProductId;
    expect(productId).not.toBeNull();
    expect(screen.queryByText("지금 쓰는 제품 기록하기 (선택)")).not.toBeInTheDocument();
    click("시작 화면"); click("다음 화장품 고르기");
    expect(screen.getByRole("button", { name: "새 화장품 추천받기" })).toBeEnabled();
    fireEvent.click(screen.getByText("지금 쓰는 제품 기록하기 (선택)")); click(/^블랙헤드 ·/);
    const choose = (name, value) => fireEvent.change(screen.getByRole("combobox", { name }), { target: { value } });
    const prompt = getCosmeticObservationConfig("blackhead").question;
    choose("어느 부위를 기준으로 기록할까요?", "nose");
    choose(prompt, "3"); choose("오늘 이 제품을 어떻게 쓰기로 했나요?", "start");
    click("시작 기록 저장"); click("시작 화면으로");
    jest.setSystemTime(new Date("2026-12-10T01:00:00Z"));
    click("다음 화장품 고르기"); click(/^블랙헤드 · 변화 기록 열기/);
    expect(screen.getByText("기록한 부위 · 코")).toBeVisible();
    choose(prompt, "1"); choose("이 기간에 실제로 어떤 제품을 썼나요?", "recommended");
    choose("얼마나 자주 썼나요?", "daily"); choose("실제로 사용한 날은 총 얼마나 되나요?", "28_plus");
    choose("불편함이 있거나 사용을 중단했나요?", "none"); choose("다른 화장품·약·세안 습관이나 생활 환경도 달라졌나요?", "no");
    click("변화 기록 저장");
    expect(screen.getByText("사용 기록을 저장했어요.")).toBeVisible();
    expect(screen.getByText(/재체크: 6개 이상 → 1~2개/)).not.toBeVisible();
    expect(records().find(row => row.productObservation).productObservation).toMatchObject({
      productId, area: "nose", baselineValue: 3, analysisConsent: null, followUp: { value: 1, useDays: "28_plus" },
    });
    click("새 화장품 추천받기");
    expect(screen.getByRole("heading", { name: "설문 전에 피부 사진 찍기" })).toBeVisible();
    click("사진 없이 설문 시작");
    expect(screen.getByRole("heading", { name: observationQuestions[0].question })).toBeVisible();
  } finally { jest.useRealTimers(); }
});

test("a saved use reaction changes the next routine without a data explanation on the result", () => {
  render(<App />); baseSurvey({ drynessArea: "cheeks", drynessTiming: "day" });
  extraCare({ concern: "none" });
  const original = records()[0].routine.serum;
  expect(original).not.toBeNull();
  click("시작 화면"); click("다음 화장품 고르기");
  fireEvent.click(screen.getByText("지금 쓰는 제품 기록하기 (선택)")); click(/^수분 세럼 ·/);
  const choose = (name, value) => fireEvent.change(screen.getByRole("combobox", { name }), { target: { value } });
  const prompt = OBSERVATION_KINDS.serum.question;
  choose(prompt, "5"); choose("오늘 이 제품을 어떻게 쓰기로 했나요?", "start");
  click("시작 기록 저장");
  choose(prompt, "unknown"); choose("이 기간에 실제로 어떤 제품을 썼나요?", "recommended");
  choose("얼마나 자주 썼나요?", "sometimes");
  choose("불편함이 있거나 사용을 중단했나요?", "stopped_irritation");
  choose("다른 화장품·약·세안 습관이나 생활 환경도 달라졌나요?", "no");
  click("중간 기록 저장");
  expect(records().find(record => record.productObservation)?.productObservation.analysisConsent).toBeNull();
  click("시작 화면으로");
  baseSurvey({ drynessArea: "cheeks", drynessTiming: "day" });
  extraCare({ concern: "none" });
  const next = records().filter(record => record.type === "initial_survey").at(-1).routine.serum;
  expect(next).not.toBeNull();
  expect(next).not.toBe(original);
  expect(screen.queryByText("내 기록 자세히 보기")).not.toBeInTheDocument();
  expect(screen.queryByText("지금 쓰는 제품 기록하기 (선택)")).not.toBeInTheDocument();
});

test("first survey keeps the two comfortable serums entered before the result", () => {
  render(<App />); baseSurvey({ observedOil: "whole" }, { setup: () => {
  const search = screen.getByRole("searchbox", { name: "브랜드나 제품명" });
  fireEvent.change(search, { target: { value: "코스알엑스 나이아신아마이드 15 세럼" } });
  click("코스알엑스 나이아신아마이드 15 세럼 내 루틴에 담기");
  fireEvent.change(screen.getByRole("combobox", { name: "코스알엑스 나이아신아마이드 15 세럼 사용 반응" }), { target: { value: "comfortable" } });
  fireEvent.change(search, { target: { value: "테스트 재생 세럼" } });
  fireEvent.change(screen.getByRole("combobox", { name: "제품 종류" }), { target: { value: "serum" } });
  click("입력한 제품 담기");
  fireEvent.change(screen.getByRole("combobox", { name: "테스트 재생 세럼 사용 반응" }), { target: { value: "comfortable" } });
  } });
  extraCare({ concern: "none" });
  const keep = within(screen.getByRole("region", { name: "지금 쓰는 세럼" }));
  expect(keep.getByText(/코스알엑스 나이아신아마이드 15 세럼 · 테스트 재생 세럼/)).toBeVisible();
  const cards = within(screen.getByRole("region", { name: "세럼 단계" }));
  expect(cards.getByRole("article", { name: "코스알엑스 나이아신아마이드 15 세럼" })).toBeVisible();
  expect(cards.getByRole("article", { name: "테스트 재생 세럼" })).toBeVisible();
  expect(records()[0].routine.serum).toBeNull();
  expect(records()[0].productUsagePlan.some(product => product.category === "serum")).toBe(false);
});


test("a previous sunscreen reaction offers a verified alternative only after the current flare has settled", () => {
  const original = "라운드랩 자작나무 수분 선크림";
  render(<App />);
  baseSurvey({}, { setup: () => {
    fireEvent.change(screen.getByRole("searchbox", { name: "브랜드나 제품명" }), { target: { value: original } });
    click(original + " 내 루틴에 담기");
    fireEvent.change(screen.getByRole("combobox", { name: original + " 사용 반응" }), { target: { value: "irritation" } });
  } });
  extraCare({ concern: "none" });
  expect(within(screen.getByRole("region", { name: "추천 근거" }))
    .getByRole("link", { name: "지금도 제품이 불편한지 답하기" })).toHaveAttribute("href", "#routine-reaction-follow-up");
  const recovery = within(screen.getByRole("region", { name: "현재 제품 반응 다시 확인" }));
  const status = recovery.getByRole("combobox", { name: original + " 지금 상태" });
  const alternative = /히알루-시카 워터핏 선 세럼/;
  fireEvent.change(status, { target: { value: "ongoing" } });
  const sunscreen = within(screen.getByRole("region", { name: "선크림 단계" }));
  expect(sunscreen.getByText(original)).toBeVisible();
  const suspects = within(screen.getByRole("region", { name: "불편의 원인 후보" }));
  expect(suspects.getByRole("heading", { name: "가장 먼저 의심되는 제품" })).toBeVisible();
  expect(suspects.getByText(original)).toBeVisible();
  expect(sunscreen.queryByRole("article", { name: alternative })).not.toBeInTheDocument();
  fireEvent.change(status, { target: { value: "stopped" } });
  expect(sunscreen.getByRole("article", { name: alternative })).toBeVisible();
});

test("a stopped sunscreen reaction never offers the replacement already avoided in personal history", () => {
  const original = "라운드랩 자작나무 수분 선크림";
  const alternative = /히알루-시카 워터핏 선 세럼/;
  const profile = analyzeSkinSurvey(values, skinSurveyQuestions);
  const saved = buildSimpleSkinRecord(values, profile, buildDynamicRoutine(profile.hydrationLevel), buildSimpleCarePlan({ concern: "none" }));
  saved.actualProductUsage = [{ productId: "lookup:skin1004:322", category: "sunscreen",
    actualUsage: { status: "stopped", stopReason: "irritation" } }];
  localStorage.setItem(JOURNEY_HISTORY_KEY, JSON.stringify([saved]));
  render(<App />);
  baseSurvey({}, { setup: () => {
    fireEvent.change(screen.getByRole("searchbox", { name: "브랜드나 제품명" }), { target: { value: original } });
    click(original + " 내 루틴에 담기");
    fireEvent.change(screen.getByRole("combobox", { name: original + " 사용 반응" }), { target: { value: "irritation" } });
  } });
  extraCare({ concern: "none" });
  const recovery = within(screen.getByRole("region", { name: "현재 제품 반응 다시 확인" }));
  fireEvent.change(recovery.getByRole("combobox", { name: original + " 지금 상태" }), { target: { value: "stopped" } });
  const sunscreen = within(screen.getByRole("region", { name: "선크림 단계" }));
  expect(sunscreen.getByText(original)).toBeVisible();
  expect(sunscreen.queryByRole("article", { name: alternative })).not.toBeInTheDocument();
});

test("product-specific stinging shows a same-stage basic alternative and no new acne medicine", () => {
  render(<App />);
  baseSurvey();
  extraCare({ concern: "acne", shape: "red", areaState: "product_stings", stingingSlot: "cream", medicine: "none" });
  const cream = within(screen.getByRole("region", { name: "크림 단계" }));
  expect(cream.getByText("기존 제품 · 자극 기록")).toBeVisible();
  const replacement = cream.getByRole("region", { name: "불편했던 기본 제품 대안" });
  expect(within(replacement).getByText(/이 단계 하나만 비교해요/)).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "일반의약품 후보" })).not.toBeInTheDocument();
});

test("the scar-first result shows the separate breakout candidate and a basic alternative for the irritated routine", () => {
  render(<App />);
  baseSurvey();
  extraCare({ concern: "acne", shapes: ["pus", "indented_scar", "raised_scar"], primaryShape: "indented_scar",
    locations: { pus: "chin", indented_scar: "cheeks", raised_scar: "cheeks" }, areaState: "irritated",
    breakoutSiteState: "separate_comfortable", medicine: "none" });
  expect(screen.getByRole("region", { name: "추천 근거" })).toHaveTextContent("따가웠던 제품을 쉬어요");
  const secondary = screen.getByRole("region", { name: "함께 선택한 고민" });
  const breakout = within(secondary).getAllByRole("listitem").find(item =>
    within(item).queryByText("고름이 보이는 작은 뾰루지 · 턱·턱선"));
  expect(within(breakout).getByRole("heading", { name: "애크논크림" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "불편했던 기본 제품 대안" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "함께 선택한 고민" })).toHaveTextContent("솟은 흉터처럼 보여요");
});

test("a current serum with earlier recorded irritation is not presented as a product to keep", () => {
  const profile = analyzeSkinSurvey(values, skinSurveyQuestions);
  render(<SimpleCareScreen profile={profile} surveyAnswers={values} onSave={() => {}} onBack={() => {}} onHome={() => {}}
    priorSerumPreference="keep" currentRoutineEntries={[{ id: 5, reaction: "comfortable" }]}
    personalProductFeedback={{ avoided: new Set([5]), comparisons: new Map() }} />);
  extraCare({ concern: "none" });
  const personal = screen.getByRole("region", { name: "지난 사용 기록 반영" });
  expect(personal).toHaveTextContent("이번에는 유지 제품이나 새 추천에 넣지 않았어요");
  expect(screen.queryByRole("region", { name: "지금 쓰는 세럼" })).not.toBeInTheDocument();
});



test("dry flakes recommend a cream comparison while open skin holds new products", () => {
  const { unmount } = render(<App />);
  baseSurvey({ surfaceObservation: "flakes" });
  extraCare({ concern: "none" });
  const priority = screen.getByRole("region", { name: "추천 근거" });
  expect(priority).toHaveTextContent("보습감이 높은 크림부터 비교해요");
  const cream = records()[0].routine.cream;
  expect(products.find(product => product.id === cream)?.careProfile.hydrationSupport).toBeGreaterThanOrEqual(7);

  unmount();
  localStorage.clear();
  window.history.replaceState({}, "", "/");
  render(<App />);
  baseSurvey({ surfaceObservation: "broken" });
  extraCare({ concern: "none" });
  expect(screen.getByRole("region", { name: "추천 근거" }))
    .toHaveTextContent("헐거나 진물이 나는 부위에는 일반 화장품을 직접 바르지 않아요");
  expect(screen.getByRole("region", { name: "추천 근거" }))
    .not.toHaveTextContent("거즈");
  expect(screen.getByRole("region", { name: "기초 루틴 보류" })).not.toHaveTextContent("새 추천");
  expect(Object.values(records()[0].routine).some(Boolean)).toBe(false);
});

test("open skin recheck keeps cosmetic guidance in history", () => {
  render(<App />);
  baseSurvey();
  extraCare({ concern: "none" });
  startFollowUp();
  completeAdaptiveRecheck({
    skinChange: "steady", observedOil: "tzone", drynessArea: "none", moisturizerUse: "comfortable",
    washResponse: "comfortable", reactionPattern: "none", surfaceObservation: "broken",
  });
  expect(screen.getByText(/헐거나 진물이 나는 부위에는 일반 화장품을 직접 바르지 않아요/)).toBeVisible();
  click("처음부터 다시");
  click("최근 결과 다시 보기");
  expect(screen.getByRole("region", { name: "화장품 사용 안내" })).toHaveTextContent("상처가 없는 피부에는 따갑지 않았던 기존 보습제");
});

test("a recommended cream can be started once and carries its start date into recheck", () => {
  render(<App />);
  baseSurvey({});
  extraCare({ concern: "none" });
  const cream = within(screen.getByRole("region", { name: "크림 단계" }));
  fireEvent.click(cream.getByRole("button", { name: "이 제품 사용 시작" }));
  expect(cream.getByRole("button", { name: "사용 시작 기록됨" })).toBeDisabled();
  const [entry] = records()[0].startedProducts;
  expect(entry).toMatchObject({ category: "cream", productId: records()[0].routine.cream });
  expect(Number.isNaN(Date.parse(entry.startedAt))).toBe(false);
  startFollowUp(() => {
    expect(screen.getByText(/사용 시작 ·/)).toBeVisible();
  });
});

test("public quantity comparison requires current symptom clearance and separate confirmation",()=>{
 render(<App/>);baseSurvey();extraCare({concern:'none'});
 expect(screen.queryByRole('region',{name:'추가 기본관리 추천'})).toBeNull();
 click('현재 증상 확인 후 함량·pH·시험 근거 비교하기');
 const answers={concern:'none',surface:'intact',barrier:'none',recentProduct:'none',habit:'observe'};
 for(const q of getVisibleSymptomQuestions(answers)){
  click(q.options.find(o=>o.value===answers[q.id]).label);
  click(screen.queryByRole('button',{name:'다음'})?'다음':'내 피부 관리 보기');
 }
 click('피부 관리 설문·기록 이어가기');
 const region=screen.getByRole('region',{name:'추가 기본관리 추천'});
 expect(within(region).getByRole('checkbox')).not.toBeChecked();
 expect(within(region).queryByRole('article')).toBeNull();
});
test("repeated sensitivity prevents the quantity comparison entry",()=>{
 render(<App/>);baseSurvey({reactionPattern:'repeated'});extraCare({concern:'none'});
 expect(screen.queryByText('현재 증상 확인 후 함량·pH·시험 근거 비교하기')).toBeNull();
});
