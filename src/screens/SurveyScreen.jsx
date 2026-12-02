import { SkinPhotoSurfaceCheck } from "../components/SkinPhotoSurfaceCheck";
import { SkinObservationReference } from "../components/SkinObservationReference";
import { DetailDisclosure } from "../components/DetailDisclosure";
import { skinSurveyQuestions } from "../data/skinSurvey";
import { PrimaryButton } from "../components/PrimaryButton";
import { SurveyChoice } from "../components/SurveyChoice";
import { useScreenHeading } from "../hooks/useScreenHeading";
import React from "react";

export function SurveyScreen({
  surveyIndex,
  surveyProgress,
  currentSurveyQuestion,
  currentSurveyAnswer,
  handleSurveyAnswer,
  handlePrevSurvey,
  handleNextSurvey,
  isCurrentSurveyAnswered,
  isLastSurveyQuestion,
  simpleMode = false,
  skinPhotoFeatures,
  surveyReviewConsent,
  onSurveyReviewConsent,
  questionsCount = skinSurveyQuestions.length,
}) {
  const heading = useScreenHeading(currentSurveyQuestion.id);
  const multiple = currentSurveyQuestion.type === "multi";
  return (
    <section className="mx-auto max-w-2xl" aria-labelledby="survey-question">
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="care-kicker">피부 설문 · 피부 상태</p>
            <p className="text-xs font-semibold tabular-nums text-slate-600">{surveyIndex + 1} / {questionsCount}</p>
          </div>
          <div role="progressbar" aria-label="피부 설문 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(surveyProgress)} className="h-1.5 overflow-hidden rounded-full bg-forest-100">
            <div
              className="h-full rounded-full bg-forest-700 motion-safe:transition-[width] motion-safe:duration-300"
              style={{ width: `${surveyProgress}%` }}
            />
          </div>
        </div>

        {surveyIndex === 0 && <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4">
          <label className="flex items-start gap-2 text-sm font-semibold text-slate-800">
            <input type="checkbox" checked={surveyReviewConsent} onChange={event => onSurveyReviewConsent(event.target.checked)}
              aria-describedby="survey-review-consent-details" className="mt-1" />
            설문 자료 수집·이용에 동의해요 (선택)
          </label>
          <p id="survey-review-consent-details" className="mt-2 text-xs leading-relaxed text-slate-600">
            피부 당김·유분 관련 답변과 점수를 추천 개선과 제품 검수에 활용할 수 있어요. 동의는 1년 또는 철회할 때까지 적용돼요.
            체크하지 않아도 설문과 추천을 이용할 수 있고, 저장한 결과에서 동의를 철회할 수 있어요.
          </p>
        </div>}

        <div className="care-panel">
          <p className="care-kicker mb-2">{currentSurveyQuestion.supplemental ? "답변을 돕는 추가 질문" : `질문 ${surveyIndex + 1}`}</p>

          <h1 id="survey-question" ref={heading} tabIndex={-1} className="mb-4 scroll-mt-28 text-2xl font-bold leading-snug tracking-tight focus:outline-none sm:text-3xl">
            {currentSurveyQuestion.question}
          </h1>

          {currentSurveyQuestion.hint && <p className="mb-4 text-sm text-slate-600">{currentSurveyQuestion.hint}</p>}
          {currentSurveyQuestion.helper && <DetailDisclosure title="답변 기준 자세히 보기" className="mb-5"><p>{currentSurveyQuestion.helper}</p></DetailDisclosure>}
          {currentSurveyQuestion.id === "moisturizerUse" && currentSurveyQuestion.options.some(option => option.value === "heavy_tight") &&
            <DetailDisclosure title="속당김이 어떤 느낌인지 모르겠나요?" className="mb-5">
              <p>크림을 발라 겉은 촉촉하거나 끈적이는데도 피부가 팽팽하게 조이는 듯한 느낌이에요. 예를 들어 입을 벌리거나 웃을 때 볼이나 입 주변이 잡아당겨지는 듯할 수 있어요.</p>
              <p className="mt-2">겉이 무겁거나 끈적이기만 하고 조이는 느낌은 없다면 ‘따갑지는 않지만 무겁거나 끈적여요’를 골라요.</p>
            </DetailDisclosure>}
          <SkinObservationReference kind={currentSurveyQuestion.visual} />
          {(currentSurveyQuestion.visual || currentSurveyQuestion.id === "surfaceObservation") && <SkinPhotoSurfaceCheck question={currentSurveyQuestion} answer={currentSurveyAnswer} onAnswer={handleSurveyAnswer} initialFeatures={skinPhotoFeatures} />}
          {multiple && <p className="mb-3 text-sm font-medium text-forest-700">해당하는 항목을 모두 골라주세요.</p>}
          <div className="grid gap-2.5" role="group" aria-labelledby="survey-question">
            {currentSurveyQuestion.options.map((option) => {
              const active =
                multiple
                  ? Array.isArray(currentSurveyAnswer) &&
                    currentSurveyAnswer.includes(option.label)
                  : currentSurveyAnswer === option.label;

              return (
                <SurveyChoice
                  key={option.label}
                  selected={active}
                  multiple={multiple}
                  onClick={() => handleSurveyAnswer(currentSurveyQuestion, option)}
                >
                  {option.label}
                </SurveyChoice>
              );
            })}
          </div>

        </div>

        <div className="care-step-actions mt-4 sm:mt-6">
          <button
            type="button"
            onClick={handlePrevSurvey}
            className="care-secondary"
          >
            {surveyIndex === 0 ? "시작 화면으로" : "이전"}
          </button>

          <PrimaryButton
            onClick={handleNextSurvey}
            disabled={!isCurrentSurveyAnswered}
          >
            {isLastSurveyQuestion ? simpleMode ? "추가 고민 선택" : "피부 고민 선택" : "다음"}
          </PrimaryButton>
        </div>
    </section>
  );
}
