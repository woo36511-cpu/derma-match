import { manualApprovalReviewReason } from './manualApprovalReview.mjs';
import functionalReview from '../../src/utils/qualificationFunctionalReview.js';
import functionalRecords from '../../src/utils/qualificationFunctionalReviewRecords.js';
import {fingerprint} from './evaluate.mjs';
import factContract from '../../src/utils/basicCareEvidenceFacts.js';
import reviewEvidence from '../../src/utils/basicCareReviewEvidence.js';
import practical from '../../src/utils/practicalBasicCareReview.js';
import qualificationEvidenceBlocker from '../../src/utils/qualificationEvidenceBlocker.js';
import daily from '../../src/utils/dailyBasicCareReview.js';
import {classifyReviewCandidate} from './reviewCandidateIdentity.mjs';

const scopes={cleanser:'general_adult_dry_basic_rinse_off_cleansing_only',toner:'general_adult_dry_basic_toner_hydration_only',serum:'general_adult_dry_basic_serum_hydration_only',moisturizer:'general_adult_dry_basic_moisturizing_only'};
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
const sameProduct=(a,b)=>a&&b&&norm(a.name)===norm(b.name)&&a.category===b.category&&JSON.stringify(a.ingredients)===JSON.stringify(b.ingredients);
const date=x=>Date.parse(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+'T00:00:00+09:00':x);
const current=(x,now)=>Number.isFinite(date(x))&&date(x)<=now&&now-date(x)<=90*86400000;
const specialName=/클렌징\s*밤|cleansing\s*balm|패드|마스크|필링|스크럽|딥\s*클렌징|모공|미백|레티|여드름|트러블|팩\s*투\s*폼|클레이|떡솝|미스트|버블|스팟|메이크업|리무버|스피큘|spicule|리들\s*샷|reedle\s*shot|니들\s*샷/iu;
const specialClaim=/\b(?:AHA|BHA|PHA|LHA)\b|각질\s*제거|필링|스크럽|딥\s*클렌징|미백|주름\s*개선|여드름|트러블\s*치료|팩\s*사용|팩으로|팩\s*겸용|스피큘|spicule|리들\s*샷|리무버/iu;
// Review proposals only. The actual runtime selector, not this planner, is the final eligibility check.
async function proposeLegacyBasicCareApprovals({registry,formulas,evidenceById,strictApprovals=[],categoryReviews={},alternateEvidenceById={},occupiedCheck,select,selectTarget,experienceCheck,now=Date.now()}){
 if(!Array.isArray(registry?.records)||typeof occupiedCheck!=='function'||typeof select!=='function'||typeof experienceCheck!=='function')throw Error('Runtime identity, selector and experience checks required');
 const records=registry.records, seen=new Set([...records,...strictApprovals].map(x=>x.lookupId));
 const added=[],blocked=[],needsEvidence=[];
 const byId=new Map(records.map(x=>[x.lookupId,x]));
 if(byId.size!==records.length)throw Error('Duplicate basic approval ID');
 for(const id of Object.keys(formulas).sort()){
  const f=formulas[id],scope=scopes[f.category];
  if(!scope||seen.has(id))continue;
  const stop=reason=>blocked.push({lookupId:id,reason});
  if(occupiedCheck(id,f)||[...records,...added].some(x=>x.status==='reviewed_basic'&&sameProduct(f,formulas[x.lookupId]))){stop('duplicate_or_existing_product');continue;}
  if(specialName.test(f.name)){stop('special_use_needs_separate_policy');continue;}
  const hash=fingerprint(f),e=evidenceById[id];
  const manualReview=manualApprovalReviewReason(id,hash);
  if(manualReview){stop(manualReview);continue;}
  const hardVeto=qualificationEvidenceBlocker(e);
  if(hardVeto){stop(hardVeto);continue;}
  const resolvedFacts=factContract.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate:alternateEvidenceById[id],now});
  if(['canonical_identity_mismatch','declared_formula_conflict','existing_fact_conflict'].includes(resolvedFacts.reason)){stop(resolvedFacts.reason);continue;}
  const fact=k=>resolvedFacts.facts[k]??null;
  const face=fact('facialUse'),directions=fact('useDirections'),role=fact('role');
  const missing=[];
  if(face?.value!=='face')missing.push('official_face_use');
  if(typeof directions?.value!=='string'||!directions.value.trim())missing.push('official_use_directions');
  if(role?.value!==(f.category==='cleanser'?'cleansing':'hydration'))missing.push('official_basic_role');
  const o=e?.observations??{};
  const functionalBlock=functionalReview.functionalGap(functionalReview.classifyFunctional({id,hash,evidence:e,reviewRecord:functionalRecords[id]}));
  if(functionalBlock){stop(functionalBlock);continue;}
  if(functionalReview.additionalActiveReview(f.ingredients)){stop('ingredient_caution');continue;}
  if(specialClaim.test([o.officialCaution,o.officialCautionQuote,o.internalCaution,o.caution,o.officialClaim,...functionalReview.functionalClaimText(o),role?.quote,directions?.quote,directions?.value].filter(Boolean).join(' '))){stop('special_claim_requires_separate_review');continue;}
  // Expanded slot policy requires a real recorded review. Never synthesize a
  // positive declaration just because a product name suggests a format.
  const review=categoryReviews[id]??reviewEvidence.deriveCategoryReview({id,formula:f,hash,evidence:e,functionalReviewRecord:functionalRecords[id],now});
  if(f.category!=='moisturizer'&&(!review||review.lookupId!==id||review.formulaHash!==hash||review.sourceUrl!==f.sourceUrl||!current(review.reviewedAt,now)||review.ordinaryUseConfirmed!==true||review.unresolvedCautions!==false||typeof review.reviewNote!=='string'||!review.reviewNote.trim()))missing.push('explicit_category_safety_review');
  if(missing.length){needsEvidence.push({lookupId:id,formulaHash:hash,category:f.category,missing,alternateReason:resolvedFacts.reason,evidenceGrades:Object.fromEntries(Object.entries(resolvedFacts.graded.fields).map(([key,values])=>[key,[...new Set(values.map(x=>x.tier))]]))});continue;}
  const checkedAt=[face.checkedAt,directions.checkedAt,role.checkedAt].sort((a,b)=>date(b)-date(a))[0];
  const target=reviewEvidence.targetReview({id,formula:f,hash,evidence:e,now});
   const expanded=target&&target.bands.some(b=>b!=='dry')&&typeof selectTarget==='function';
   if(target&&!target.bands.includes('dry')&&!expanded){stop('verified_target_context_not_available');continue;}
   const targetSlot=f.category==='moisturizer'?'cream':f.category;
   const candidate={lookupId:id,formulaHash:hash,status:'reviewed_basic',name:f.name,volume:f.volume,sourceUrl:f.sourceUrl,checkedAt,sourceClass:resolvedFacts.alternateUsed?'reviewed_domestic_alternate_sources':'official_domestic_product_page',manufacturerPurpose:role.quote,...(resolvedFacts.alternateUsed?{evidenceSources:factContract.basicCareFactProvenance(resolvedFacts.facts,resolvedFacts.graded)}:{}),hydrationLevel:null,texture:null,tolerability:'unconfirmed',sensitivitySafe:false,scope:expanded?reviewEvidence.targetScopeBySlot[targetSlot]:scope,...(expanded?{skinTargetReview:target}:{}),limitations:expanded?'공식 대상 피부·용도·사용법 및 현행 처방에 근거한 제한적 일반 성인 기본관리. 실측·개인 내약성·효능 보장 없음.':'공식 용도·사용법과 현행 처방에 근거한 제한적 일반 건조 피부 기본관리. 측정된 사용감·개인 내약성 및 임상 효능 보장 없음.',...(f.category!=='moisturizer'?{categoryReview:{...review}}:{})};
  const trial=expanded?await Promise.all(target.bands.map(b=>selectTarget([...records,...added,candidate],b))):[await select([...records,...added,candidate])];
  const chosen=trial.map(rows=>rows.find(x=>x.id===id&&x.formulaHash===hash&&x.hydrationLevel===null&&x.texture===null&&x.tolerability==='unconfirmed'&&x.sensitivitySafe===false));
  const selected=chosen[0];
  if(!selected||chosen.some(x=>!x)){stop('runtime_eligibility_rejected');continue;}
  if(!await experienceCheck(selected,f)){stop('experience_identity_rejected');continue;}
  added.push(candidate);seen.add(id);
 }
 return {added,blocked,needsEvidence,registry:{...registry,records:[...records,...added]},approvalEffect:'proposal_only',productionEffect:'none'};
}

