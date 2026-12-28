import { GuidedFacePhoto } from "../components/GuidedFacePhoto";
import { RoutineReactionComparison } from "../components/CurrentRoutineReview";
import { SectionTitle } from "../components/SectionTitle";
import { getCategoryLabel } from "../utils/productCatalog";
import { feedbackQuestions } from "../data/feedbackQuestions";
import { PrimaryButton } from "../components/PrimaryButton";
import React from "react";
import { ConcernTrackingFields } from "../components/ConcernTracking";
import { ProductUsageFields } from "../components/ProductUsageFields";
import { RecheckAdjustmentFields } from "../components/RecheckAdjustmentFields";

export function FeedbackScreen({
  onSymptomRecheck,
  safetyBlocked,
  continueFeedback,
  onRegister,
  feedbackTargetProducts,
  concernTracking,
  productUsageFeedback,
  handleProductUsageAnswer,
  answers,
  handleAnswer,
  nextLevel,
  nextRoutineInfo,
  isComplete,
}) {
  const reactionRows = feedbackTargetProducts.flatMap(({ product }) => {
    const usage = productUsageFeedback[product.id];
    if (!usage?.status || usage.status === "never_used") return [];
    return [{ product, entry: {
      id: product.id,
      reaction: usage.irritationObserved === true || usage.stopReason === "irritation" || usage.routineReaction === "irritation" ? "irritation" : null,
    } }];
  });
  return (
    <section>
      <SectionTitle
        title="사용 후 피드백"
        desc="현재 쓰는 세안제와 화장품을 기준으로 편한 제품은 유지하고, 불편한 제품만 조정해요."
      />

      <div className="max-w-3xl mx-auto mb-6 rounded-2xl bg-amber-50 p-4 text-sm">
        악화하거나 새 증상이 생겼다면 2주를 채우려고 기다리지 마세요.
        <button onClick={onSymptomRecheck} className="block underline mt-2">증상 변화·악화 재설문</button>
      </div>
      <div className="max-w-3xl mx-auto space-y-5">
        <ConcernTrackingFields questions={concernTracking?.questions} answers={answers} onAnswer={handleAnswer} />
        {onRegister && <button type="button" className="care-secondary" onClick={() => onRegister()}>현재 사용하는 세안제·화장품 추가·수정</button>}
        {!feedbackTargetProducts.length && <p className="text-sm text-slate-600">아직 등록된 제품이 없어요. 실제로 사용 중인 제품이 있다면 추가해 주세요. 사용하지 않았다면 피부 상태만 기록할 수 있어요.</p>}
        {feedbackTargetProducts.length > 0 && (
          <div className="bg-gray-50 border border-gray-100 rounded-3xl p-5 sm:p-6">
            <p className="text-base sm:text-lg font-semibold mb-2">
              실제로 사용한 제품을 확인해주세요
            </p>
            <p className="text-sm text-gray-600 leading-relaxed break-keep mb-5">
              등록한 현재 제품과 지난 추천 제품 중 실제로 사용한 제품을 구분해요.
              사용하지 않은 제품은 효과를 판단하지 않아요.
              사용 세부정보는 아는 항목만 입력해도 돼요. 빠진 정보는 기록 신뢰도에 반영돼요.
            </p>

            <div className="space-y-5">
              {feedbackTargetProducts.map(({ category, product, startedAt }) => {
                const current = productUsageFeedback[product.id]?.status;

                const options = [
                  {
                    label: "꾸준히 사용함",
                    status: "consistent",
                  },
                  {
                    label: "가끔 사용함",
                    status: "occasional",
                  },
                  {
                    label: "사용하다 중단함",
                    status: "stopped",
                  },
                  { label: "전혀 사용하지 않음", status: "never_used" },
                ];

                return (
                  <div
                    key={product.id}
                    className="bg-white border border-gray-100 rounded-2xl p-4"
                  >
                    <p className="font-semibold mb-1">
                      {getCategoryLabel(category)} · {product.name}
                    </p>

                    {startedAt && <p className="text-sm text-slate-600">사용 시작 · {new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" }).format(new Date(startedAt))}</p>}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {options.map((option) => (
                        <button
                          key={option.status}
                          onClick={() =>
                            handleProductUsageAnswer(product.id, {
                              ...option,
                              stoppedEarly: option.status === "stopped" ? true : null,
                              stopReason: null,
                              ...(option.status === "never_used" ? { routineReaction: null, perceivedChange: null, cleansingResult: null, irritationObserved: null, durationDays: null, frequency: null, amount: null, usedAsDirected: null } : {}),
                            })
                          }
                          className={`px-3 py-2 rounded-xl text-sm border transition ${
                            current === option.status
                              ? "bg-black text-white border-black"
                              : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                    <ProductUsageFields productId={product.id} usage={productUsageFeedback[product.id]} onChange={handleProductUsageAnswer} />
                    <RecheckAdjustmentFields product={product} usage={productUsageFeedback[product.id]} onChange={handleProductUsageAnswer} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {reactionRows.length ? <RoutineReactionComparison rows={reactionRows} safetyBlocked={safetyBlocked} /> : <GuidedFacePhoto />}
        {feedbackQuestions.map((q) => (
          <div
            key={q.id}
            role="group"
            aria-labelledby={`feedback-question-${q.id}`}
            className="bg-white border border-gray-100 rounded-3xl shadow-sm p-5 sm:p-6 min-h-[132px]"
          >
            <p id={`feedback-question-${q.id}`} className="text-base sm:text-lg font-semibold leading-relaxed break-keep mb-4">
              {q.q}
            </p>

            <div className="flex flex-wrap gap-2">
              {q.options.map((option) => {
                const active = answers[q.id]?.label === option.label;

                return (
                  <button
                    key={option.label}
                    onClick={() => handleAnswer(q.id, option)}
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
        ))}
      </div>

      <div className="max-w-3xl mx-auto mt-8">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5">
          <p className="text-sm text-gray-500 break-keep mb-2">
            예상 다음 단계
          </p>
          <div className="text-3xl font-bold mb-2">{nextLevel ?? "피부 상태 답변 후 확인"}</div>
          <p className="text-sm text-gray-600 leading-relaxed break-keep">
            {nextRoutineInfo?.label ?? "다음 설문에서 확인한 피부 성향으로 추천해요."}
          </p>
        </div>
      </div>

      <div className="mt-10 flex justify-center">
        <PrimaryButton
          onClick={continueFeedback}
          disabled={!isComplete}
        >
          피부 상태 다시 확인하기
        </PrimaryButton>
      </div>
    </section>
  );
}
