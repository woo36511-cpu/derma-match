import { SkinPhotoSurfaceCheck } from "../components/SkinPhotoSurfaceCheck";
import { SkinObservationReference } from "../components/SkinObservationReference";
import { DetailDisclosure } from "../components/DetailDisclosure";
import { SectionTitle } from "../components/SectionTitle";
import { skinSurveyQuestions } from "../data/skinSurvey";
import { PrimaryButton } from "../components/PrimaryButton";
import { useState } from "react";
import { AesturaExperienceQuestions } from "../components/AesturaExperienceQuestions";
import { saveAesturaExperience, withdrawAesturaExperience } from "../services/aesturaExperience";

const emptyExperience = { used: "", purchaseSource: "unsure", lightweight: "", moisturizingFeel: "", tightness: "", consented: false };

export function RecheckScreen({
  questions = skinSurveyQuestions,
  feedbackSurveyAnswers,
  handleFeedbackSurveyAnswer,
  saveFeedbackResult,
  feedbackSurveyComplete,
  experienceUserId,
  experienceSkinProfile,
}) {
  const [draft, setDraft] = useState(emptyExperience);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [failedToSave, setFailedToSave] = useState(false);

  const changeExperience = (field, value) => {
    setDraft(previous => ({ ...(field === "used" && value !== "yes" ? emptyExperience : previous), [field]: value }));
    setStatus("");
    setFailedToSave(false);
  };

  const saveWithExperience = async () => {
    if (!feedbackSurveyComplete || busy) return;
    if (experienceUserId && draft.used === "yes" && draft.consented && (draft.lightweight || draft.moisturizingFeel || draft.tightness)) {
      setBusy(true);
      try {
        if (!await saveAesturaExperience(experienceUserId, draft, experienceSkinProfile)) throw new Error("Could not save product experience");
      } catch {
        setStatus("사용감 답변을 저장하지 못했어요. 다시 시도하거나 사용감 없이 재검사를 저장할 수 있어요.");
        setFailedToSave(true);
        return;
      } finally {
        setBusy(false);
      }
    }
    saveFeedbackResult();
  };

  const withdrawExperience = async () => {
    if (!experienceUserId || busy) return;
    setBusy(true);
    try {
      if (!await withdrawAesturaExperience(experienceUserId)) throw new Error("Could not withdraw product experience");
      setDraft(emptyExperience);
      setFailedToSave(false);
      setStatus("이전에 보낸 사용감 답변을 철회했어요.");
    } catch {
      setStatus("철회 요청을 처리하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <SectionTitle
        title="현재 피부 상태 다시 확인"
        desc="처음 기록과 같은 설문 버전으로 답하고, 확인된 항목끼리 변화를 비교해요."
      />

      <div className="max-w-3xl mx-auto mb-6">
        <div className="bg-gray-50 rounded-3xl p-5 sm:p-6">
          <p className="text-sm text-gray-600 leading-relaxed break-keep">
            이 단계는 제품 효과를 단정하기 위한 검사가 아니라, 처음과 동일한
            기준으로 현재 피부 상태 변화를 기록하기 위한 재체크예요.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto space-y-5">
        {questions.map((question) => {
          const currentAnswer = feedbackSurveyAnswers[question.id];

          return (
            <div
              key={question.id}
              role="group"
              aria-labelledby={`recheck-question-${question.id}`}
              className="bg-white border border-gray-100 rounded-3xl shadow-sm p-5 sm:p-6"
            >
              <p id={`recheck-question-${question.id}`} className="text-base sm:text-lg font-semibold leading-relaxed break-keep mb-4">
                {question.question}
              </p>

              {question.hint && <p className="mb-4 text-sm text-slate-600">{question.hint}</p>}
              {question.helper && <DetailDisclosure title="답변 기준 자세히 보기" className="mb-4"><p>{question.helper}</p></DetailDisclosure>}
              <SkinObservationReference kind={question.visual} />
              {(question.visual || question.id === "surfaceObservation") && <SkinPhotoSurfaceCheck question={question} answer={currentAnswer} onAnswer={handleFeedbackSurveyAnswer} />}
              <div className="flex flex-wrap gap-2">
                {question.options.map((option) => {
                  const active =
                    question.type === "multi"
                      ? Array.isArray(currentAnswer) &&
                        currentAnswer.includes(option.label)
                      : currentAnswer === option.label;

                  return (
                    <button
                      key={option.label}
                      aria-pressed={active}
                      onClick={() =>
                        handleFeedbackSurveyAnswer(question, option)
                      }
                      className={`px-4 py-2 rounded-2xl text-sm border transition active:scale-95 ${
                        active
                          ? "bg-black text-white border-black shadow-sm"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {experienceUserId && <AesturaExperienceQuestions
          draft={draft}
          onChange={changeExperience}
          onWithdraw={withdrawExperience}
          busy={busy}
          status={status}
        />}
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <PrimaryButton
          onClick={saveWithExperience}
          disabled={!feedbackSurveyComplete || busy}
        >
          변화 저장하고 다음 추천 보기
        </PrimaryButton>
        {failedToSave && <button type="button" className="care-secondary" onClick={saveFeedbackResult} disabled={busy || !feedbackSurveyComplete}>
          사용감 건너뛰고 재검사 저장
        </button>}
      </div>
    </section>
  );
}
