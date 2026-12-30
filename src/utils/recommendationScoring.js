import { getSurveyCautionFit } from "./surveyCautionFit";
import formulaFit from "./dailyFormulaFit";
import { getCleanserReviewedComparison } from './cleanserReviewedComparison';
import { classifyCleanser } from './cleanserTaxonomy';
import { getApprovedExperienceFit } from "./approvedExperienceFit";
import { getReactionIngredientFit } from "./reactionIngredientFit";
import { preferComparablePrice } from "./pricePreference";
import { getPersonalBasicFit } from "./personalProductFeedback";
import { RECOMMENDATION_RULE_VERSION, getProductEvidenceStatus } from "./productEvidence";
import { getProductCareProfile } from "./productCareProfile";
import { hasExfoliatingActive } from "./productCatalog";
import { getReviewedProductObservation, OBSERVATION_FIT_BONUS } from "./reviewedProductObservations";
import { getCleanserTargetLevel, getRoutineFitSignals } from "./routineFitContext";
import { getFormulaCombinationResearch, getMoisturizerAdjunctResearch, getCombinationRolePreference } from "./ingredientCombinationResearch";

const minimumReviewReports = 20;

function getReportedUseFit(product, evidence, textureNeed, hydrationNeed) {
  const audit = product.catalogAudit;
  const summary = audit?.reviewExperience;
  if (!evidence.eligible || !summary?.formulaReviewedAt ||
      summary.formulaReviewedAt !== audit.reviewedAt || summary.volume !== product.volume ||
      !Array.isArray(summary.sources) || !summary.sources.length) return 0;
  let sourceCount = 0;
  for (const source of summary.sources) {
    if (!/^https:\/\//i.test(source?.url ?? "") || !Number.isSafeInteger(source.count) ||
        source.count <= 0 || !Number.isFinite(Date.parse(source.from)) ||
        !Number.isFinite(Date.parse(source.through)) || Date.parse(source.from) > Date.parse(source.through)) return 0;
    sourceCount += source.count;
  }
  const signal = (reports, need) => {
    const { positive, negative } = reports ?? {};
    if (!Number.isSafeInteger(positive) || positive < 0 || !Number.isSafeInteger(negative) || negative < 0) return 0;
    const total = positive + negative;
    if (total < minimumReviewReports || total > sourceCount || !Number.isFinite(need)) return 0;
    return (positive - negative) / total * Math.max(0, Math.min(need, 10)) / 10;
  };
  // Self-reported feel gets a small fit adjustment after formula and suitability review.
  return 0.25 * (signal(summary.lightweight, textureNeed) + signal(summary.moisturizingFeel, hydrationNeed));
}