// Legacy candidates retain their exact records. The second pass only proposes
// independently validated limited candidates, never changes existing approvals.
async function proposePriorBasicCareApprovals(args){
 const legacy=await proposeLegacyBasicCareApprovals(args);
 if(args.allowPractical!==true)return legacy;
 const {formulas,evidenceById,strictApprovals=[],alternateEvidenceById={},occupiedCheck,select,selectTarget,experienceCheck,now=Date.now()}=args;
 const records=legacy.registry.records,added=[],practicalResearch=[],seen=new Set([...records,...strictApprovals].map(r=>r.lookupId));
 for(const id of Object.keys(formulas).sort()){
  const f=formulas[id],scope=scopes[f.category];
  if(!scope||seen.has(id)||occupiedCheck(id,f)||[...records,...added].some(r=>r.status==='reviewed_basic'&&sameProduct(f,formulas[r.lookupId])))continue;
  const hash=fingerprint(f),e=evidenceById[id];
  if(manualApprovalReviewReason(id,hash))continue;
  const resolved=factContract.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate:alternateEvidenceById[id],now});
  const assessment=practical.assess({id,formula:f,hash,evidence:e,resolved,functionalReviewRecord:functionalRecords[id],now});
  const review=assessment.review;
  if(!review){if(assessment.missing.length)practicalResearch.push({lookupId:id,category:f.category,formulaHash:hash,missing:assessment.missing,reason:assessment.reason});continue;}
  const target=reviewEvidence.targetReview({id,formula:f,hash,evidence:e,now});
  // Do not broaden existing unsupported target contexts. Explicitly submitted
  // invalid/stale target evidence also cannot become the default dry scope.
  if(!target&&Object.hasOwn(e?.facts??{},'skinTarget'))continue;
  const expanded=target&&target.bands.some(b=>b!=='dry')&&typeof selectTarget==='function';
  if(target&&!target.bands.includes('dry')&&!expanded)continue;
  const checkedAt=resolved.facts.useDirections.checkedAt;
  const candidate={lookupId:id,formulaHash:hash,status:'reviewed_basic',name:f.name,volume:f.volume,sourceUrl:f.sourceUrl,checkedAt,
   sourceClass:resolved.alternateUsed?'reviewed_domestic_alternate_sources':'official_domestic_product_page',
   manufacturerPurpose:resolved.facts.role?.quote??'현행 전성분 및 검증된 얼굴 사용법에 근거한 기본관리 용도 추정 (제조사 효능 확인 아님)',
   ...(resolved.alternateUsed?{evidenceSources:factContract.basicCareFactProvenance(resolved.facts,resolved.graded)}:{}),
   hydrationLevel:null,texture:null,tolerability:'unconfirmed',sensitivitySafe:false,
   scope:expanded?reviewEvidence.targetScopeBySlot[f.category==='moisturizer'?'cream':f.category]:scope,
   ...(expanded?{skinTargetReview:target}:{}),limitations:review.limitations,practicalReview:review};
  const trial=expanded?await Promise.all(target.bands.map(b=>selectTarget([...records,...added,candidate],b))):[await select([...records,...added,candidate])];
  const chosen=trial.map(rows=>rows.find(p=>p.id===id&&p.formulaHash===hash&&p.hydrationLevel===null&&p.texture===null&&p.tolerability==='unconfirmed'&&p.sensitivitySafe===false&&JSON.stringify(p.practicalReview)===JSON.stringify(review)));
  if(!chosen[0]||chosen.some(x=>!x)||!await experienceCheck(chosen[0],f))continue;
  added.push(candidate);seen.add(id);
 }
 const ids=new Set(added.map(x=>x.lookupId));
 return {...legacy,practicalResearch,added:[...legacy.added,...added],blocked:legacy.blocked.filter(x=>!ids.has(x.lookupId)),needsEvidence:legacy.needsEvidence.filter(x=>!ids.has(x.lookupId)),
  registry:{...legacy.registry,records:[...records,...added]},practicalAudit:{legacyAdded:legacy.added.length,practicalAdded:added.map(r=>({id:r.lookupId,name:r.name,review:r.practicalReview})),approvalEffect:'proposal_only'}};
}

