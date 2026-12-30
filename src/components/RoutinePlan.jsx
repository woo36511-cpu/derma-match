import { chooseCompatibleLeaveOn } from "../utils/routineCombination";
import { changedProductOptions, productChangeQuestions } from "../data/productChangeSurvey";
import { getRoutineLookupProduct } from "../utils/routineLookup";
import { requestedRoutineSlots } from "../data/routineSurveyContext";
import { getCurrentRoutineProduct, getExactCatalogProduct } from "../utils/currentRoutineReview";
import { avoidPersonalProduct } from "../utils/personalProductFeedback";
import { ProductCard, ProductUsageStart } from "./ProductCard";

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

export function getRoutineSlot(product) {
  return product?.category === "moisturizer" ? "cream" : product?.category;
}

const reviewReasons = {
  heavy: "바른 직후 무겁거나 끈적였다고 답했어요.",
  wash_tight: "세안 직후 당겼다고 답했어요.",
  moisture_tight: "바른 뒤에도 당김이 남았다고 답했어요.",
  irritation: "사용 후 따갑거나 붉어졌다고 기록했어요.",
};

export function getRoutineSlotReviews(entries = [], feedback, answers = {}) {
  const currentProducts = entries.map(getCurrentRoutineProduct).filter(Boolean);
  const resolve = (id, label) => {
    const exact = getRoutineLookupProduct(id);
    if (exact) return [exact];
    const category = changedProductOptions.find(option => option.label === label)?.value;
    return currentProducts.filter(product => product.category === category);
  };
  const reviews = {};
  for (const entry of entries) {
    const product = getCurrentRoutineProduct(entry);
    const slot = getRoutineSlot(product);
    if (!slot || !Object.hasOwn(requestedRoutineSlots, slot)) continue;
    const previousIrritation = avoidPersonalProduct(getExactCatalogProduct(product), feedback);
    const reason = reviewReasons[entry.reaction] ?? (previousIrritation ? "이 제품에 이전 자극 기록이 있어요." : null);
    if (!reason) continue;
    const review = reviews[slot] ?? { items: [], irritation: false };
    review.items.push({ id: product.id, name: product.name, reason, priority: entry.reaction === "irritation" ? 2 : 0 });
    review.irritation ||= entry.reaction === "irritation" || previousIrritation;
    reviews[slot] = review;
  }
  const addEvidence = (product, reason, priority, irritation) => {
    const slot = getRoutineSlot(product);
    if (!slot || !Object.hasOwn(requestedRoutineSlots, slot)) return;
    const review = reviews[slot] ?? { items: [], irritation: false };
    const existing = review.items.find(item => item.id === product.id);
    if (existing) {
      existing.reason += " " + reason;
      existing.priority = Math.min(4, Math.max(existing.priority, priority) + 1);
    } else review.items.push({ id: product.id, name: product.name, reason, priority });
    review.irritation ||= irritation;
    reviews[slot] = review;
  };
  for (const product of resolve(answers.reactionProductId, answers.reactionProduct)) {
    const direct = product.id === answers.reactionProductId;
    addEvidence(product, direct ? "설문에서 이 제품을 바를 때 자극이 있었다고 답했어요."
      : "자극이 있던 종류로 답했고 이 단계에 등록된 제품이에요.", direct ? 4 : 1, true);
  }
  const change = productChangeQuestions[1].options.filter(option =>
    !["better", "unknown"].includes(option.value) && answers.changedReaction?.includes(option.label));
  if (change.length) {
    const irritation = change.some(option => ["red", "sting"].includes(option.value));
    for (const product of resolve(answers.changedProductId, answers.changedProduct)) {
      const direct = product.id === answers.changedProductId;
      addEvidence(product, direct ? "이 제품을 바꾼 뒤 불편한 변화가 생겼다고 답했어요."
        : "불편한 변화 직전에 바꾼 종류로 답했어요.", direct ? 2 : 1, irritation);
    }
  }
  return reviews;
}