export function getCareNeedMatchScore(product, careNeeds = {}) {
  if (!product) return 0;

  const {
    hydrationNeed = 0,
    lightTextureNeed = 0,
    soothingNeed = 0,
    congestionCareNeed = 0,
    inflammationCareNeed = 0,
    barrierCareNeed = 0,
  } = careNeeds || {};

  const profile = getProductCareProfile(product);

  const recoveryNeed = Math.max(soothingNeed, inflammationCareNeed);
  const category = product.category || "";
  const isCleanser = [
    "cleanser",
    "cleansing_oil",
    "cleansing_milk",
    "gel_cleanser",
    "bha_cleanser",
    "enzyme_cleanser",
  ].includes(category);

  const isLeaveOn = ["toner", "serum", "cream"].includes(category);

  const categoryWeights = isCleanser
    ? {
        hydration: 0.12,
        lightweight: 0.28,
        soothing: 0.12,
        congestion: 0.26,
        barrier: 0.12,
      }
    : category === "cream"
      ? {
          hydration: 0.26,
          lightweight: 0.16,
          soothing: 0.18,
          congestion: 0.12,
          barrier: 0.28,
        }
      : {
          hydration: 0.24,
          lightweight: 0.22,
          soothing: 0.2,
          congestion: 0.22,
          barrier: 0.12,
        };

  let score = 0;

  // 필요한 정도가 높을수록
  // 해당 제품 능력치의 영향도도 커짐
  score += hydrationNeed * profile.hydrationSupport * categoryWeights.hydration;

  score +=
    lightTextureNeed * profile.lightweightFit * categoryWeights.lightweight;

  score += soothingNeed * profile.soothingSupport * categoryWeights.soothing;

  score +=
    congestionCareNeed * profile.congestionSupport * categoryWeights.congestion;

  // 피부가 예민하거나 염증 신호가 높으면
  // 장벽 지원 능력도 중요하게 반영
  score +=
    Math.max(recoveryNeed, barrierCareNeed) *
    profile.barrierSupport *
    categoryWeights.barrier;

  // 염증 신호가 높은 사람에게
  // 각질 기능성 제품을 화장품 기본 루틴으로
  // 과하게 밀어주지 않도록 패널티
  if (inflammationCareNeed >= 6 && hasExfoliatingActive(product)) {
    score -= 25;
  }

  // 염증/민감 신호가 높은데
  // 민감 안전 제품이 아니라면 추가 패널티
  if (inflammationCareNeed >= 6 && !product.sensitivitySafe) {
    score -= 15;
  }

  if (isLeaveOn && barrierCareNeed >= 7 && profile.barrierSupport <= 2) {
    score -= 8;
  }

  if (isCleanser && hydrationNeed >= 7 && profile.lightweightFit <= 3 && product.catalogAudit?.internalAssessment?.textureBasis !== 'unconfirmed_no_ranking_contribution') {
    score -= 5;
  }

  return score;
}

