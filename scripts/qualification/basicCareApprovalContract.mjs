import { evaluate, fingerprint } from './evaluate.mjs';

// Proposed separate approval contract, not a production permission.
// Manufacturer description and ingredient assessment are separate evidence classes.
// First pilot limited to basic moisturizers for otherwise healthy adult dry skin.
// No measured hydration score or irritation probability is inferred.
const caution = /향료|fragrance|parfum|리모넨|리날룰|limonene|linalool|시트랄|제라니올|유제놀|쿠마린|에탄올|변성알코올|alcohol denat|레티놀|레티날|retinoid|retinol|retinal|살리실|salicyl|글라이콜릭애씨드|락틱애씨드|만델릭|글루코노락톤|벤조일퍼옥사이드|트라넥사믹|알파-알부틴|아스코빅애씨드|멘톨|캄파|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질).*(?:오일|oil)/iu;
const humectant=/^(글리세린|프로판다이올|부틸렌글라이콜|판테놀|베타인|소듐하이알루로네이트)$/u;
const emollient=/^(펜타에리스리틸테트라에틸헥사노에이트|하이드로제네이티드폴리\(C6-14올레핀\)|카프릴릭\/카프릭트라이글리세라이드|해바라기씨오일|하이드로제네이티드식물성오일|세테아릴알코올|스쿠알란|미네랄오일)$/u;
const basicGaps=new Set(['texture','tolerabilityReview','texture_fit_unconfirmed','tolerability_review_incomplete','hydration_and_finish_fit']);
const text=x=>typeof x==='string'&&x.trim().length>0;
const https=x=>{try{return new URL(x).protocol==='https:';}catch{return false;}};
export function basicCareContextAllowed(c){
 return c?.adult===true && c?.dry===true && c?.sensitive===false && c?.activeSkinProblem===false &&
 c?.irritated===false && c?.barrierCompromised===false && c?.priorProductReaction===false &&
 Array.isArray(c?.knownAllergies) && c.knownAllergies.length===0;
}
export function proposeBasicCareApproval({lookupId,listing,formula,existing,evidence,review,scopeIssue,excluded=false}){
 const strict=evaluate({lookupId,listing,formula,existing,evidence,scopeIssue,excluded});
 const hold=reason=>({lookupId,status:'hold',reason,strictStatus:strict.status,approvalEffect:'none'});
 if(existing||strict.status!=='hold'||!strict.formulaHash||strict.gaps.some(g=>!basicGaps.has(g)))return hold('strict_or_existing_gate');
 if(formula.category!=='moisturizer'||listing.isAvailable===false||/패드|마스크|필링|스크럽|미백|레티/iu.test(formula.name))return hold('unsupported_scope');
 if(/sold\s*out|품절|단종/iu.test(String(evidence?.observations?.availability??'')))return hold('availability_unresolved');
 if(!review||review.lookupId!==lookupId||review.formulaHash!==fingerprint(formula)||review.volume!==formula.volume||review.sourceUrl!==formula.sourceUrl||
 review.sourceClass!=='official_domestic_detail_image' || !https(review.imageUrl)||!text(review.textureQuote)||!text(review.dryFitQuote)||
 !https(review.fitImageUrl)||!text(review.cautionQuote)||!Number.isFinite(Date.parse(review.checkedAt))||review.identityReviewed!==true||
 !text(review.identityBasis)||review.textureDescription!== 'light'&&review.textureDescription!=='creamy')return hold('review_identity_or_descriptive_evidence_missing');
 const ingredients=formula.ingredients;
 const matchedCautions=ingredients.filter(x=>caution.test(x));
 if(matchedCautions.length)return hold('ingredient_caution_unresolved');
 const humectants=ingredients.filter(x=>humectant.test(x)),emollients=ingredients.filter(x=>emollient.test(x));
 if(!humectants.length||!emollients.length||formula.hydrationSignal!==true)return hold('basic_formula_support_missing');
 // This is a reviewed-use proposal, not clinical validation. A missing trial is
 // not replaced with a fabricated low-irritation claim or an invented score.
 return {lookupId,formulaHash:strict.formulaHash,status:'ready_for_basic_approval_review',strictStatus:strict.status,
  approvalEffect:'none',productionEffect:'none',requiresPolicyAndAppReview:true,
  proposal:{name:formula.name,volume:formula.volume,category:'cream',scope:'general_adult_dry_basic_moisturizing_only',
   textureDescription:review.textureDescription,hydrationLevel:null,irritationProbability:null,sensitivitySafe:false,
   manufacturerDescription:{texture:review.textureQuote,dryFit:review.dryFitQuote,sourceUrl:review.sourceUrl,imageUrl:review.imageUrl,fitImageUrl:review.fitImageUrl,checkedAt:review.checkedAt},
   internalAssessment:{humectants,emollients,screeningSignals:matchedCautions,interpretation:'ingredient presence supports basic moisturizing role; no measured efficacy or individual tolerability inferred'},
   caution:['처음에는 좁은 부위에 소량 사용하고 이상 반응이 생기면 중단하세요.','상처 부위에는 사용하지 마세요.'],
   unresolved:['actual_hydration_strength','individual_tolerability','measured_finish'],feedbackPolicy:'consented_existing_product_experience_only'}};
}
