import { isExperienceReferenceId, LISTED_EXPERIENCE_ID, chooseExperienceReference } from "./productExperienceIdentity";
import formulas from "../data/verifiedRoutineFormulas.json";
import { getCollectedExperienceAdjustment } from "./provisionalCareCandidates";

// Only an unambiguous catalog lookup alias and exact reviewed identity may join reports.
export function getCatalogExperienceReference(product, sourceFormulas=formulas, now=Date.now()) {
  if (!product?.evidence?.domesticFormulaVerified || !product.evidence.fullIngredientsVerified ||
      !Array.isArray(product.fullIngredients)) return null;
  const candidates=[...new Set([...(product.legacyLookupIds??[]), ...(LISTED_EXPERIENCE_ID.test(product.id) ? [product.id] : [])])].filter(isExperienceReferenceId).flatMap(id=>{
    const f=sourceFormulas[id];
    if (!f || f.name!==product.name || f.volume!==product.volume ||
        f.category!==(product.category==="cream"?"moisturizer":product.category) ||
        f.sourceUrl!==product.link ||
        JSON.stringify(f.ingredients)!==JSON.stringify(product.fullIngredients) ||
        !Number.isFinite(Date.parse(f.checkedAt)) || Date.parse(f.checkedAt)>now+300000 ||
        now-Date.parse(f.checkedAt)>90*86400000) return [];
    return [{id,formula:f}];
  });
  return candidates.length===1?candidates[0]:candidates.some(x=>LISTED_EXPERIENCE_ID.test(x.id))?chooseExperienceReference(candidates):null;
}

export function getApprovedExperienceFit(product,evidence,level,context,now=Date.now()) {
  if (!evidence?.eligible || !context || context.isSensitive!==false ||
      context.irritated?.length || context.reactionProductId!=null ||
      context.personalProductFeedback?.avoided?.has(product?.id) ||
      !Number.isFinite(level) || level<1 || level>10) return 0;
  const item=context.approvedExperience?.get(product.id);
  if (!item) return 0;
  const ref=getCatalogExperienceReference(product,formulas,now);
  if (!ref || ref.id!==item.candidate.id || ref.formula.checkedAt!==item.candidate.formulaCheckedAt ||
      ref.formula.volume!==item.candidate.volume || ref.formula.category!==item.candidate.category) return 0;
  return getCollectedExperienceAdjustment(item.rows,item.candidate,context.experienceSkinProfile,level,now);
}