export function getConcernMatchScore(product, mainConcern) {
  if (!getProductEvidenceStatus(product).profileReviewed) return 0;
  const p = getProductCareProfile(product);
  // Cosmetic scores describe support/texture fit; an acne tag is not treatment evidence.
  switch (mainConcern) {
    case "inflammatory_acne": return p.soothingSupport * 0.6 + p.barrierSupport * 0.4;
    case "closed_comedones":
    case "blackhead_sebum": return p.congestionSupport * 0.5 + p.lightweightFit * 0.2;
    case "dehydration": return p.hydrationSupport * 0.65 + p.barrierSupport * 0.35;
    case "sensitivity_redness": return p.soothingSupport * 0.6 + p.barrierSupport * 0.4;
    case "oiliness": return p.lightweightFit * 0.8 + p.congestionSupport * 0.2;
    default: return 0;
  }
}
export function getRecommendationBreakdown(product, currentLevel, userContext = {}) {
  const slot = userContext.slot ?? (["cleanser", "cleansing_milk", "gel_cleanser", "bha_cleanser", "enzyme_cleanser"].includes(product.category) ? "cleanser" : product.category);
  const fit = getRoutineFitSignals(slot, userContext);
  const p = getProductCareProfile(product);
  const rawNeeds = userContext.careNeeds ?? {};
  const careFit = fit ? getCareNeedMatchScore(product, {
    ...rawNeeds, hydrationNeed: 0, lightTextureNeed: 0, barrierCareNeed: 0,
  }) * 0.4 : getCareNeedMatchScore(product, rawNeeds) * 0.55;
  const concernSupport = getConcernMatchScore(product, userContext.mainConcern) * 3.5;
  const targetLevel = slot === "cleanser" ? getCleanserTargetLevel(currentLevel, userContext, fit) : currentLevel;
  const moistureDistance = slot === "sunscreen" && !Number.isFinite(product.hydrationLevel)
    ? null : Math.abs((product.hydrationLevel ?? 5) - targetLevel);
  const evidence = getProductEvidenceStatus(product);
  const observation = getReviewedProductObservation(product, evidence, currentLevel, userContext);
  const personalFit = getPersonalBasicFit(product, currentLevel, userContext);
  const reportedUseFit = getReportedUseFit(product, evidence,
    fit?.texture ?? rawNeeds.lightTextureNeed, fit?.hydration ?? rawNeeds.hydrationNeed);
  const weights = {
    cleanser: [0.12, 0.12, 0.04], toner: [0.12, 0.07, 0.04],
    serum: [0.15, 0.08, 0.09], cream: [0.16, 0.13, 0.16],
  }[slot] ?? [0.12, 0.08, 0.07];
  const oilOnlyInTZone = fit?.zonedOil && !fit.heavy;
  const reactionFit = getReactionIngredientFit(product, userContext);
  const cautionFit = evidence.formulaVerified && evidence.eligible ? getSurveyCautionFit(product, userContext) : null;
  const collectedExperienceFit = getApprovedExperienceFit(product,evidence,currentLevel,userContext);
  const parts = { careFit, concernSupport, ...(reactionFit && { reactionFit }),
    ...(cautionFit?.fragrancePreference && { surveyCautionPreference: -1 }),
    ...(moistureDistance === null ? {} : {
      moistureFit: -moistureDistance * (fit ? (fit.washTight || fit.postMoistureTight || fit.heavy ? 0.9 : 1.6) : 2.5),
    }),
    ...(fit && {
      hydrationFit: fit.hydration * p.hydrationSupport * weights[0],
      textureFit: fit.texture * p.lightweightFit * weights[1],
      barrierFit: fit.barrier * p.barrierSupport * weights[2],
      // Reviewed internal care estimates only. Milk/gel/foam labels cannot imply wash comfort.
      washComfortFit: fit.washTight ? (p.hydrationSupport * 0.65 + p.soothingSupport * 0.3) : 0,
      localTextureFit: oilOnlyInTZone && slot === "cream" ? p.barrierSupport * 0.7 : 0,
      hydrationRoleFit: fit.postMoistureTight && slot === "cream" ? p.barrierSupport * 0.7 : 0,
    }),
    sensitiveFit: userContext.isSensitive && product.sensitivitySafe ? 4 : 0,
    beginnerFit: product.beginnerFriendly ? 1.5 : 0,
    ...(observation && { reviewedObservation: OBSERVATION_FIT_BONUS }), ...(personalFit && { personalFit }),
    ...(reportedUseFit && { reportedUseFit }), ...(collectedExperienceFit && { collectedExperienceFit }) };
  const combinationResearch = evidence.eligible && evidence.formulaVerified === true ? [...getFormulaCombinationResearch(product), ...getMoisturizerAdjunctResearch(product, userContext)] : [];
  return { ruleVersion: RECOMMENDATION_RULE_VERSION, parts, total: Object.values(parts).reduce((sum, value) => sum + value, 0),
    ...(combinationResearch.length && { combinationResearch }),
    moistureDistance, evidence, clinicalSuccessProbability: null,
    ...(cautionFit?.matches.length && { cautionFit }),
    ...(slot === 'cleanser' && { cleanserClassification: classifyCleanser(product), cleanserFitRuleVersion: 'no-unverified-format-bonus-v1', cleanserReviewedComparison: getCleanserReviewedComparison(product,evidence,userContext) }),
    ...(observation && { reviewedObservation: { protocol: observation.protocol, reviewedOn: observation.reviewedOn } }) };
}
export function getRecommendationScore(product, currentLevel, userContext = {}) {
  return getRecommendationBreakdown(product, currentLevel, userContext).total;
}

