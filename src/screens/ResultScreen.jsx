import { openSkinCosmeticGuidance } from "../utils/analyzeObservationSurvey";
import { RoutinePlan } from "../components/RoutinePlan";
import { RecheckAdjustmentSummary } from "../components/RecheckAdjustmentFields";
import { recheckAdjustmentRows } from "../utils/recheckRoutineAdjustment";
import { RoutineRecheckNotice } from "../components/RoutineRecheckNotice";
import { SectionTitle } from "../components/SectionTitle";
import { FeedbackAdviceCard } from "../components/FeedbackAdviceCard";
import { ingredientsInfo } from "../data/ingredients";
import {
  sortProductsForDisplay,
  filterByLevel,
} from "../utils/recommendationScoring";
import { products } from "../data/products";
import { getCategoryLabel, getProductById, isProductAllowedForContext } from "../utils/productCatalog";
import { ProductCard } from "../components/ProductCard";
import { PrimaryButton } from "../components/PrimaryButton";
import React from "react";
import { DetailDisclosure } from "../components/DetailDisclosure";
import { RoutineSafetyNotice } from "../components/RoutineSafetyNotice";
import { SymptomCareSummary } from "../components/SelfCarePlan";

export function ResultScreen({
  safety, symptomAssessment, onSymptomRecheck, onProcedureGuide,
  nextRoutineInfo,
  nextLevel,
  baseLevel,
  levelChangeMessage,
  feedbackAdvice,
  routineReason,
  nextRoutine, retained, slotReviews, onRegister, adjustmentRows,
  userContext,
  ingredients,
  setStep,
  resetFlow,
}) {
  if (safety?.blocked) return <section className="max-w-3xl mx-auto space-y-6">
    <SymptomCareSummary assessment={symptomAssessment} />
    <RoutineSafetyNotice safety={safety} onRecheck={onSymptomRecheck} />
    <RecheckAdjustmentSummary rows={adjustmentRows} />
    <RoutinePlan retained={retained} slotReviews={slotReviews} blocked onRegister={onRegister} />
    <PrimaryButton onClick={resetFlow}>처음부터 다시</PrimaryButton>
  </section>;
  return (
    <section>
      <SectionTitle
        title={nextRoutineInfo.label}
        desc={nextRoutineInfo.summary}
      />

      <div className="max-w-3xl mx-auto mb-8">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
          <p className="text-sm text-gray-500 break-keep mb-3">
            2주 사용 후 피드백 기준 결과
          </p>
          <div className="flex flex-wrap gap-3 items-center mb-4">
            <div className="text-5xl font-bold">{nextLevel}</div>
            <div className="text-sm sm:text-base text-gray-600 leading-relaxed break-keep">
              기준 단계 {baseLevel} → 다음 단계 {nextLevel}
            </div>
          </div>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed break-keep">
            건조하고 당기면 더 촉촉한 쪽으로, 무겁고 번들거리면 더 가벼운 쪽으로
            이동합니다.
          </p>
          <p className="text-sm sm:text-base text-gray-700 leading-relaxed break-keep mt-3">
            {levelChangeMessage}
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto mb-8 space-y-5"><SymptomCareSummary assessment={symptomAssessment} /><button onClick={onSymptomRecheck} className="underline text-sm">증상 변화·악화 재설문</button></div>
      <FeedbackAdviceCard advice={feedbackAdvice} />
      <RecheckAdjustmentSummary rows={adjustmentRows} />
      <RoutineRecheckNotice />

      <div className="max-w-3xl mx-auto mb-8">
        <DetailDisclosure title="다음 루틴을 추천한 이유">
          <ul className="space-y-2">
            {routineReason.map((text) => (
              <li
                key={text}
                className="text-sm sm:text-base text-gray-700 leading-relaxed break-keep"
              >
                · {text}
              </li>
            ))}
          </ul>
        </DetailDisclosure>
      </div>
      <div className="mb-10">
        <SectionTitle
          title="다음 단계 기본 루틴"
          desc="2주 사용 후 반응을 반영한 다음 추천 루틴입니다."
        />

        <RoutinePlan products={nextRoutine.products} retained={retained} slotReviews={slotReviews} onRegister={onRegister} userContext={userContext} />
      </div>

      {ingredients.length > 0 && <DetailDisclosure title="함께 보기 좋은 성분" className="max-w-3xl mx-auto">
        <p className="mb-4">수분감 단계와 트러블 반응을 함께 반영한 추천입니다.</p>
        <div className="space-y-6">
          {ingredients.map((ingredient) => (
            <div
              key={ingredient}
              className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6"
            >
              <div className="mb-5">
                <p className="text-xl font-bold leading-relaxed break-keep mb-2">
                  {ingredient}
                </p>

                <p className="text-sm sm:text-base text-gray-600 leading-relaxed break-keep mb-3">
                  {ingredientsInfo[ingredient].effect}
                </p>

                {ingredientsInfo[ingredient].recommendFor && (
                  <p className="text-sm sm:text-base text-gray-700 leading-relaxed break-keep mb-2">
                    추천 대상: {ingredientsInfo[ingredient].recommendFor}
                  </p>
                )}

                {ingredientsInfo[ingredient].caution && (
                  <div className="bg-amber-50 rounded-2xl p-3 text-sm text-amber-800 leading-relaxed break-keep">
                    주의: {ingredientsInfo[ingredient].caution}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {sortProductsForDisplay(
                  filterByLevel(
                    products.filter(
                      (product) =>
                        isProductAllowedForContext(product, product.category, userContext) &&
                        product.ingredients.includes(ingredient),
                    ),
                    nextLevel,
                  ),
                  nextLevel,
                ).map((product) => (
                  <ProductCard
                    key={product.id}
                    categoryKey={product.category}
                    product={product}
                    userContext={userContext}
                  />
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {ingredientsInfo[ingredient].target.map((item) => (
                  <span
                    key={item}
                    className="px-3 py-1 rounded-full bg-white border border-gray-200 text-sm text-gray-700"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DetailDisclosure>}

      {onProcedureGuide && <button type="button" className="care-secondary" onClick={onProcedureGuide}>남은 고민의 시술 선택지 보기</button>}
      <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
        <button
          onClick={() => setStep("feedback")}
          className="px-6 py-3 rounded-2xl text-sm sm:text-base font-medium border border-gray-300 bg-white hover:bg-gray-100 transition"
        >
          피드백 다시 선택
        </button>
        <PrimaryButton onClick={resetFlow}>처음부터 다시</PrimaryButton>
      </div>
    </section>
  );
}


export function SavedRecheckResult({ record, retained, slotReviews, onRegister, onRecheck, onHome, onProcedureGuide }) {
  const productsByCategory = Object.fromEntries(Object.entries(record.routine).map(([category, id]) =>
    [category, getProductById(id) ?? null]));
  const removedProducts = (record.productUsagePlan ?? []).filter(item =>
    record.routine[item.category] === item.productId && !productsByCategory[item.category] && item.productNameSnapshot);
  const hasSavedProducts = Object.values(productsByCategory).some(Boolean) || removedProducts.length > 0;
  const savedUsage=record.actualProductUsage ?? [];
  const savedAdjustments=recheckAdjustmentRows(savedUsage.map(row=>({product:{id:row.productId,name:row.productNameSnapshot,category:row.category}})), Object.fromEntries(savedUsage.map(row=>[row.productId,row.actualUsage])));
  const openSkinAdvice = record.observationAssessment?.resolvedObservations?.surfaceObservation === "broken"
    ? openSkinCosmeticGuidance : null;
  const level = value => Number.isFinite(value) ? `${value}단계` : "판단 보류";
  return <section className="mx-auto max-w-3xl space-y-5">
    <SectionTitle title="최근 재검사 결과" desc="재검사 때 저장한 피부 변화와 제품 후보를 다시 확인해요." />
    <p className="care-panel">수분감 {level(record.previousState?.hydrationLevel)} → {level(record.nextState.hydrationLevel)}</p>
    <SymptomCareSummary assessment={record.symptomAssessment} />
    <RecheckAdjustmentSummary rows={savedAdjustments} />
    {openSkinAdvice && <section className="care-panel space-y-2" aria-label="화장품 사용 안내">
      <h2 className="font-bold">화장품 사용 안내</h2>
      <p>{openSkinAdvice}</p>
    </section>}
    {record.changeReasons?.length > 0 && <DetailDisclosure title="루틴을 조정한 이유">
      <ul className="list-disc space-y-2 pl-5">{record.changeReasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>
    </DetailDisclosure>}
    {!hasSavedProducts && <p className="care-panel">이번 재검사에는 저장된 새 제품 후보가 없어요.</p>}
    <section aria-label="저장된 다음 단계 기본 루틴" className="space-y-3">
      <h2 className="text-xl font-bold">다음 단계 기본 루틴</h2>
      <RoutinePlan products={productsByCategory} retained={retained} slotReviews={slotReviews} onRegister={onRegister} blocked={record.symptomAssessment?.blockRoutine} />
      {removedProducts.length > 0 && <ul className="space-y-1 text-sm">{removedProducts.map(item =>
        <li key={item.category}>{getCategoryLabel(item.category)} · {item.productNameSnapshot}</li>)}</ul>}
    </section>
    <div className="flex flex-wrap gap-3">
      <PrimaryButton onClick={onRecheck}>재검사</PrimaryButton>
      {hasSavedProducts && !openSkinAdvice && !record.symptomAssessment?.blockRoutine && onProcedureGuide &&
        <button type="button" className="care-secondary" onClick={onProcedureGuide}>남은 고민의 시술 선택지 보기</button>}
      <button type="button" className="care-secondary" onClick={onHome}>시작 화면</button>
    </div>
  </section>;
}
