import {evaluate,fingerprint,qualificationFactResolver} from './evaluate.mjs';
import {holisticReview} from './holisticReview.mjs';
import functional from '../../src/utils/qualificationFunctionalReview.js';
import records from '../../src/utils/qualificationFunctionalReviewRecords.js';
import samePage from '../../src/utils/sameReviewedProductPage.js';

// These historical labels mean evidence/measurement is missing, NOT that
// an adverse reaction, a formulation conflict or a safety problem was resolved.
const measurementOnly=new Set(['same_domestic_formula_hydration_fit','same_formula_tolerability','same_version_review_sample','domestic_same_formula_rinse_off_fit','same_domestic_formula_post_wash_fit','matched_domestic_face_hydration','perceived_hydration_and_finish','matched_finished_cleanser_evidence','postwash_tightness_and_hydration','matched_finished_cleanser_hydration','postwash_tightness_and_finish']);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const norm=x=>String(x??'').normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase();
const slot=x=>x==='moisturizer'?'cream':x;
const explicitConflict=e=>e?.unresolvedConflict===true||e?.observations?.unresolvedVersionConflict===true||e?.observations?.unresolvedConflict===true||Object.values(e?.facts??{}).some(x=>x?.unresolvedConflict===true);
const adverse=e=>e?.observations?.confirmedAdverseReaction===true||e?.observations?.unresolvedSafetySignal===true||e?.observations?.confirmedSafetyIssue===true||e?.observations?.cautionSignal!=null||/confirmed_adverse|safety_hold|formula_conflict|source_conflict/iu.test(String(e?.observations?.status??''));
// Review-only; never turns a held existing row into a new ID. The ordinary
// evaluator and the actual runtime gate must both pass. Previous audit stays intact.
export function recheckLegacyHolds({listings,formulas,approvals,evidenceById={},alternateEvidenceById={},scopeCheck=()=>null,eligibleCheck,now=Date.now()}){
 const byId=new Map(listings.products.map(p=>[p.id,p])),excluded=new Set((listings.discontinued??[]).map(p=>p.id));
 const results=[],proposed=[],variantReview=[];
 const family=(a,p,f)=>norm(a.brand)===norm(p.brand)&&norm(a.name)===norm(f.name)&&a.category===slot(f.category);
 for(const old of approvals.filter(p=>p.catalogAudit?.status==='recheck_hold')){
  const id=old.lookupId,f=formulas[id],p=byId.get(id),e=evidenceById[id],alternate=alternateEvidenceById[id],past=old.catalogAudit.remainingGaps;
  const stop=(status,gaps,extra={})=>results.push({lookupId:id,existingId:old.id,name:old.name,category:old.category,oldGaps:past??[],status,gaps,...extra});
  if(!Array.isArray(past)||!past.length||past.some(g=>!measurementOnly.has(g))||old.catalogAudit.formulaStatus!=='domestic_official'||old.catalogAudit.unresolvedSafetySignal===true||old.catalogAudit.unresolvedConflict===true){stop('hard_hold',['prior_reason_requires_independent_resolution']);continue;}
  if(!f||!p||excluded.has(id)||scopeCheck(p)||p.id!==id||p.name!==f.name||p.category!==f.category||p.volume!==f.volume||p.officialUrl!==f.sourceUrl||old.name!==p.name||old.brand!==p.brand||old.category!==slot(f.category)||old.volume!==f.volume||!samePage(old.link,f.sourceUrl)||!eq(old.fullIngredients,f.ingredients)){stop('hard_hold',['current_identity_or_formula_mismatch']);continue;}
  const hash=fingerprint(f),{get,conflict}=qualificationFactResolver({lookupId:id,formula:f,hash,evidence:e,alternate,now});
  if(conflict||explicitConflict(e)||adverse(e)||functional.functionalGap(functional.classifyFunctional({id,hash,evidence:e,reviewRecord:records[id]}))){stop('hard_hold',['current_safety_or_source_conflict_review']);continue;}
  // Do not use a missing-data exception to evade another known family safety hold.
  const siblings=approvals.filter(a=>a.lookupId!==id&&family(a,p,f));
  const reviewedSiblings=siblings.filter(a=>a.catalogAudit?.status==='reviewed');
  // A separately qualified size is not itself a safety conflict. Still fail
  // closed on same-size duplicates, changed declarations, or unresolved risks.
  const validSizeSibling=a=>{
   const sf=formulas[a.lookupId],sp=byId.get(a.lookupId),se=evidenceById[a.lookupId],sa=alternateEvidenceById[a.lookupId];
   if(!sf||!sp||!norm(sf.volume)||norm(sf.volume)===norm(f.volume)||!eq(sf.ingredients,f.ingredients)||
      !Number.isFinite(Date.parse(sf.checkedAt))||Date.parse(sf.checkedAt)>now||now-Date.parse(sf.checkedAt)>90*86400000||
      a.catalogAudit?.unresolvedSafetySignal===true||a.catalogAudit?.unresolvedConflict===true||explicitConflict(se)||adverse(se))return false;
   const sh=fingerprint(sf);
   if(se?.lookupId!==a.lookupId||se.formulaHash!==sh||functional.functionalGap(functional.classifyFunctional({id:a.lookupId,hash:sh,evidence:se,reviewRecord:records[a.lookupId]})))return false;
   const input={lookupId:a.lookupId,listing:sp,formula:sf,evidence:se,alternate:sa,excluded:excluded.has(a.lookupId),scopeIssue:scopeCheck(sp),now};
   return evaluate({...input,existing:a}).status==='existing_reviewed'&&evaluate(input).status==='ready_for_integration';
  };
  if(siblings.some(a=>a.catalogAudit?.status==='recheck_hold'&&(!Array.isArray(a.catalogAudit.remainingGaps)||!a.catalogAudit.remainingGaps.length||a.catalogAudit.remainingGaps.some(g=>!measurementOnly.has(g))||!eq(formulas[a.lookupId]?.ingredients,f.ingredients)||a.catalogAudit.unresolvedSafetySignal===true||a.catalogAudit.unresolvedConflict===true||explicitConflict(evidenceById[a.lookupId])||adverse(evidenceById[a.lookupId])))||reviewedSiblings.some(a=>!validSizeSibling(a))){stop('hard_hold',['related_family_conflict_or_duplicate']);continue;}
  if(e?.lookupId!==id||e?.formulaHash!==hash){stop('needs_evidence',['current_hash_evidence_missing']);continue;}
  const ordinary=holisticReview({lookupId:id,listing:p,formula:f,hash,evidence:e,get,now,allowUnknownTexture:true,functionalReviewRecord:records[id]});
  if(ordinary.status!=='ready_for_review'){stop('needs_evidence',ordinary.gaps, {formulaHash:hash});continue;}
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
  // Do not publish a second ranking entry or transfer measurements just
  // because two declarations match. Preserve both IDs for variant review.
  if(reviewedSiblings.length){
   const representatives=reviewedSiblings.filter(eligibleCheck);
   if(representatives.length!==1||reviewedSiblings.length!==1){stop('needs_scope_review',['variant_representative_runtime_or_identity_review']);continue;}
   const representative=representatives[0];
   variantReview.push({lookupId:id,existingId:old.id,volume:f.volume,formulaHash:hash,representativeLookupId:representative.lookupId,representativeId:representative.id,representativeVolume:representative.volume,representativeFormulaHash:fingerprint(formulas[representative.lookupId]),sameFormulationConfirmed:false,approvalEffect:'none'});
   stop('ready_for_variant_link_review',['manufacturer_same_formulation_confirmation_required'],{formulaHash:hash,representativeLookupId:representative.lookupId});
   continue;
  }
  proposed.push({lookupId:id,existingId:old.id,previous:JSON.parse(JSON.stringify(old)),profile});
  stop('ready_for_restoration_review',[],{formulaHash:hash,recommendationScope:draft.recommendationScope});
 }
 return {version:'legacy-measurement-hold-recheck-v1',results,proposed,variantReview,counts:results.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{}),approvalEffect:'proposal_only',productionEffect:'none'};
}
