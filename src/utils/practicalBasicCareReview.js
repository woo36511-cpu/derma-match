// Limited adult basic-care route. Approval is not a performance or safety claim.
const functional=require('./qualificationFunctionalReview.js');
const reviewEvidence=require('./basicCareReviewEvidence.js');
const VERSION='practical_basic_care_v2';
const clean=x=>String(x??'').normalize('NFKC').trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,'');
const soft=/^(?:향료|fragrance|parfum|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|limonene|linalool|citral|geraniol|eugenol|coumarin|에탄올|변성알코올|alcohol denat\.?)$/iu;
const special=/클렌징\s*밤|cleansing\s*balm|패드|마스크|필링|스크럽|딥\s*클렌징|모공|여드름|트러블\s*치료|레티놀|레티날|수면팩|팩\s*(?:투\s*폼|겸용|클렌저|사용|으로)|클레이|떡솝|미스트|버블|스팟|메이크업|리무버|스피큘|리들\s*샷|reedle\s*shot|spicule|니들\s*샷|각질\s*제거|\b(?:AHA|BHA|PHA|LHA|retinoid|scrub|peel|remover)\b/iu;
const nonOrdinary=/클렌징\s*(?:오일|밀크|워터)|미셀라|cleansing\s*(?:oil|milk|water)|micellar|오일인젤|오일\s*인\s*젤|oil.in.gel|파우더|효소|powder|enzyme|1차\s*세안|2차\s*세안|이중\s*세안/iu;
const rinse=/헹구|헹굼|헹궈|헹굴|씻어|씻기|rinse/iu;
const water=/미온수|온수|물|water/iu;
const noRinse=/헹굴\s*필요\s*(?:없|없이)|헹구지\s*(?:않|말|마)|씻어내지\s*(?:않|말|마)|(?:물|미온수|온수)\s*없이|no\s*rinse|without\s*rinsing/iu;
const leave=/펴\s*바|발라|바르고|발랐|도포|흡수|두드려|apply|pat/iu;
const face=/얼굴|안면|face|facial/iu;
const surfactant=/코코일|라우로일|미리스토일|코카미도프로필베타인|코코베타인|라우릴베타인|글루코사이드|설포석시네이트|이세티오네이트|글루타메이트|타우레이트|설페이트|코코암포|아미노프로필/iu;
const hydrate=/^(?:글리세린|글리세롤|부틸렌글라이콜|프로판다이올|베타인|판테놀|소듐하이알루로네이트|하이알루로닉애씨드|트레할로오스|스쿠알란|미네랄오일|다이메티콘|세테아릴알코올|시어버터|카프릴릭\/카프릭트라이글리세라이드|페트롤라툼)$/iu;
const date=x=>Date.parse(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+'T00:00:00+09:00':x);
const current=(x,now)=>Number.isFinite(date(x))&&date(x)<=now&&now-date(x)<=90*86400000;
const conflict=e=>e?.unresolvedConflict===true||e?.observations?.unresolvedConflict===true||e?.observations?.unresolvedVersionConflict===true||Object.values(e?.facts??{}).some(x=>x?.unresolvedConflict===true);
const danger=o=>o.confirmedAdverseReaction===true||o.unresolvedSafetySignal===true||o.confirmedSafetyIssue===true||o.cautionSignal!=null||/confirmed_adverse|safety_hold|formula_conflict|source_conflict/iu.test(String(o.status??''));
// Accept explicit whitening/wrinkle designation only as a label, never efficacy.
// Unspecified, conflict or pending review remains blocked.
function ordinaryFunctional(result){
 if(result.status==='source_conflict'||result.pendingIdentityReview)return false;
 if(result.status!=='confirmed')return true;
 return result.assertions.filter(x=>x.status==='confirmed').every(x=>/미백|주름\s*개선/u.test(x.text)&&!/자외선\s*차단|여드름\s*완화|탈모/u.test(x.text));
}
function derive({id,formula:f,hash,evidence:e,resolved,functionalReviewRecord,now=Date.now()}){
 if(!f||!['cleanser','toner','serum','moisturizer'].includes(f.category)||!Array.isArray(f.ingredients)||!f.ingredients.length||!current(f.checkedAt,now)||
 !e||e.lookupId!==id||e.formulaHash!==hash||conflict(e)||danger(e)||danger(e.observations??{})||
 ['canonical_identity_mismatch','declared_formula_conflict','existing_fact_conflict'].includes(resolved?.reason)||
 resolved?.graded?.conflicts?.some(k=>['facialUse','useDirections','role','routineFormat','precautions','skinTarget'].includes(k)))return null;
 const facts=resolved?.facts??{},o=e.observations??{},dir=facts.useDirections;
 // Face/role may only be inferred from CURRENT reviewed usage plus composition.
 // Never replace an explicit but invalid or unresolved submitted fact.
 if(!dir||typeof dir.value!=='string'||!dir.value.trim())return null;
 const faceBasis=facts.facialUse?.value==='face'?'reviewed_face':!Object.hasOwn(e.facts??{},'facialUse')&&face.test(dir.value)&&face.test(dir.quote??'')?'reviewed_directions_explicit_face':null;
 if(!faceBasis)return null;
 const cleanser=f.category==='cleanser',expectedRole=cleanser?'cleansing':'hydration';
 if(f.ingredients.some(x=>typeof x!=='string'||!x.trim()))return null;
 const ingredients=f.ingredients.map(clean);
 if(ingredients.some(x=>!x||typeof x!=='string'||(reviewEvidence.slotCaution.test(x)&&!soft.test(x)))||functional.additionalActiveReview(ingredients))return null;
 // These are ordinary formulation cautions, not measured irritation.
 const cautionIngredients=ingredients.filter(x=>soft.test(x));
 const func=functional.classifyFunctional({id,hash,evidence:e,reviewRecord:functionalReviewRecord});
 if(!ordinaryFunctional(func))return null;
 const claims=[f.name,o.officialClaim,o.officialFormat,o.officialCaution,o.officialCautionQuote,o.internalCaution,o.caution,o.ingredientCaution,o.existingFormulaCaution,...functional.functionalClaimText(o),facts.role?.quote,dir.quote,dir.value].filter(x=>typeof x==='string').join(' ');
 if(special.test(claims))return null;
 // Explicit directions establish routine use, not cleansing strength or comfort.
 let format;
 if(cleanser){
  if(nonOrdinary.test(claims)||noRinse.test(dir.value)||!rinse.test(dir.value)||!water.test(dir.value)||!ingredients.some(x=>surfactant.test(x)))return null;
  format=/폼|거품|foam/iu.test(f.name)?'foam':/젤|gel/iu.test(f.name)?'gel':null;
  if(!format)return null;
 }else{
  if(rinse.test(dir.value)||!leave.test(dir.value)||f.hydrationSignal!==true||!ingredients.some(x=>hydrate.test(x)))return null;
  format='leave_on';
 }
 if((facts.routineFormat&&facts.routineFormat.value!==format)||(!facts.routineFormat&&Object.hasOwn(e.facts??{},'routineFormat')))return null;
 if(Object.hasOwn(e.facts??{},'precautions')&&facts.precautions?.value!=='ordinary_use_precautions')return null;
 const roleBasis=facts.role?.value===expectedRole?'reviewed_role':!Object.hasOwn(e.facts??{},'role')?'verified_formula_and_usage_inference':null;
 if(!roleBasis)return null;
 return {version:VERSION,lookupId:id,formulaHash:hash,sourceUrl:f.sourceUrl,faceBasis,roleBasis,format,
  precautionsBasis:facts.precautions?'reviewed_precautions':'manufacturer_precautions_not_structured',
  functionalLabelStatus:func.status,cautionIngredients:[...new Set(cautionIngredients)],measuredPerformance:false,measuredTolerability:false,
  limitations:'일반 성인의 기본관리 용도만 비교. 성분 주의 신호 및 미확인 사용감은 별도로 표시하며 기능성 효능·민감성 적합은 평가하지 않음.'};
}
module.exports={VERSION,derive,ordinaryFunctional};
