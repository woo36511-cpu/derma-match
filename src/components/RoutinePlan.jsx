import { requestedRoutineSlots } from "../data/routineSurveyContext";
import { getCurrentRoutineProduct, getExactCatalogProduct } from "../utils/currentRoutineReview";
import { avoidPersonalProduct } from "../utils/personalProductFeedback";
import { ProductCard } from "./ProductCard";

const slots = Object.entries(requestedRoutineSlots);
const actions = {
  cleanser: "미온수로 부드럽게 세안해요.",
  toner: "세안 뒤 필요할 때 가볍게 발라요.",
  serum: "토너 다음, 보습 크림 전에 발라요.",
  cream: "당기는 부위부터 얇게 발라요.",
  sunscreen: "아침 기초 관리 마지막에 발라요.",
};

export function getRecordedRoutineCards(entries = [], feedback) {
  return entries.flatMap(entry => {
    if (![null, undefined, "comfortable", "later_oil"].includes(entry.reaction)) return [];
    const product = getCurrentRoutineProduct(entry);
    if (!product) return [];
    const catalog = getExactCatalogProduct(product);
    if (avoidPersonalProduct(catalog, feedback)) return [];
    const pending = entry.reaction == null;
    return [{ ...product, ...catalog, link: product.officialUrl,
      retentionStatus: pending ? "사용 중 · 사용감 확인" : "사용 중 · 유지",
      shortReason: pending ? "사용감을 기록하면 유지 여부를 판단하는 데 반영해요." : "편안하게 사용한 기록이 있어요." }];
  });
}

export function RoutinePlan({ products = {}, retained = [], requested, declaredSunscreen, blocked, onRegister, userContext, renderAfterProduct }) {
  return <>
    <div className="grid gap-2 rounded-xl bg-forest-50 p-4 text-sm text-forest-900">
      <p><strong>아침</strong> · 세안제 → 토너 → 세럼 → 크림 → 선크림</p>
      <p><strong>저녁</strong> · 세안제 → 토너 → 세럼 → 크림</p>
      <p className="text-xs">토너·세럼은 필요할 때 추가해요. 보류로 표시된 단계는 새 제품을 시작하기 전에 안내를 확인해요.</p>
    </div>
    <div className="grid items-start gap-3 sm:grid-cols-2">
      {slots.map(([slot, label], index) => {
        const current = retained.filter(product => (product.category === "moisturizer" ? "cream" : product.category) === slot);
        const candidate = blocked ? null : products[slot];
        const sunscreenWithoutName = slot === "sunscreen" && declaredSunscreen && !current.length;
        return <section key={slot} aria-label={label + " 단계"} className="space-y-2 rounded-xl border border-line p-3">
          <h3 className="font-bold"><span aria-hidden="true" className="mr-2 text-xs text-forest-800">0{index + 1}</span>{label}</h3>
          <p className="text-xs text-slate-600">{actions[slot]}</p>
          {sunscreenWithoutName && <p className="text-sm text-slate-700">선크림을 쓰고 있다고 답했어요. 제품명을 등록하면 이 단계에서 확인할 수 있어요.</p>}
          {current.map(product => <div key={product.id} className="space-y-1">
            <p className="text-sm font-semibold text-forest-800">{blocked ? "등록된 제품 · 사용 여부 점검" : product.retentionStatus ?? "사용 중 · 유지"}</p>
            <ProductCard categoryKey={slot} product={product} />
          </div>)}
          {candidate && !current.some(product => product.id === candidate.id || product.name === candidate.name) && <>
            <p className="text-sm font-semibold text-forest-800">{current.length || sunscreenWithoutName ? "새 제품 비교" : "새 추천"}</p>
            <ProductCard categoryKey={slot} product={candidate} userContext={slot !== "sunscreen" && userContext ? { ...userContext, slot } : undefined} />
            {renderAfterProduct?.(slot, candidate)}
          </>}
          {!candidate && (blocked || !current.length) && <>
            <p className="text-sm text-slate-700">{blocked ? "보류 · 피부 상태를 먼저 확인해요."
              : requested?.length && !requested.includes(slot) ? "이 단계는 새 추천을 선택하지 않았어요."
              : "지금 조건에 맞는 새 제품 후보가 없어요."}</p>
          </>}
          {onRegister && <button type="button" className="text-sm font-semibold text-forest-900 underline" onClick={() => onRegister(slot)}>
            {current.length ? `등록한 ${label} 관리하기` : `사용 중인 ${label} 등록하기`}
          </button>}
        </section>;
      })}
    </div>
  </>;
}
