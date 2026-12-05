import { evaluateBatch, fingerprint } from './evaluate.mjs';
import { summarizeReviewBatches } from './sharedEvidence.mjs';

export const PILOT_VERSION = 'tiered-evidence-shadow-v1';
const allowedGaps = new Set(['texture','tolerabilityReview','texture_fit_unconfirmed',
  'tolerability_review_incomplete','hydration_and_finish_fit','post_rinse_comfort_unconfirmed']);
const textureBands = ['light','medium','rich'];
const norm = s => String(s).normalize('NFKC').trim().toLowerCase();
const bare = s => norm(s).replace(/\s*\([\d,.\s]+(?:ppm|%)\)\s*$/iu,'');
// Additional conservative flags are screening signals, NOT a complete toxicology review.
const extraCaution = /^(?:향료|퍼퓸|프래그런스|향수|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|시트로넬올|헥실신남알|벤질살리실레이트|벤질벤조에이트|시나밀알코올|시나말|멘톨|캄파|레티놀|레티날|레티닐팔미테이트|레티닐아세테이트|살리실릭애씨드|살리실산|카프릴로일살리실릭애씨드|글라이콜릭애씨드|락틱애씨드|만델릭애씨드|글루코노락톤|벤조일퍼옥사이드|에탄올|변성알코올|티트리잎오일|4-터피네올|석시닉애씨드|라벤더오일|라벤더꽃오일|로즈마리잎오일|페퍼민트오일|박하오일|유칼립투스잎오일|오렌지껍질오일|레몬껍질오일|베르가모트오일|연필향나무오일|광곽향오일|불가리스쑥오일)$/iu;
const formLabel = name => {
 const s=norm(name);
 if (/선스틱|선 스틱|sun stick|sun-stick|스틱/u.test(s)) return 'stick';
 if (/클렌징오일|클렌징 오일|cleansing oil/u.test(s)) return 'cleansing_oil';
 if (/폼|foam/u.test(s)) return 'foam';
 if (/젤|gel/u.test(s)) return 'gel';
 if (/로션|에멀젼|에멀전|lotion|emulsion/u.test(s)) return 'lotion';
 if (/크림|cream/u.test(s)) return 'cream';
 if (/세럼|앰플|serum|ampoule/u.test(s)) return 'serum_or_ampoule';
 if (/토너|toner/u.test(s)) return 'toner';
 return null;
};
const sameEvidence = (e, id, f, hash) => e?.lookupId===id && e?.formulaHash===hash && f?.sourceUrl;
const validFact = (e, id, f, hash, k) => {
 if (!sameEvidence(e,id,f,hash)) return null;
 const x=e.facts?.[k];
 return x?.sourceUrl===f.sourceUrl && x?.sourceType==='official_domestic_product_page' &&
  x?.verification==='reviewed' && typeof x.quote==='string' && x.quote.trim() &&
  Number.isFinite(Date.parse(x.checkedAt)) ? x : null;
};

// Fail closed on unknown/partial answers. Even a hypothetical eligible B candidate
// cannot be used as a recommendation, score, substitution, or treatment.
export function contextAllowsComparison(context) {
 return context?.adult===true && context?.sensitive===false &&
  context?.irritated===false && context?.barrierCompromised===false &&
  context?.activeSkinProblem===false && context?.priorProductReaction===false &&
  Array.isArray(context?.knownAllergies) && context.knownAllergies.length===0;
}

