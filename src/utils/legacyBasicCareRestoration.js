// Limited basic-care restoration is separate from the scored recommendation
// profile. Keep the original numeric product ID and historical hold intact.
const samePage=require('./sameReviewedProductPage.js');
const scopeCheck=require('./getAdultFacialScopeIssue.js');
const availabilityBlocked=require('./qualificationAvailabilityBlocked.js');
const evidenceBlocker=require('./qualificationEvidenceBlocker.js');
const cautionReview=require('./qualificationCautionReview.js');
const practical=require('./practicalBasicCareReview.js');
const daily=require('./dailyBasicCareReview.js');
const functional=require('./qualificationFunctionalReview.js');
const reviewEvidence=require('./basicCareReviewEvidence.js');
const facts=require('./basicCareEvidenceFacts.js');
const version='legacy-basic-restoration-v1';
const measurementOnly=new Set(['same_domestic_formula_hydration_fit','same_formula_tolerability','same_version_review_sample','domestic_same_formula_rinse_off_fit','same_domestic_formula_post_wash_fit','matched_domestic_face_hydration','perceived_hydration_and_finish','matched_finished_cleanser_evidence','postwash_tightness_and_hydration','matched_finished_cleanser_hydration','postwash_tightness_and_finish']);
const scopes={cleanser:'general_adult_dry_basic_rinse_off_cleansing_only',toner:'general_adult_dry_basic_toner_hydration_only',serum:'general_adult_dry_basic_serum_hydration_only',moisturizer:'general_adult_dry_basic_moisturizing_only'};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const norm=x=>String(x??'').normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase();
const slot=x=>x==='moisturizer'?'cream':x;
function priorMeasurementOnly(old){
 const a=old?.catalogAudit;
 return a?.status==='recheck_hold'&&a.formulaStatus==='domestic_official'&&Array.isArray(a.remainingGaps)&&a.remainingGaps.length>0&&a.remainingGaps.every(g=>measurementOnly.has(g))&&a.unresolvedSafetySignal!==true&&a.unresolvedConflict!==true&&!evidenceBlocker(a);
}
function identityMatches({old,listing:p,formula:f,id}){
 return !!f&&!!p&&Number.isSafeInteger(old?.id)&&old.id>0&&old.lookupId===id&&p.id===id&&p.name===f.name&&p.category===f.category&&p.volume===f.volume&&p.officialUrl===f.sourceUrl&&old.name===p.name&&old.brand===p.brand&&old.category===slot(f.category)&&old.volume===p.volume&&samePage(old.link,f.sourceUrl)&&eq(old.fullIngredients,f.ingredients)&&(!p.sourceMarket||p.sourceMarket==='KR')&&!scopeCheck(p);
}
function sameFamily(a,p,f){return norm(a.brand)===norm(p.brand)&&norm(a.name)===norm(f.name)&&a.category===slot(f.category);}
function restorationFamilyBlocked({old,listing,formula,approvals,formulas,evidenceById}){
 // Preserve all historical conflict/duplicate protection. A separately held
 // variant is not permission to restore a different ID.
 return approvals.some(a=>a.lookupId!==old.lookupId&&sameFamily(a,listing,formula)&&(
   a.catalogAudit?.status==='reviewed'||
   (a.catalogAudit?.status==='recheck_hold'&&(!priorMeasurementOnly(a)||!eq(formulas[a.lookupId]?.ingredients,formula.ingredients)||evidenceBlocker(evidenceById[a.lookupId])||cautionReview.classifyCautionNotes({formula:formulas[a.lookupId],evidence:evidenceById[a.lookupId]}).status==='unresolved_review'))
 ));
}
function buildLegacyBasicRecord({old,listing,formula:f,id,hash,evidence:e,alternate,resolved,functionalReviewRecord,approvals,formulas,evidenceById,now=Date.now(),allowDailyMinimum=false,legacyDryScope=false}){
 if(!priorMeasurementOnly(old)||!identityMatches({old,listing,formula:f,id})||!scopes[f.category]||!Array.isArray(approvals)||
  approvals.filter(a=>a.lookupId===id||a.id===old.id).length!==1||availabilityBlocked(listing,e)||evidenceBlocker(e)||
  restorationFamilyBlocked({old,listing,formula:f,approvals,formulas,evidenceById})||
  !practical.ordinaryFunctional(functional.classifyFunctional({id,hash,evidence:e,reviewRecord:functionalReviewRecord})))return null;
 const factResult=resolved??facts.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate,now});
 if(allowDailyMinimum){
  const candidate=daily.buildRecord({id,listing,formula:f,hash,evidence:e,alternate,resolved:factResult,functionalReviewRecord,now,legacyDryScope});
  if(!candidate||candidate.skinTargetReview)return null;
  return {...candidate,legacyRestoration:{version,existingId:old.id,previousAudit:JSON.parse(JSON.stringify(old.catalogAudit))}};
 }
 const review=practical.derive({id,formula:f,hash,evidence:e,resolved:factResult,functionalReviewRecord,now});
 if(!review)return null;
 const target=reviewEvidence.targetReview({id,formula:f,hash,evidence:e,now});
 if(target&&!target.bands.includes('dry'))return null;
 return {lookupId:id,formulaHash:hash,status:'reviewed_basic',name:f.name,volume:f.volume,sourceUrl:f.sourceUrl,
  checkedAt:factResult.facts.useDirections.checkedAt,sourceClass:factResult.alternateUsed?'reviewed_domestic_alternate_sources':'official_domestic_product_page',
  manufacturerPurpose:factResult.facts.role?.quote??'현행 전성분 및 검증된 얼굴 사용법에 근거한 기본관리 용도 추정 (제조사 효능 확인 아님)',
  ...(factResult.alternateUsed?{evidenceSources:facts.basicCareFactProvenance(factResult.facts,factResult.graded)}:{}),
  hydrationLevel:null,texture:null,tolerability:'unconfirmed',sensitivitySafe:false,scope:scopes[f.category],limitations:review.limitations,practicalReview:review,
  legacyRestoration:{version,existingId:old.id,previousAudit:JSON.parse(JSON.stringify(old.catalogAudit))}};
}
module.exports={priorMeasurementOnly,identityMatches,restorationFamilyBlocked,buildLegacyBasicRecord};
