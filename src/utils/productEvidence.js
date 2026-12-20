import { isDiscontinued } from "./discontinuedProducts";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue.js";

export const PRODUCT_CARE_AXES = ["hydrationSupport", "lightweightFit", "soothingSupport", "congestionSupport", "barrierSupport"];
export const RECOMMENDATION_RULE_VERSION = "verified-product-fit-v6-facial-use";

// Product 53 is marketed as a body moisturizer. The domestic product page
// does not establish facial use for the cataloged 473 ml formula.
const unresolvedFacialUseIds = new Set(["53"]);
const bodyOnly = /바디\s*전용|몸\s*전용|신체\s*전용|\bbody[ _-]*only\b/i;
const bodyCare = /바디|전신|\bbody(?:\b|care|lotion|wash|cream|gel|balm|oil)/i;

export function getFacialUseIssue(product) {
  if (!product) return null;
  const scope = product.usageArea;
  const purpose = [product.name, product.category, product.description, product.usage?.when].join(" ");
  if (scope === "body_only" || bodyOnly.test(purpose)) return "바디 전용 제품";
  const adultScopeIssue = getAdultFacialScopeIssue(product);
  if (adultScopeIssue) return adultScopeIssue;
  if (scope === "face" || scope === "face_and_body") return null;
  if (scope === "unverified" || unresolvedFacialUseIds.has(String(product.id)) || bodyCare.test(purpose)) {
    return "얼굴 사용 범위 확인 부족";
  }
  return null;
}

// Verification describes product identity/formula data. It is not clinical efficacy.
export function getProductEvidenceStatus(product) {
  const evidence = product?.evidence ?? {};
  const sources = (evidence.sources ?? []).filter(source => String(source.sourceType).startsWith("official_") && /^https?:\/\//.test(source.url ?? ""));
  const formulaVerified = evidence.officialProductVerified === true && evidence.domesticFormulaVerified === true && evidence.fullIngredientsVerified === true && Array.isArray(product?.fullIngredients) && product.fullIngredients.length > 0 && sources.length > 0;
  const recheckHold = product?.catalogAudit?.status === "recheck_hold";
  const profileReviewed = !recheckHold && product?.catalogAudit?.careProfileSource === "internal_conservative_assessment" && PRODUCT_CARE_AXES.every(key => typeof product?.careProfile?.[key] === "number" && Number.isFinite(product.careProfile[key]) && product.careProfile[key] >= 0 && product.careProfile[key] <= 10);
  const issues = [];
  if (!formulaVerified) issues.push("국내 제품·전성분 확인 부족");
  if (!profileReviewed) issues.push(recheckHold ? "제품별 추천 재검수 보류" : "제품별 적합도 평가 근거 부족");
  const facialUseIssue = getFacialUseIssue(product);
  if (facialUseIssue) issues.push(facialUseIssue);
  const currentReviewBlocked = Boolean(product?.qualificationReviewBlock);
  if (currentReviewBlocked) issues.push("현행 제품 근거 재검수 필요");
  const available = product?.isAvailable !== false && !isDiscontinued(product);
  if (!available) issues.push("현재 추천 대상에서 제외된 제품");
  return { formulaVerified, profileReviewed, eligible: formulaVerified && profileReviewed && available && !facialUseIssue && !currentReviewBlocked,
    sources, lastVerifiedAt: evidence.lastVerifiedAt ?? null, issues,
    assessmentBasis: "internal_conservative_assessment", clinicalEfficacyValidated: false };
}
