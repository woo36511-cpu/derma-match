import {evaluate,fingerprint,qualificationFactResolver} from './evaluate.mjs';
import {holisticReview} from './holisticReview.mjs';
import functional from '../../src/utils/qualificationFunctionalReview.js';
import records from '../../src/utils/qualificationFunctionalReviewRecords.js';
import practical from '../../src/utils/practicalBasicCareReview.js';
import daily from '../../src/utils/dailyBasicCareReview.js';
import factContract from '../../src/utils/basicCareEvidenceFacts.js';
import cautionReview from '../../src/utils/qualificationCautionReview.js';
import restoration from '../../src/utils/legacyBasicCareRestoration.js';
import qualificationAvailabilityBlocked from '../../src/utils/qualificationAvailabilityBlocked.js';
import qualificationEvidenceBlocker from '../../src/utils/qualificationEvidenceBlocker.js';

const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Review-only; never turns a held existing row into a new ID. The ordinary
// evaluator and the actual runtime gate must both pass. Previous audit stays intact.
export function recheckLegacyHolds({listings,formulas,approvals,evidenceById={},alternateEvidenceById={},scopeCheck=()=>null,eligibleCheck,allowDailyMinimum=false,now=Date.now()}){
 const byId=new Map(listings.products.map(p=>[p.id,p])),excluded=new Set((listings.discontinued??[]).map(p=>p.id));
 const results=[],proposed=[],basicRestorationReviews=[];
 for(const old of approvals.filter(p=>p.catalogAudit?.status==='recheck_hold')){
  const id=old.lookupId,f=formulas[id],p=byId.get(id),e=evidenceById[id],alternate=alternateEvidenceById[id],past=old.catalogAudit.remainingGaps;
  const stop=(status,gaps,extra={})=>results.push({lookupId:id,existingId:old.id,name:old.name,category:old.category,oldGaps:past??[],status,gaps,...extra});
  if(!restoration.priorMeasurementOnly(old)){stop('hard_hold',['prior_reason_requires_independent_resolution']);continue;}
  if(!f||!p||excluded.has(id)||scopeCheck(p)||qualificationAvailabilityBlocked(p,e)||!restoration.identityMatches({old,listing:p,formula:f,id})){stop('hard_hold',['current_identity_or_formula_mismatch']);continue;}
  const hash=fingerprint(f),{get,conflict}=qualificationFactResolver({lookupId:id,formula:f,hash,evidence:e,alternate,now});
  const resolved=factContract.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate,now});
  const functionalStatus=functional.classifyFunctional({id,hash,evidence:e,reviewRecord:records[id]});
  const hardVeto=qualificationEvidenceBlocker(e);
  if(conflict||hardVeto||['canonical_identity_mismatch','declared_formula_conflict','existing_fact_conflict'].includes(resolved.reason)||functionalStatus.status==='source_conflict'||functionalStatus.pendingIdentityReview){stop('hard_hold',[hardVeto??'current_safety_or_source_conflict_review']);continue;}
  const note=cautionReview.classifyCautionNotes({formula:f,evidence:e});
  if(note.status==='unresolved_review'){stop('needs_policy_review',['unresolved_caution_note_review']);continue;}
  if(!practical.ordinaryFunctional(functionalStatus)){stop('needs_policy_review',['separate_special_use_review']);continue;}
  if(restoration.restorationFamilyBlocked({old,listing:p,formula:f,approvals,formulas,evidenceById})){stop('hard_hold',['related_family_conflict_or_duplicate']);continue;}
  const dailyArgs={id,listing:p,formula:f,hash,evidence:e,alternate,resolved,functionalReviewRecord:records[id],now};
  const dailyAssessment=allowDailyMinimum?daily.assess(dailyArgs):null;
  const tryDaily=()=>allowDailyMinimum?restoration.buildLegacyBasicRecord({old,...dailyArgs,approvals,formulas,evidenceById,allowDailyMinimum:true}):null;
  const proposeDaily=record=>{basicRestorationReviews.push({lookupId:id,existingId:old.id,previous:JSON.parse(JSON.stringify(old)),record});stop('needs_basic_runtime_validation',['limited_basic_runtime_validation_required'],{formulaHash:hash,cautionIngredients:record.dailyReview.cautionIngredients,functionalLabelStatus:record.dailyReview.functionalLabelStatus});};
  if(!e){const candidate=tryDaily();if(candidate){proposeDaily(candidate);continue;}if(allowDailyMinimum&&dailyAssessment?.reason){stop('needs_policy_review',[dailyAssessment.reason],{formulaHash:hash});continue;}}
  if(e?.lookupId!==id||e?.formulaHash!==hash){stop('needs_evidence',['current_hash_evidence_missing']);continue;}
  const assessment=practical.assess({id,formula:f,hash,evidence:e,resolved,functionalReviewRecord:records[id],now});
  const ordinary=holisticReview({lookupId:id,listing:p,formula:f,hash,evidence:e,get,now,allowUnknownTexture:true,functionalReviewRecord:records[id]});
  const advisory={formulaHash:hash,cautionIngredients:cautionReview.ordinaryCautionIngredients(f.ingredients),functionalLabelStatus:functionalStatus.status,strictGaps:ordinary.gaps??[],practicalReason:assessment.reason};
  const strictLimited=ordinary.status==='ready_for_review'&&ordinary.draft.recommendationScope==='ordinary_target_limited'&&ordinary.draft.texture===null&&ordinary.draft.sensitivitySafe===false;
  if(!strictLimited){
   const dailyRecord=tryDaily();if(dailyRecord){proposeDaily(dailyRecord);continue;}
   if(allowDailyMinimum&&dailyAssessment?.reason&&dailyAssessment.reason!=='daily_current_formula_review'){stop('needs_policy_review',[dailyAssessment.reason],advisory);continue;}
   if(assessment.missing.length){stop('needs_evidence',assessment.missing,advisory);continue;}
   const basicRecord=restoration.buildLegacyBasicRecord({old,listing:p,formula:f,id,hash,evidence:e,alternate,resolved,functionalReviewRecord:records[id],approvals,formulas,evidenceById,now});
   if(basicRecord){
    basicRestorationReviews.push({lookupId:id,existingId:old.id,previous:JSON.parse(JSON.stringify(old)),record:basicRecord});
    stop('needs_basic_runtime_validation',['limited_basic_runtime_validation_required'],advisory);continue;
   }
   stop(ordinary.status==='ready_for_review'?'needs_scope_review':'needs_policy_review',
    [assessment.reason??'limited_ordinary_scope_required'],advisory);continue;
  }
  // Reopened measurement-only cases must retain the explicitly restricted
  // ordinary context; no broad recommendation or invented measurements.
  const draft=ordinary.draft;
  if(draft.recommendationScope!=='ordinary_target_limited'||draft.texture!==null||draft.sensitivitySafe!==false){stop('needs_scope_review',['limited_ordinary_scope_required']);continue;}
  const independent=evaluate({lookupId:id,listing:p,formula:f,evidence:e,alternate,scopeIssue:scopeCheck(p),now});
  if(independent.status!=='ready_for_integration'||!eq(independent.draft,draft)){stop('hard_hold',['latest_evaluator_disagrees']);continue;}
  // Retain stable ID, URL, and old audit. Other old claims must not leak into
  // the narrower new profile, so only the newly reviewed draft is active.
  const profile={id:old.id,...draft,link:old.link,catalogAudit:{...draft.catalogAudit,legacyRecheck:{ruleVersion:'legacy-measurement-hold-recheck-v1',previousAudit:JSON.parse(JSON.stringify(old.catalogAudit)),measurementGapsRemainUnmeasured:[...past],previousProfileId:old.id,previousLookupId:id}}};
  if(typeof eligibleCheck!=='function'||!eligibleCheck(profile)){stop('needs_runtime_validation',['runtime_context_and_identity_validation_required'],{formulaHash:hash});continue;}
  proposed.push({lookupId:id,existingId:old.id,previous:JSON.parse(JSON.stringify(old)),profile});
  stop('ready_for_restoration_review',[],{formulaHash:hash,recommendationScope:draft.recommendationScope});
 }
 return {version:'legacy-measurement-hold-recheck-v1',results,proposed,basicRestorationReviews,counts:results.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{}),approvalEffect:'proposal_only',productionEffect:'none'};
}
