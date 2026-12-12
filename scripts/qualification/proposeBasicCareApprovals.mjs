import functionalReview from '../../src/utils/qualificationFunctionalReview.js';
import functionalRecords from '../../src/utils/qualificationFunctionalReviewRecords.js';
import {fingerprint} from './evaluate.mjs';
import factContract from '../../src/utils/basicCareEvidenceFacts.js';
import reviewEvidence from '../../src/utils/basicCareReviewEvidence.js';

const scopes={cleanser:'general_adult_dry_basic_rinse_off_cleansing_only',toner:'general_adult_dry_basic_toner_hydration_only',serum:'general_adult_dry_basic_serum_hydration_only',moisturizer:'general_adult_dry_basic_moisturizing_only'};
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
const sameProduct=(a,b)=>a&&b&&norm(a.name)===norm(b.name)&&a.category===b.category&&JSON.stringify(a.ingredients)===JSON.stringify(b.ingredients);
const date=x=>Date.parse(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+'T00:00:00+09:00':x);
const current=(x,now)=>Number.isFinite(date(x))&&date(x)<=now&&now-date(x)<=90*86400000;
const specialName=/클렌징\s*밤|cleansing\s*balm|패드|마스크|필링|스크럽|딥\s*클렌징|모공|미백|레티|여드름|트러블|팩\s*투\s*폼|클레이|떡솝|미스트|버블|스팟|메이크업|리무버|스피큘|spicule|리들\s*샷|reedle\s*shot|니들\s*샷/iu;
const specialClaim=/\b(?:AHA|BHA|PHA|LHA)\b|각질\s*제거|필링|스크럽|딥\s*클렌징|미백|주름\s*개선|여드름|트러블\s*치료|팩\s*사용|팩으로|팩\s*겸용|스피큘|spicule|리들\s*샷|리무버/iu;
// Review proposals only. The actual runtime selector, not this planner, is the final eligibility check.
export async function proposeBasicCareApprovals({registry,formulas,evidenceById,strictApprovals=[],categoryReviews={},alternateEvidenceById={},occupiedCheck,select,selectTarget,experienceCheck,now=Date.now()}){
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