// Reorder only comparable positions in an exact existing-score tie. Unknown
// rows keep their positions, and composition diversity never grants eligibility.
export function compareInternalCompositionTies(ranked,scores,userContext={}){
  if(userContext.isSensitive!==false||userContext.troubleScore!==0||!['none','dehydration'].includes(userContext.mainConcern)||userContext.irritated?.length||userContext.reactionProductId!=null||userContext.reactionIngredientFamilies?.length||userContext.currentFamilies?.some(x=>['unknown','acid','retinoid','benzoyl','medicine'].includes(x))||userContext.careNeeds?.inflammationCareNeed>=6||userContext.careNeeds?.soothingNeed>=7||userContext.careNeeds?.barrierCareNeed>=7||userContext.careNeeds?.congestionCareNeed>=6||!(userContext.careNeeds?.hydrationNeed>=5))return ranked;
  const groups=new Map(),result=[...ranked];
  for(let i=0;i<ranked.length;i++){
    const p=ranked[i],r=p.internalComposition,s=scores.get(p.id);
    if(!s?.evidence?.eligible||p.catalogAudit?.status!=='reviewed'||r?.version!=='composition-comparison-v1'||r.grade!=='C'||r.approvalEffect!=='none'||r.referenceFamilies<10||!['toner','serum','cream'].includes(p.category)||r.category!==(p.category==='cream'?'moisturizer':p.category)||!p.legacyLookupIds?.includes(r.lookupId)||!p.evidence?.sources?.some(x=>x.url===r.sourceUrl)||!Number.isFinite(r.relative?.humectantDiversity))continue;
    const key=JSON.stringify([p.category,s.total,s.moistureDistance,p.beginnerFriendly,p.sensitivitySafe,getConcernMatchScore(p,userContext.mainConcern),p.texture,p.recommendationScope]);
    if(!groups.has(key))groups.set(key,[]);groups.get(key).push({p,i});
  }
  for(const group of groups.values()){
    const sorted=[...group].sort((a,b)=>b.p.internalComposition.relative.humectantDiversity-a.p.internalComposition.relative.humectantDiversity||a.i-b.i);
    group.forEach((x,j)=>{result[x.i]=sorted[j].p;});
  }
  return result;
}

