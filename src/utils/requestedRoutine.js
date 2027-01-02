import { reviewedSunscreen } from "../data/reviewedSunscreen";
import { getFacialUseIssue } from "./productEvidence";
import { isProductAvailable } from "./productCatalog";
import { getRankedProductCandidates } from "./routineRecommendation";
import { getIngredientFamilies } from "./ingredientCompatibility";

// Use the same existing individual avoidance rules for the fixed sunscreen
// fallback and the stopped-product replacement. This is not an allergy diagnosis.
export function isReviewedSunscreenAllowed(context = {}) {
  const id = reviewedSunscreen.id;
  return isProductAvailable(reviewedSunscreen) && !getFacialUseIssue(reviewedSunscreen) &&
    !context.ownedProductIds?.has(id) && !context.personalProductFeedback?.avoided?.has(id) &&
    context.reactionProductId !== id &&
    !reviewedSunscreen.formulaFamilies.some(family => context.reactionIngredientFamilies?.includes(family));
}

export function applyRequestedRoutine(routine, requested, context = {}) {
  if (!Object.keys(routine.products).length) return routine;
  const wantsSunscreen = requested?.length ? requested.includes("sunscreen") : !context.comfortableSunscreen;
  let sunscreen = null;
  if (wantsSunscreen && !context.isSensitive && !context.irritated?.length && !context.suppressedSlots?.has("sunscreen")) {
    const avoids = id => context.ownedProductIds?.has(id) || context.personalProductFeedback?.avoided?.has(id) ||
      context.reactionProductId === id;
    const hasReactionFamily = families => families.some(family => context.reactionIngredientFamilies?.includes(family));
    sunscreen = getRankedProductCandidates("sunscreen", routine.hydrationLevel, context).find(product =>
      !product.legacyLookupIds?.some(avoids) && !hasReactionFamily(getIngredientFamilies(product))) ?? null;
    if (!sunscreen && isReviewedSunscreenAllowed(context)) sunscreen = reviewedSunscreen;
  }
  if (!requested?.length) return sunscreen ? { ...routine, products: { ...routine.products, sunscreen } } : routine;
  return { ...routine, products: Object.fromEntries(requested.map(slot =>
    [slot, slot === "sunscreen" ? sunscreen : routine.products[slot] ?? null])) };
}
