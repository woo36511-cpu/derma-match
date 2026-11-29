import { reviewedSunscreen } from "../data/reviewedSunscreen";
import { isProductAvailable } from "./productCatalog";

export function applyRequestedRoutine(routine, requested, context = {}) {
  if (!requested?.length || !Object.keys(routine.products).length) return routine;
  const sunscreen = requested.includes("sunscreen") && isProductAvailable(reviewedSunscreen) &&
    !context.isSensitive && !context.irritated?.length &&
    !context.ownedProductIds?.has(reviewedSunscreen.id) &&
    !context.personalProductFeedback?.avoided?.has(reviewedSunscreen.id) &&
    !reviewedSunscreen.formulaFamilies.some(family => context.reactionIngredientFamilies?.includes(family))
    ? reviewedSunscreen : null;
  return { ...routine, products: Object.fromEntries(requested.map(slot =>
    [slot, slot === "sunscreen" ? sunscreen : routine.products[slot] ?? null])) };
}