// A formula signal may break an exact, otherwise comparable existing-score tie.
// Never grant eligibility, replace user feedback, or alter a measured/reviewed score.
export function compareDailyFormulaFitTies(ranked,scores,userContext={}){
 if(userContext.isSensitive!==false||userContext.troubleScore!==0||!['none','dehydration','oiliness'].includes(userContext.mainConcern)||userContext.irritated?.length||userContext.reactionProductId!=null||userContext.reactionIngredientFamilies?.length||userContext.currentFamilies?.some(x=>['unknown','acid','retinoid','benzoyl','medicine'].includes(x))||userContext.careNeeds?.inflammationCareNeed>=6||userContext.careNeeds?.soothingNeed>=7||userContext.careNeeds?.barrierCareNeed>=7||userContext.careNeeds?.congestionCareNeed>=6)return ranked;
 const groups=new Map(),result=[...ranked];
 ranked.forEach((p,i)=>{
  const s=scores.get(p.id);
  if(!s?.evidence?.eligible||s.evidence.formulaVerified!==true||p.catalogAudit?.status!=='reviewed'||!['toner','serum','cream','sunscreen'].includes(p.category))return;
  const fit=formulaFit.inferDailyFormulaFit({ingredients:p.fullIngredients,slot:p.category,context:userContext});
  if(!fit||(fit.match==='unconfirmed'&&!fit.supportMatches.length))return;
  const key=JSON.stringify([p.category,s.total,s.moistureDistance,p.beginnerFriendly,p.sensitivitySafe,getConcernMatchScore(p,userContext.mainConcern),p.texture,p.recommendationScope,s.parts]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({p,i,formulaFit:fit});
 });
 for(const group of groups.values()){
  const sorted=[...group].sort((a,b)=>formulaFit.compareFormulaFit(a,b)||a.i-b.i);
  group.forEach((x,j)=>{result[x.i]=sorted[j].p;});
 }
 return result;
}

// Reorder within otherwise identical existing evidence/fit ties only.
export function compareCombinationResearchTies(ranked,scores,userContext={},level) {
  if(userContext.pricePreference==="important")return ranked;
  const groups=new Map(),result=[...ranked];
  ranked.forEach((p,i)=>{
    const s=scores.get(p.id);
    if(!s?.evidence?.eligible||s.evidence.formulaVerified!==true)return;
    const key=JSON.stringify([p.category,s.total,s.moistureDistance,p.beginnerFriendly,p.sensitivitySafe,
      getConcernMatchScore(p,userContext.mainConcern),p.texture,p.recommendationScope,s.parts]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push({p,i,preference:getCombinationRolePreference(p,userContext,level)});
  });
  for(const group of groups.values()){
    const sorted=[...group].sort((a,b)=>b.preference-a.preference||a.i-b.i);
    group.forEach((x,j)=>{result[x.i]=sorted[j].p;});
  }
  return result;
}

export function sortProductsForRecommendation(
  productList,
  currentLevel,
  userContext = {},
) {
  const scores = new Map(productList.map(product => [product.id, getRecommendationBreakdown(product, currentLevel, userContext)]));
  const ranked = [...productList].sort((a, b) => {
    const aScore = scores.get(a.id).total;
    const bScore = scores.get(b.id).total;

    if (aScore !== bScore) {
      return bScore - aScore;
    }

    // 동점일 때 주요 고민 적합도를 다시 우선
    const aConcernScore = getConcernMatchScore(a, userContext.mainConcern);

    const bConcernScore = getConcernMatchScore(b, userContext.mainConcern);

    if (aConcernScore !== bConcernScore) {
      return bConcernScore - aConcernScore;
    }

    const aDiff = scores.get(a.id).moistureDistance;

    const bDiff = scores.get(b.id).moistureDistance;

    if (aDiff !== null && bDiff !== null && aDiff !== bDiff) {
      return aDiff - bDiff;
    }

    if (userContext.isSensitive) {
      const aSensitive = a.sensitivitySafe ? 1 : 0;

      const bSensitive = b.sensitivitySafe ? 1 : 0;

      if (aSensitive !== bSensitive) {
        return bSensitive - aSensitive;
      }
    }

    const aBeginner = a.beginnerFriendly ? 1 : 0;

    const bBeginner = b.beginnerFriendly ? 1 : 0;

    return bBeginner - aBeginner || (a.id ?? 0) - (b.id ?? 0);
  });
  return preferComparablePrice(compareDailyFormulaFitTies(compareInternalCompositionTies(compareCombinationResearchTies(ranked,scores,userContext,currentLevel),scores,userContext),scores,{...userContext,level:currentLevel}), product => scores.get(product.id).total, userContext.pricePreference);
}

export function sortProductsForDisplay(productList, currentLevel) {
  return [...productList].sort((a, b) => {
    const aBeginner = a.beginnerFriendly ? 1 : 0;
    const bBeginner = b.beginnerFriendly ? 1 : 0;

    if (aBeginner !== bBeginner) {
      return bBeginner - aBeginner;
    }

    const aDiff = Math.abs((a.hydrationLevel ?? 5) - currentLevel);
    const bDiff = Math.abs((b.hydrationLevel ?? 5) - currentLevel);

    if (aDiff !== bDiff) {
      return aDiff - bDiff;
    }

    const aSensitive = a.sensitivitySafe ? 1 : 0;
    const bSensitive = b.sensitivitySafe ? 1 : 0;

    if (aSensitive !== bSensitive) {
      return bSensitive - aSensitive;
    }

    return 0;
  });
}

export function filterByLevel(productList, level) {
  let filtered = productList.filter((product) => {
    const productLevel = product.hydrationLevel ?? 5;
    return Math.abs(productLevel - level) <= 1;
  });

  if (filtered.length === 0) {
    filtered = productList.filter((product) => {
      const productLevel = product.hydrationLevel ?? 5;
      return Math.abs(productLevel - level) <= 2;
    });
  }

  return filtered;
}
