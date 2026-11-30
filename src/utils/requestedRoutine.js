import { reviewedSunscreen } from "../data/reviewedSunscreen";
import { getFacialUseIssue } from "./productEvidence";
import { isProductAvailable } from "./productCatalog";

export function applyRequestedRoutine(routine, requested, context = {}) {
  if (!Object.keys(routine.products).length) return routine;
  const sunscreen = (requested?.length ? requested.includes("sunscreen") : !context.comfortableSunscreen) && isProductAvailable(reviewedSunscreen) && !getFacialUseIssue(reviewedSunscreen) &&
    !context.isSensitive && !context.irritated?.length &&
    !context.ownedProductIds?.has(reviewedSunscreen.id) &&
    !context.personalProductFeedback?.avoided?.has(reviewedSunscreen.id) &&
    !reviewedSunscreen.formulaFamilies.some(family => context.reactionIngredientFamilies?.includes(family))
    ? reviewedSunscreen : null;
  if (!requested?.length) return sunscreen ? { ...routine, products: { ...routine.products, sunscreen } } : routine;
  return { ...routine, products: Object.fromEntries(requested.map(slot =>
    [slot, slot === "sunscreen" ? sunscreen : routine.products[slot] ?? null])) };
}
