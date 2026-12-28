import { SkinPhotoSurfaceCheck } from "../components/SkinPhotoSurfaceCheck";
import { SkinObservationReference } from "../components/SkinObservationReference";
import { DetailDisclosure } from "../components/DetailDisclosure";
import { SectionTitle } from "../components/SectionTitle";
import { skinSurveyQuestions } from "../data/skinSurvey";
import { PrimaryButton } from "../components/PrimaryButton";
import { useEffect, useRef, useState } from "react";
import { ProductExperienceQuestions, blankProductExperience } from "../components/ProductExperienceQuestions";
import { isProductExperienceAvailable, saveProductExperiences, withdrawProductExperiences } from "../services/productExperience";

export function RecheckScreen({
  questions = skinSurveyQuestions,
  feedbackSurveyAnswers,
  handleFeedbackSurveyAnswer,
  saveFeedbackResult,
  feedbackSurveyComplete,
  experienceUserId,
  experienceSkinProfile,
  experienceProducts = [],
}) {
  const [drafts, setDrafts] = useState({});
  const [consented, setConsented] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [failedToSave, setFailedToSave] = useState(false);
  const [availableFor, setAvailableFor] = useState(null);
  const pending = useRef(false);
  const canCollect = Boolean(experienceUserId && availableFor === experienceUserId);

  useEffect(() => {
    if (!experienceUserId) return undefined;
    let active = true;
    isProductExperienceAvailable().then(available => {
      if (active) setAvailableFor(available ? experienceUserId : null);
    }).catch(() => {
      if (active) setAvailableFor(null);
    });
    return () => { active = false; };
  }, [experienceUserId]);

  const clearExperienceStatus = () => {
    setStatus("");
    setFailedToSave(false);
  };

  const selectProduct = (id, used) => {
    setDrafts(previous => {
      if (used) return { ...previous, [id]: blankProductExperience };
      const next = { ...previous };
      delete next[id];
      return next;
    });
    if (used) setConsented(false);
    clearExperienceStatus();
  };

  const changeExperience = (id, field, value) => {
    setDrafts(previous => ({ ...previous, [id]: { ...previous[id], [field]: value } }));
    clearExperienceStatus();
  };

  const saveWithExperience = async () => {
    if (!feedbackSurveyComplete || pending.current) return;
    const responses = consented && canCollect ? experienceProducts.flatMap(product => {
      const answer = drafts[product.id];
      return answer && (answer.lightweight || answer.moisturizingFeel || answer.tightness) ? [{ product, answer }] : [];
    }) : [];
    if (responses.length) {
      pending.current = true;
      setBusy(true);
      try {
        if (!await saveProductExperiences(experienceUserId, responses, experienceSkinProfile)) throw new Error("Could not save product experiences");
      } catch {
        setStatus("사용감 답변을 저장하지 못했어요. 다시 시도하거나 사용감 없이 재검사를 저장할 수 있어요.");
        setFailedToSave(true);
        return;
      } finally {
        pending.current = false;
        setBusy(false);
      }
    }
    saveFeedbackResult();
  };

  const withdrawExperience = async () => {
    if (!canCollect || pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      if (!await withdrawProductExperiences(experienceUserId)) throw new Error("Could not withdraw product experiences");
      setDrafts({});
      setConsented(false);
      setFailedToSave(false);
      setStatus("이전에 보낸 사용감 답변을 철회했어요.");
    } catch {
      setStatus("철회 요청을 처리하지 못했어요. 다시 시도해 주세요.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <section>
      <SectionTitle
        title="현재 피부 상태 다시 확인"
        desc="현재 제품을 쓰는 평소 루틴에서 피부가 어떻게 달라졌는지 같은 기준으로 비교해요."
      />

      <div className="max-w-3xl mx-auto mb-6">
        <div className="bg-gray-50 rounded-3xl p-5 sm:p-6">
          <p className="text-sm text-gray-600 leading-relaxed break-keep">
            평소 사용법을 유지한 상태에서 답해주세요. 문항에 세안 직후나 제품을 바르기 전처럼 특정 시점이 적혀 있으면 그 시점을 기준으로 답해요. 피부 변화는 이전 검사와 비교하고, 제품별 사용감과 함께 다음 루틴을 조정해요.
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
        {canCollect && <ProductExperienceQuestions
          products={experienceProducts}
          drafts={drafts}
          consented={consented}
          onConsent={value => { setConsented(value); clearExperienceStatus(); }}
          onSelect={selectProduct}
          onAnswer={changeExperience}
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
