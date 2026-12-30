import formulas from '../data/verifiedRoutineFormulas.json';
import qualification from '../data/catalogQualificationEvidence.json';
import { getCatalogExperienceReference } from './approvedExperienceFit';
import { classifyCleanser } from './cleanserTaxonomy';
import usage from './cleanserUsageEvidence.js';
import { cleanserFormulaFingerprint } from './cleanserFormulaFingerprint';

// Only affirmative reviewed directions, not efficacy claims or format labels.
const permitted=['dryFace','wetFace','rinse','foam','emulsify','cottonPad','maskMode'];
export function getCleanserReviewedComparison(product,evidence,context={},sourceFormulas=formulas,sourceEvidence=qualification,now=Date.now()){
  const classification=classifyCleanser(product);
  if(!evidence?.eligible||!classification||classification.subCategory==='excluded_balm')return null;
  const ref=getCatalogExperienceReference(product,sourceFormulas,now);
  if(ref?.formula.category!=='cleanser')return null;
  const profile=usage.readUsageProfile({lookupId:ref.id,formula:ref.formula,evidence:sourceEvidence[ref.id],hash:cleanserFormulaFingerprint(ref.formula),now});
  if(!profile)return null;
  const preference=permitted.includes(context.cleanserUsagePreference)?context.cleanserUsagePreference:null;
  // Unknown is not incompatible. No numerical efficacy or safety contribution.
  const stagePreference=['firstCleanse','secondCleanse','standalone'].includes(context.cleanserStagePreference)?context.cleanserStagePreference:null;
  const condition=context.cleanserUseCondition;
  const conditionalKey=stagePreference==='standalone'&&condition==='sunscreenOnly'?'standaloneSunscreenOnly':stagePreference==='secondCleanse'&&condition==='afterMakeupRemoval'?'secondCleanseAfterMakeup':null;
  return {...profile,conditionalStagePreferenceMatch:conditionalKey&&profile.conditionalStage[conditionalKey]===true?true:null,preference,preferenceMatch:preference&&profile.application[preference]===true?true:null,
    stagePreference,stagePreferenceMatch:stagePreference&&profile.stage[stagePreference]===true?true:null};
}
