import { getProductCareProfile } from "./productCareProfile";
import { readRecheckDetails } from "./recheckRoutineAdjustment";

export function getProductEvidenceSnapshot(product) {
  const evidence = product?.evidence || {};

  return {
    evidenceLevel: evidence.evidenceLevel ?? "unverified",

    officialProductVerified: evidence.officialProductVerified ?? false,

    fullIngredientsVerified: evidence.fullIngredientsVerified ?? false,

    concentrationDisclosure: evidence.concentrationDisclosure ?? "unknown",

    lastVerifiedAt: evidence.lastVerifiedAt ?? null,

    fullIngredientsMarket: evidence.fullIngredientsMarket ?? "unknown",

    domesticFormulaVerified: evidence.domesticFormulaVerified ?? false,
  };
}

export function buildActualUsagePlaceholder() {
  return {
    status: "unknown",
    amount: null,
    frequency: null,
    durationDays: null,
    stoppedEarly: null,
    stopReason: null,
    irritationObserved: null,
    usedAsDirected: null,
  };
}

export function buildProductUsageRecord(
  product,
  category,
  usageFeedback = {},
) {
  const feedback = usageFeedback?.[product.id] || {};

  return {
    productId: product.id,

    productNameSnapshot: product.name,

    productVolumeSnapshot: product.volume ?? null,

    category,

    usageStatus: feedback.status ?? "unknown",

    actualUsage: {
      ...buildActualUsagePlaceholder(),
      status: feedback.status ?? "unknown",
      amount: feedback.amount ?? null,
      frequency: feedback.frequency ?? null,
      durationDays: feedback.durationDays ?? null,
      stoppedEarly: feedback.stoppedEarly ?? null,
      stopReason: feedback.stopReason ?? null,
      irritationObserved: feedback.irritationObserved ?? null,
      usedAsDirected: feedback.usedAsDirected ?? null,
      ...Object.fromEntries(Object.entries(readRecheckDetails(feedback, category)).filter(([, value]) => value !== null)),
    },
  };
}

export function buildProductUsagePlan(
  productsByCategory = {},
  skinType = "",
  startedAt = null,
) {
  return Object.entries(productsByCategory)
    .filter(([, product]) => !!product)
    .map(([category, product]) => {
      let recommendedAmount = product.usageAmount?.normal ?? null;

      if (skinType.includes("지성") || skinType.includes("수부지")) {
        recommendedAmount = product.usageAmount?.oily ?? recommendedAmount;
      } else if (skinType.includes("건성")) {
        recommendedAmount = product.usageAmount?.dry ?? recommendedAmount;
      }

      return {
        productId: product.id,

        productNameSnapshot: product.name,

        productVolumeSnapshot: product.volume ?? null,

        category,
        startedAt,

        recommendationSnapshot: {
          hydrationLevel: product.hydrationLevel ?? null,

          careProfile: getProductCareProfile(product),

          evidence: getProductEvidenceSnapshot(product),

          recommendedAmount,

          recommendedTiming: product.usage?.when ?? null,

          catalogAuditDate: product.catalogAudit?.reviewedAt ?? null,

          formulaStatus: product.catalogAudit?.formulaStatus ?? null,
        },

        // 실제 사용 데이터는
        // 사용자가 답하기 전까지 추정하지 않음
        actualUsage: {
          ...buildActualUsagePlaceholder(),
        },
      };
    });
}
