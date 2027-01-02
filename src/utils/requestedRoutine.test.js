import { reviewedSunscreen } from "../data/reviewedSunscreen";
import { isReviewedSunscreenAllowed } from "./requestedRoutine";

test("fixed sunscreen candidate retains the current eligible default and excludes recorded personal avoidance", () => {
  expect(isReviewedSunscreenAllowed()).toBe(true);
  expect(isReviewedSunscreenAllowed({ personalProductFeedback: { avoided: new Set([reviewedSunscreen.id]) } })).toBe(false);
  expect(isReviewedSunscreenAllowed({ personalProductFeedback: { avoided: new Set(["unrelated-id"]) } })).toBe(true);
});

test("fixed sunscreen candidate respects the existing exact reaction and ownership rules", () => {
  expect(isReviewedSunscreenAllowed({ reactionProductId: reviewedSunscreen.id })).toBe(false);
  expect(isReviewedSunscreenAllowed({ ownedProductIds: new Set([reviewedSunscreen.id]) })).toBe(false);
  expect(isReviewedSunscreenAllowed({ reactionIngredientFamilies: ["niacinamide"] })).toBe(false);
  expect(isReviewedSunscreenAllowed({ reactionIngredientFamilies: [] })).toBe(true);
});