// Current policy: verified daily category and current formula are sufficient
// for the limited basic route; extra descriptive facts remain comparison inputs.
// Keep all historical registry records and proposal checks, and do not join
// experience data unless the exact existing identity contract also succeeds.
export async function proposeBasicCareApprovals(args){
 const prior=await proposePriorBasicCareApprovals(args);
 if(args.allowDailyMinimum!==true)return prior;
 const {listings,formulas,evidenceById,strictApprovals=[],alternateEvidenceById={},occupiedProducts=[],occupiedCheck,select,selectTarget,experienceCheck,experienceUnavailableCheck,now=Date.now()}=args;
 if(!Array.isArray(listings?.products))throw Error('Current verified listing census required for daily review');
 const seen=new Set([...prior.registry.records,...strictApprovals].map(x=>x.lookupId)),byId=new Map(listings.products.map(x=>[x.id,x])),excluded=new Set((listings.discontinued??[]).map(x=>x.id));
 const added=[],dailyReviewResults=[];
 for(const id of Object.keys(formulas).sort()){
  const f=formulas[id],p=byId.get(id),e=evidenceById[id];
  if((!scopes[f.category]&&f.category!=='sunscreen')||seen.has(id))continue;
  const stop=reason=>dailyReviewResults.push({lookupId:id,reason});
  if(excluded.has(id)||occupiedCheck(id,f)||classifyReviewCandidate({lookupId:id,formula:f,listing:p,occupiedProducts,approvals:strictApprovals,basicRecords:[...prior.registry.records,...added],formulas})){stop('duplicate_or_existing_product');continue;}
  const hash=fingerprint(f);
  const manualReview=manualApprovalReviewReason(id,hash);
  if(manualReview){stop(manualReview);continue;}
  const alternate=alternateEvidenceById[id],resolved=factContract.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate,now});
  const reviewArgs={id,listing:p,formula:f,hash,evidence:e,alternate,resolved,functionalReviewRecord:functionalRecords[id],now};
  const assessment=daily.assess(reviewArgs),candidate=daily.buildRecord(reviewArgs);
  if(!candidate){stop(assessment.reason??'verified_target_context_not_available');continue;}
  const bands=candidate.skinTargetReview?.bands??(Object.values(reviewEvidence.dailyScopeBySlot).includes(candidate.scope)?['dry','balanced','oily']:['dry']);
  if(bands.some(b=>b!=='dry')&&typeof selectTarget!=='function'){stop('target_context_not_available');continue;}
  // Validate this record independently against real listing/catalog/context,
  // then validate the combined actual registry in the proposal contract test.
  const trial=await Promise.all(bands.map(b=>b==='dry'?select([candidate]):selectTarget([candidate],b)));
  const chosen=trial.map(rows=>rows.find(x=>x.id===id&&x.formulaHash===hash&&x.hydrationLevel===null&&x.texture===null&&x.tolerability==='unconfirmed'&&x.sensitivitySafe===false&&JSON.stringify(x.dailyReview)===JSON.stringify(candidate.dailyReview)));
  if(!chosen[0]||chosen.some(x=>!x)){stop('runtime_eligibility_rejected');continue;}
  const volumeKnown=typeof f.volume==='string'&&/^\d+(?:\.\d+)?(?:ml|g)$/i.test(f.volume);
  const linked=volumeKnown&&await experienceCheck(chosen[0],f);
  if(!linked&&(typeof experienceUnavailableCheck!=='function'||!await experienceUnavailableCheck(chosen[0],f))){stop('experience_identity_rejected');continue;}
  added.push(candidate);seen.add(id);
 }
 const addedIds=new Set(added.map(x=>x.lookupId));
 return {...prior,added:[...prior.added,...added],blocked:prior.blocked.filter(x=>!addedIds.has(x.lookupId)),needsEvidence:prior.needsEvidence.filter(x=>!addedIds.has(x.lookupId)),practicalResearch:(prior.practicalResearch??[]).filter(x=>!addedIds.has(x.lookupId)),dailyReviewResults,
  registry:{...prior.registry,records:[...prior.registry.records,...added]},dailyAudit:{dailyAdded:added.map(x=>({lookupId:x.lookupId,category:formulas[x.lookupId].category,formulaHash:x.formulaHash})),approvalEffect:'proposal_only'}};
}
