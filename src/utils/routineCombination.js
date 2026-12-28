import { getIngredientFamilies, hasIntensiveActives } from "./ingredientCompatibility";
import { hasExfoliatingActive } from "./productCatalog";
import { cosmeticProductProfiles } from "../data/cosmeticAddOns";

// Routine-level rules are conservative new-product stacking preferences, not
// claims of chemical incompatibility or a clinical dose-response threshold.
const slots = ["cream", "serum", "toner"];
const relevant = ["acid", "retinoid", "benzoyl", "vitaminC", "niacinamide", "medicine", "unknown"];
export function getRoutineRiskFamilies(product) {
  if (!product) return [];
  const profile = cosmeticProductProfiles[product.id];
  const families = new Set([...getIngredientFamilies(product), ...(profile?.families ?? [])]);
  if (hasExfoliatingActive(product)) families.add("acid");
  const result = [...families].filter(f => relevant.includes(f));
  // Only the existing reviewed high-intensity profile supplies this marker.
  if (profile?.intensity === "high") {
    for (const family of ["niacinamide", "vitaminC"]) {
      if (profile.families.includes(family)) result.push("high:" + family);
    }
  }
  return [...new Set(result)].sort();
}

export function getRoutineStackingRisk(left = [], right = []) {
  const a = new Set(left), b = new Set(right);
  const aIntensive = hasIntensiveActives([...a]), bIntensive = hasIntensiveActives([...b]);
  if ((aIntensive && bIntensive) ||
      (aIntensive && ["medicine", "unknown", "vitaminC"].some(f => b.has(f))) ||
      (bIntensive && ["medicine", "unknown", "vitaminC"].some(f => a.has(f)))) return "active_stacking";
  for (const f of ["niacinamide", "vitaminC"]) {
    if (a.has(f) && b.has(f) && (a.has("high:" + f) || b.has("high:" + f))) return "reviewed_high_intensity_overlap";
  }
  return null;
}

export function getRoutineCombinationRisk(candidate, others = [], context = {}) {
  if (!candidate) return null;
  const families = getRoutineRiskFamilies(candidate);
  const current = [...(context.currentFamilies ?? []), ...(context.rinseOffFamilies ?? [])];
  if (context.uncertainActives?.length) current.push("unknown");
  const currentRisk = getRoutineStackingRisk(families, current);
  if (currentRisk) return currentRisk;
  for (const product of others.filter(Boolean)) {
    if (product.id != null && product.id === candidate.id) return "duplicate_product";
    const risk = getRoutineStackingRisk(families, getRoutineRiskFamilies(product));
    if (risk) return risk;
  }
  return null;
}

// Maximize available compatible slots, then preserve ranked candidate order,
// prioritizing the cream (barrier support), then serum, then optional toner.
// Compress equivalent risk signatures so this scales with large catalogs.
export function chooseCompatibleLeaveOn(pools, context = {}, fixed = []) {
  const grouped = Object.fromEntries(slots.map(slot => {
    const seen = new Set();
    const candidates = (pools[slot] ?? []).filter(p => {
      if (getRoutineCombinationRisk(p, fixed, context)) return false;
      const signature = JSON.stringify(getRoutineRiskFamilies(p));
      if (seen.has(signature)) return false;
      seen.add(signature);
      return true;
    });
    return [slot, [...candidates, null]];
  }));
  let best = {}, bestCount = -1;
  const visit = (index, chosen, count) => {
    if (index === slots.length) {
      if (count > bestCount) { best = { ...chosen }; bestCount = count; }
      return count === slots.length;
    }
    if (count + slots.length - index <= bestCount) return false;
    const slot = slots[index];
    for (const p of grouped[slot]) {
      if (p && getRoutineCombinationRisk(p, [...fixed, ...Object.values(chosen)], context)) continue;
      chosen[slot] = p;
      if (visit(index + 1, chosen, count + Number(Boolean(p)))) return true;
      delete chosen[slot];
    }
    return false;
  };
  visit(0, {}, 0);
  return { toner: best.toner ?? null, serum: best.serum ?? null, cream: best.cream ?? null };
}