export function RoutinePlan({ products = {}, retained = [], slotReviews = {}, requested, declaredSunscreen, blocked, onRegister, userContext, renderAfterProduct, usageStart }) {
  const suspects = Object.values(slotReviews).flatMap(review => review.items).filter(item => item.priority > 0);
  const highestPriority = Math.max(0, ...suspects.map(item => item.priority));
  const leading = suspects.filter(item => item.priority === highestPriority);
  const proposedBySlot = Object.fromEntries(slots.map(([slot]) => {
    const review = slotReviews[slot];
    const p = review?.alternative ?? (blocked || review?.irritation ? null : products[slot]);
    return [slot, p && !review?.items.some(item => item.id === p.id || item.name === p.name) ? p : null];
  }));
  const layers = chooseCompatibleLeaveOn(Object.fromEntries(["toner","serum","cream"].map(slot => [slot, proposedBySlot[slot] ? [proposedBySlot[slot]] : []])), userContext ?? {}, [proposedBySlot.cleanser]);
  return <>
    {leading.length > 0 && <section aria-label="불편의 원인 후보" className="space-y-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
      <h3 className="font-bold">{leading.length === 1 ? "가장 먼저 의심되는 제품" : "함께 확인할 원인 후보"}</h3>
      <ul className="space-y-1">{leading.map(item => <li key={item.id}><strong>{item.name}</strong> · {item.reason}</li>)}</ul>
      <p className="text-xs">{leading.length > 1 ? "지금 답변으로는 이 후보들의 우선순위가 같아요." : "답변과 사용 기록에서 확인된 연관성을 기준으로 골랐어요."}</p>
    </section>}
    <div className="grid gap-2 rounded-xl bg-forest-50 p-4 text-sm text-forest-900">
      <p><strong>아침</strong> · 세안제 → 토너 → 세럼 → 크림 → 선크림</p>
      <p><strong>저녁</strong> · 세안제 → 토너 → 세럼 → 크림</p>
      <p className="text-xs">토너·세럼은 필요할 때 추가해요. 보류로 표시된 단계는 새 제품을 시작하기 전에 안내를 확인해요.</p>
    </div>
    <div className="grid items-start gap-3 sm:grid-cols-2">
      {slots.map(([slot, label], index) => {
        const current = retained.filter(product => getRoutineSlot(product) === slot);
        const review = slotReviews[slot];
        const proposed = proposedBySlot[slot];
        const candidate = Object.hasOwn(layers, slot) ? layers[slot] : proposed;
        const sunscreenWithoutName = slot === "sunscreen" && declaredSunscreen && !current.length;
        return <section key={slot} aria-label={label + " 단계"} className="min-w-0 space-y-2 rounded-xl border border-line p-3">
          <h3 className="font-bold"><span aria-hidden="true" className="mr-2 text-xs text-forest-800">0{index + 1}</span>{label}</h3>
          <p className="text-xs text-slate-600">{actions[slot]}</p>
          {sunscreenWithoutName && <p className="text-sm text-slate-700">선크림을 쓰고 있다고 답했어요. 제품명을 등록하면 이 단계에서 확인할 수 있어요.</p>}
          {review?.items.length > 0 && <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
            <p className="font-semibold">{review.irritation ? "기존 제품 · 자극 기록" : "기존 제품 · 교체 검토"}</p>
            {review.items.map(item => <p key={item.id}><strong>{item.name}</strong> · {item.reason}</p>)}
          </div>}
          {current.map(product => <div key={product.id} className="space-y-1">
            <p className="text-sm font-semibold text-forest-800">{blocked ? "등록된 제품 · 사용 여부 점검" : product.retentionStatus ?? "사용 중 · 유지"}</p>
            <ProductCard categoryKey={slot} product={product} />
          </div>)}
          {candidate && !current.some(product => product.id === candidate.id || product.name === candidate.name) && <section
            aria-label={review?.alternative ? "불편했던 기본 제품 대안" : undefined} className="space-y-2">
            <p className="text-sm font-semibold text-forest-800">{review ? "새 제품 · 대체 후보" : current.length || sunscreenWithoutName ? "새 제품 비교" : "새 추천"}</p>
            {review?.alternative && <p className="text-sm">이 단계 하나만 비교해요. 사용감에는 개인차가 있어요.</p>}
            <ProductCard categoryKey={slot} product={candidate} userContext={slot !== "sunscreen" && userContext ? { ...userContext, slot } : undefined} />
            {candidate.ingredientDisclosure && <a className="text-sm underline" href={candidate.ingredientDisclosure}
              target="_blank" rel="noreferrer">국내 판매처 전성분 고시 보기</a>}
            {!blocked && <ProductUsageStart product={candidate} category={slot} usageStart={usageStart} />}
            {renderAfterProduct?.(slot, candidate)}
          </section>}
          {!candidate && (blocked || review || !current.length) && <>
            <p className="text-sm text-slate-700">{blocked || (review?.irritation && !review.checked) ? "보류 · 현재 자극이 가라앉았는지 먼저 확인해요."
              : review?.irritation ? "현재 확인된 조건에 맞는 대체 후보가 없어요."
               : proposed && !candidate ? "다른 단계와 함께 사용하기 적합한 조합이 확인되지 않아 보류했어요."
              : requested?.length && !requested.includes(slot) ? "이 단계는 새 추천을 선택하지 않았어요."
              : "지금 조건에 맞는 새 제품 후보가 없어요."}</p>
          </>}
          {onRegister && <button type="button" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-900 underline sm:min-h-0" onClick={() => onRegister(slot)}>
            {current.length || review?.items.length ? `등록한 ${label} 관리하기` : `사용 중인 ${label} 등록하기`}
          </button>}
        </section>;
      })}
    </div>
  </>;
}
