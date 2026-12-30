// Recheck inputs describe this user's experience, not measured product effects.
export const actualRecheckUse = ["consistent", "occasional"];
export const routineReactionValues = ["comfortable", "wash_tight", "heavy", "moisture_tight", "later_oil", "irritation", "unsure"];
export const perceivedChangeValues = ["better", "same", "worse", "unknown"];
export const cleansingResultValues = ["clean", "residue", "unknown"];
const valid = (value, allowed) => allowed.includes(value) ? value : null;
export const recheckSlot = category => ({
  cleanser:"cleanser",gel_cleanser:"cleanser",cleansing_milk:"cleanser",cleansing_oil:"cleanser",
  cleansing_water:"cleanser",cleansing_powder:"cleanser",bha_cleanser:"cleanser",enzyme_cleanser:"cleanser",
  moisturizer:"cream",cream:"cream",toner:"toner",serum:"serum",sunscreen:"sunscreen",
})[category];
export function recheckReaction(usage, prior = null) {
  if (!usage || ![...actualRecheckUse, "stopped"].includes(usage.status)) return null;
  if (usage.irritationObserved === true || usage.stopReason === "irritation" || usage.routineReaction === "irritation" || prior === "irritation") return "irritation";
  return valid(usage.routineReaction, routineReactionValues) ?? prior ?? null;
}
export function readRecheckDetails(usage, category) {
  if (![...actualRecheckUse, "stopped"].includes(usage?.status)) return {routineReaction:null, perceivedChange:null, cleansingResult:null};
  const reaction = valid(usage.routineReaction, routineReactionValues);
  const wash = recheckSlot(category) === "cleanser";
  return {
    routineReaction: (reaction === "wash_tight" && !wash) || (wash && ["heavy","moisture_tight","later_oil"].includes(reaction)) ? null : reaction,
    perceivedChange: valid(usage.perceivedChange, perceivedChangeValues),
    cleansingResult: wash ? valid(usage.cleansingResult, cleansingResultValues) : null,
  };
}
// Existing registered entries are not silently edited. Reconcile only this recommendation
// and saved recheck display; known adverse reactions cannot be overwritten by comfort.
export function reconcileRecheckEntries(entries, targets, usage, resolve) {
  const active = new Map(entries.map(entry => [entry.id, entry]));
  const stoppedIrritation = [];
  for (const target of targets) {
    const answer = usage[target.product.id];
    if (!answer?.status) continue;
    const entry = target.currentEntry ?? active.get(target.product.id) ?? {id:target.product.id, reaction:null};
    if (["stopped","never_used"].includes(answer.status)) {
      active.delete(entry.id);
      if (answer.status === "stopped" && recheckReaction(answer, entry.reaction) === "irritation" && resolve(entry)) stoppedIrritation.push({...entry,reaction:"irritation"});
      continue;
    }
    if (actualRecheckUse.includes(answer.status) && resolve(entry)) {
      active.set(entry.id,{...entry,reaction:recheckReaction(answer,entry.reaction)});
    }
  }
  return {active:[...active.values()],review:[...active.values(),...stoppedIrritation]};
}
export function recheckAdjustmentRows(targets, usage) {
  return targets.flatMap(({product, currentEntry}) => {
    const a=usage[product.id];
    if (!a?.status || a.status==="never_used") return [];
    const reaction=recheckReaction(a, currentEntry?.reaction);
    let action="관찰 유지", detail="사용 기간과 불편한 시점·부위를 더 확인해요. 피부 변화만으로 제품 효과를 단정하지 않아요.";
    if (reaction==="irritation") { action="자극 우선 확인"; detail="불편했던 제품은 쉬고, 증상이 지속되거나 악화되면 진료를 고려해요."; }
    else if (a.status==="stopped") { action="중단 기록"; detail="이미 중단한 제품이에요. 중단 이유를 확인한 뒤 필요한 대안만 비교해요."; }
    else if (reaction==="wash_tight") { action="세안 조정"; detail="세안 횟수·물 온도·문지르는 정도를 확인하고 당김이 반복되면 부담이 적은 세안제를 비교해요."; }
    else if (reaction==="heavy") { action="사용량·제형 조정"; detail="안내 범위 안에서 바르는 양과 부위를 확인하고 여전히 무겁다면 가벼운 제형을 비교해요. 선크림은 권장량을 임의로 줄이지 않아요."; }
    else if (reaction==="moisture_tight") { action="보습 비교"; detail="당기는 부위와 지속 시간을 확인하고 필요한 보습감만 비교해요."; }
    else if (recheckSlot(product.category)==="cleanser" && a.cleansingResult==="residue") { action="세안 방법 확인"; detail="메이크업·선크림 사용 여부와 세안 방법을 확인해요. 자동으로 세안 강도를 높이거나 이중 세안을 권하지 않아요."; }
    else if (a.usedAsDirected===false || a.amount==="more" || a.amount==="less") { action="사용법 먼저 확인"; detail="안내된 사용법·권장량과 실제 사용법이 달랐다고 기록했어요. 제품에 맞는 사용법을 먼저 확인한 뒤 필요할 때만 바꿔요."; }
    else if (reaction==="comfortable" && a.perceivedChange!=="worse") { action="현재 제품 유지"; detail="사용감이 편안하다고 답했어요. 다른 제품까지 한꺼번에 바꿀 필요는 없어요."; }
    return [{id:product.id,name:product.name,action,detail}];
  });
}

// The initial survey's requested slots are not a permanent limit on rechecks.
export function recheckSelectionPreferences(requested, context, preferences, observedSkin) {
  const suppressedSlots = new Set(preferences.suppressedSlots);
  // Sunscreen is tracked separately from rowsBySlot in the current-routine context.
  if (context.comfortableSunscreen) suppressedSlots.add("sunscreen");
  for (const slot of requested ?? []) {
    if (!context.rowsBySlot[slot]?.length && !(slot === "sunscreen" && context.comfortableSunscreen)) suppressedSlots.delete(slot);
  }
  if (observedSkin?.surfaceObservation === "flakes") suppressedSlots.delete("cream");
  const requestedSlots = requested?.length ? [...new Set([...requested, ...Object.keys(context.slotReactions),
    ...(observedSkin?.surfaceObservation === "flakes" ? ["cream"] : [])])] : requested;
  return { requestedSlots, suppressedSlots };
}

// Reopening a historical result must not borrow unrelated products or reactions
// from today's registered routine. Manual products retain their saved identity.
export function reconcileSavedRecheckEntries(rows, resolve) {
  const targets = rows.map(row => {
    const id = row.productId;
    const currentEntry = typeof id === "string" && id.startsWith("manual:")
      ? {id, name: row.productNameSnapshot, category: id.split(":")[1], reaction: null}
      : {id, reaction: null};
    return {product: {id}, currentEntry};
  });
  return reconcileRecheckEntries([], targets, Object.fromEntries(rows.map(row => [row.productId, row.actualUsage])), resolve);
}