export function classifyShadow({strict,formula:f,listing,evidence:e,reviewBatches=[],permissions=[],context}) {
 const id=strict.lookupId, hash=strict.formulaHash??null;
 const base={lookupId:id,name:f?.name??listing?.name??null,formulaHash:hash,
  strictStatus:strict.status,strictGaps:[...strict.gaps],pilotVersion:PILOT_VERSION,
  productionEffect:'none',approvalEffect:'none',routineEligible:false,
  purchaseEligible:false,rankingEligible:false,sensitivitySafe:false,
  hydrationLevel:null,irritationProbability:null};
 if (!hash || strict.status==='excluded') {
  return {...base,grade:strict.status==='excluded'?'D':'C',stage:strict.status==='excluded'?'excluded':'search_only',
   comparisonEligible:false,texture:{range:null,formLabel:null,source:'unknown'},tolerability:{status:'unconfirmed',cautionSignals:[]}};
 }
 const signals=strict.facts?.matchedIngredientNames??{};
 const cautions=[...new Set([...(signals.cautionSignals??[]),...(f.ingredients??[]).filter(s=>extraCaution.test(bare(s)))])];
 const textureFact=validFact(e,id,f,hash,'texture');
 const officialBand=textureBands.includes(textureFact?.value)?textureFact.value:null;
 const review=summarizeReviewBatches({formula:f,lookupId:id,batches:reviewBatches,permissions});
 const subjective=review.sources.filter(s=>Object.values(s.metrics).some(m=>m.usable));
 const claims=sameEvidence(e,id,f,hash)?Object.fromEntries(
  ['officialClaim','manufacturerClaim','manufacturerTextureClaim'].filter(k=>typeof e.observations?.[k]==='string')
   .map(k=>[k,e.observations[k]])):{};
 const texture={range:officialBand?[officialBand]:[...textureBands],formLabel:formLabel(f.name),
  source:officialBand?'reviewed_official_description_not_measured':'unknown_comparative_weight',
  officialDescription:officialBand?{quote:textureFact.quote,url:textureFact.sourceUrl,checkedAt:textureFact.checkedAt}:null,
  manufacturerClaims:claims,ingredientSignals:{humectants:signals.humectants??[],emollients:signals.emollients??[]},
  subjectiveReports:subjective.map(({provider,url,from,through,count,metrics})=>({provider,url,from,through,count,metrics})),
  interpretation:'ingredient presence and product-name format are not measured finish, spread, viscosity or hydration'};
 const tolerability={status:strict.gaps.includes('tolerability_review_incomplete')?'unconfirmed':
  strict.status==='existing_reviewed'?'existing_review_not_safety_guarantee':
  validFact(e,id,f,hash,'tolerabilityReview')?.value==='general_use_no_unresolved_signal'?'reviewed_general_use_not_guarantee':'unconfirmed',
  cautionSignals:cautions,screeningComplete:false,individualRisk:'unknown',
  interpretation:'absence of matched warning ingredients is not proof of low irritation or safety'};
 let grade='C',stage='search_only';
 if(strict.status==='existing_reviewed'){grade='A';stage='existing_reviewed';}
 else if(strict.status==='ready_for_integration'){grade='A';stage='strict_draft_not_approved';}
 else if(strict.status==='hold' && strict.gaps.length>0 && strict.gaps.every(g=>allowedGaps.has(g)) &&
    sameEvidence(e,id,f,hash) && cautions.length===0) {
   grade='B';stage='internal_comparison_only';
 }
 // A classification is descriptive only. This pilot never creates a deployable profile.
 return {...base,grade,stage,texture,tolerability,comparisonEligible:grade==='B'&&contextAllowsComparison(context),
  listingAvailability:listing?.isAvailable===true?'listing_marked_available_not_stock_verified':'not_confirmed',
  reviewSourceCount:subjective.length,rejectedReviewBatchCount:review.rejected.length,
  notice:grade==='B'?'비공개 비교 후보: 제형·내약성 미확인, 추천 및 구매 연결 금지':'기존 정식 평가 상태와 별개인 비공개 조사 결과'};
}

export function buildShadowReport({listings,formulas,approvals=[],evidenceById={},scopeCheck,reviewBatchesById={},permissions=[],context}) {
 const strict=evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const byId=new Map(listings.products.map(p=>[p.id,p]));
 const rows=strict.map(s=>classifyShadow({strict:s,formula:formulas[s.lookupId],listing:byId.get(s.lookupId),
  evidence:evidenceById[s.lookupId],reviewBatches:reviewBatchesById[s.lookupId]??[],permissions,context}));
 const counts={A:0,B:0,C:0,D:0},strictCounts={},blockedGaps={};
 for(const r of rows){
  counts[r.grade]++;
  strictCounts[r.strictStatus]=(strictCounts[r.strictStatus]??0)+1;
  if(r.grade==='C')for(const g of new Set(r.strictGaps)) blockedGaps[g]=(blockedGaps[g]??0)+1;
 }
 return {pilotVersion:PILOT_VERSION,total:rows.length,counts,strictCounts,
  existingReviewed:rows.filter(r=>r.stage==='existing_reviewed').length,
  strictDrafts:rows.filter(r=>r.stage==='strict_draft_not_approved').length,
  eligibleInternalComparisons:rows.filter(r=>r.comparisonEligible).length,
  verifiedReviewSources:rows.reduce((n,r)=>n+(r.reviewSourceCount??0),0),
  blockedGaps,approvalEffect:'none',productionEffect:'none',rows};
}
