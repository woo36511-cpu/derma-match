import functionalReview from '../../src/utils/qualificationFunctionalReview.js';
// Ordinary facial-care comparison, based on historical catalog review practice.
 // All numeric values are conservative routing heuristics, not measured performance.
export const HOLISTIC_RULE='holistic-ordinary-care-v1';
const categories=new Set(['cleanser','toner','serum','moisturizer']);
const targetBands={
 dry:{level:3,skin:['건성']},normal:{level:5,skin:['중성']},
 combination:{level:6,skin:['복합성']},oily:{level:8,skin:['지성']},
 normal_dry:{level:4,skin:['건성','중성']},
 normal_combination:{level:5,skin:['중성','복합성']},
 combination_oily:{level:7,skin:['복합성','지성']}
};
const texturePoints={light:7,medium:5,rich:2};
const keys=['facialUse','useDirections','role','texture','skinTarget','routineFormat','precautions'];
const ingredients={
 humectant:/^(글리세린|글리세롤|부틸렌글라이콜|프로판다이올|베타인|판테놀|소듐하이알루로네이트|하이알루로닉애씨드|트레할로오스|glycerin|glycerol|panthenol|betaine|sodium hyaluronate)$/iu,
 emollient:/^(스쿠알란|미네랄오일|페트롤라툼|시어버터|다이메티콘|카프릴릭\/카프릭트라이글리세라이드|세테아릴알코올|squalane|petrolatum|dimethicone|mineral oil)$/iu,
 lipids:/^(세라마이드[\p{L}]+|콜레스테롤|피토스핑고신|ceramide [a-z]+|cholesterol|phytosphingosine)$/iu,
 surfactant:/코코일|라우로일|미리스토일|코카미도프로필베타인|코코베타인|라우릴베타인|글루코사이드|설포석시네이트|이세티오네이트|글루타메이트|타우레이트|설페이트|코코암포|cocoyl|lauroyl|glucoside|betaine|isethionate|glutamate|taurate|sulfate|cocoampho/iu,
 caution:/향료|fragrance|parfum|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|limonene|linalool|citral|geraniol|eugenol|coumarin|변성알코올|에탄올|alcohol denat|^alcohol$|레티놀|레티날|retinol|retinal|retinoid|살리실|salicyl|글라이콜릭애씨드|글리콜릭애씨드|락틱애씨드|lactic acid|glycolic acid|만델릭|mandelic|글루코노락톤|gluconolactone|벤조일퍼옥사이드|benzoyl peroxide|트라넥사믹|tranexamic|알파-알부틴|alpha.arbutin|아스코빅애씨드|ascorbic acid|멘톨|menthol|캄파|camphor|파파인|papain|브로멜라인|bromelain|4-터피네올|석시닉애씨드|succinic acid|하이드롤라이즈드해면|스피큘|spicule|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질|장미꽃|tea tree|lavender|peppermint|bergamot|rosemary|lemon peel|orange peel|rose flower).*(?:오일|oil)/iu
};
const normalize=x=>String(x??'').normalize('NFKC').trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|%)\)\s*$/iu,'');
const special=/클렌징\s*밤|cleansing\s*balm|패드|\bpad\b|스크럽|필링|각질\s*제거|딥\s*클렌징|모공|미백|주름\s*개선|여드름|트러블\s*치료|팩\s*투\s*폼|팩\s*(?:겸용|클렌저|사용|으로)|스킨\s*팩|클레이|떡솝|미스트|버블|스팟|리무버|스피큘|리들\s*샷|\b(?:AHA|BHA|PHA|LHA|spicule|scrub|peel|remover|retinoid)\b/iu;
const rinse=/헹구|헹굼|헹궈|헹굴|씻어|씻기|rinse/iu;
const water=/미온수|온수|물|water/iu;
const noRinse=/헹굴\s*필요\s*(?:없|없이)|헹구지\s*(?:않|말|마)|씻어내지\s*(?:않|말|마)|(?:물|미온수|온수)\s*없이|(?:물|미온수|온수)(?:을|를)?\s*사용하지|no\s*rinse|without\s*rinsing/iu;
const current=(s,now)=>{const t=Date.parse(typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)?s+'T00:00:00+09:00':s);return Number.isFinite(t)&&t<=now&&now-t<=90*86400000;};
// These are official descriptive fields, never internal or generated facts.
export function validHolisticFact(key,x){
 if(key==='skinTarget')return Object.hasOwn(targetBands,x?.value);
 if(key==='routineFormat')return ['leave_on','foam','gel'].includes(x?.value);
 if(key==='precautions')return x?.value==='ordinary_use_precautions'&&typeof x.quote==='string'&&/이상|자극|상처|붉|가려|irritation|discontinue|wound/iu.test(x.quote);
 return false;
}
export function holisticReview({lookupId,listing,formula:f,hash,evidence:e,get,existing,functionalReviewRecord,now=Date.now(),allowUnknownTexture=true}){
 if(!categories.has(f.category))return {status:'outside_policy',gaps:[]};
 if(existing)return {status:'existing_profile_review',gaps:[]};
 const facts=Object.fromEntries(keys.map(k=>[k,get(k)]).filter(([,x])=>x&&current(x.checkedAt,now)&&x.unresolvedConflict!==true));
 const value=k=>facts[k]?.value;
 const cleanser=f.category==='cleanser';
 // Only an absent texture may use the restricted, target-confirmed route.
 // A contradictory or invalid submitted texture is still a hold; do not
 // reinterpret it as missing. Oily/combination need verified finish evidence.
 const targetLimited=allowUnknownTexture&&!facts.texture&&!Object.hasOwn(e?.facts??{},'texture')&&['dry','normal','normal_dry'].includes(value('skinTarget'));
 const gaps=keys.filter(k=>!facts[k]&&!(k==='texture'&&targetLimited)).map(k=>'collect_'+k);
 if(!current(f.checkedAt,now))gaps.push('recheck_current_formula');
 if(value('facialUse')!=='face')gaps.push('face_use_unverified');
 if(typeof value('useDirections')!=='string'||!value('useDirections').trim())gaps.push('directions_unverified');
 if(value('role')!==(cleanser?'cleansing':'hydration'))gaps.push('ordinary_role_unverified');
 if(!targetLimited&&!Object.hasOwn(texturePoints,value('texture')))gaps.push('texture_unverified');
 for(const k of ['skinTarget','routineFormat','precautions'])if(!validHolisticFact(k,facts[k]))gaps.push('review_'+k);
 const target=Object.hasOwn(targetBands,value('skinTarget'))?targetBands[value('skinTarget')]:null;
 const signals=Object.fromEntries(Object.entries(ingredients).map(([k,re])=>[k,f.ingredients.filter(x=>re.test(normalize(x)))]));
 const o=e?.observations??{};
 // Only positive, reviewed facts fill eligibility; observation text is a conservative veto/hint.
 const claims=[f.name,o.officialClaim,o.officialCaution,o.officialCautionQuote,...functionalReview.functionalClaimText(o),o.officialFormat,o.internalCaution,o.caution,facts.role?.quote,facts.useDirections?.quote,value('useDirections')].filter(x=>typeof x==='string').join(' ');
 const functionalBlock=functionalReview.functionalGap(functionalReview.classifyFunctional({id:lookupId,hash,evidence:e,reviewRecord:functionalReviewRecord}));
 if(functionalBlock)gaps.push(functionalBlock);
 if(special.test(claims)&&!functionalBlock)gaps.push('separate_special_use_review');
 if(signals.caution.length||functionalReview.additionalActiveReview(f.ingredients))gaps.push('individual_caution_review');
 if(e?.unresolvedConflict===true||o.unresolvedVersionConflict===true||o.unresolvedConflict===true||Object.values(e?.facts??{}).some(x=>x?.unresolvedConflict===true))gaps.push('source_conflict_review');
 if(cleanser){
  if(!['foam','gel'].includes(value('routineFormat'))||!/폼|거품|젤|foam|gel/iu.test(f.name)||/밀크|오일|워터|미셀라|milk|oil|micellar/iu.test(f.name))gaps.push('rinse_format_review');
  if(!rinse.test(value('useDirections')??'')||!water.test(value('useDirections')??'')||noRinse.test(value('useDirections')??''))gaps.push('water_rinse_review');
  // Betaine alone is a humectant; do not allow it to satisfy the surfactant gate.
  if(!signals.surfactant.some(x=>!/^betaine$|^베타인$/iu.test(normalize(x))))gaps.push('rinse_surfactant_review');
 }else{
  if(value('routineFormat')!=='leave_on'||rinse.test(value('useDirections')??''))gaps.push('leave_on_format_review');
  if(!signals.humectant.length&&!signals.emollient.length)gaps.push('hydration_formula_support');
 }
 if(gaps.length)return {status:'needs_evidence',gaps:[...new Set(gaps)],signals,facts};
 // Distinct axes: target skin is not inferred from texture; ingredient families
 // contribute a bounded routing value only, never amount, effect or safety.
 const texture=targetLimited?null:value('texture'),role=value('role'),category=f.category==='moisturizer'?'cream':f.category;
 const ruleVersion=targetLimited?'holistic-ordinary-target-limited-v2':HOLISTIC_RULE;
 const careProfile={hydrationSupport:cleanser?0:signals.humectant.length&&signals.emollient.length?5:3,lightweightFit:targetLimited?0:texturePoints[texture],soothingSupport:0,congestionSupport:0,barrierSupport:0};
 const caution=['공식 사용법을 따르고 이전에 반응한 성분이 있으면 피하세요.','처음에는 소량으로 확인하고 자극이 나타나면 중단하세요.'];
 const assessment={ruleVersion,kind:'internal_conservative_assessment',targetBasis:'manufacturer_target_not_measured_skin_fit',textureBasis:targetLimited?'unconfirmed_no_ranking_contribution':'manufacturer_description_not_measured',formulaSignals:signals,axisBasis:{hydrationSupport:cleanser?'rinse-off, no retained hydration claim':'verified presence of humectant/emollient families; conservative routing only',lightweightFit:targetLimited?'unknown, no ranking contribution':'reviewed descriptive texture',soothingSupport:'unknown, no ranking contribution',congestionSupport:'unknown, no ranking contribution',barrierSupport:'unknown, no ranking contribution'},postWashComfort:'unconfirmed',measuredHydration:false,measuredTolerability:false,clinicalEfficacyValidated:false};
 const draft={lookupId,...(targetLimited?{recommendationScope:'ordinary_target_limited',reviewedSkinTarget:value('skinTarget')}:{}),name:f.name,brand:listing.brand,category,volume:f.volume,usageArea:'face',hydrationLevel:target.level,texture,concerns:[role],ingredients:[...new Set([...signals.humectant,...signals.emollient,...signals.lipids,...signals.surfactant])],fullIngredients:f.ingredients,careProfile,skinTypes:target.skin,shortReason:targetLimited?'공식 대상 피부·사용법과 현행 전성분을 확인한 일반 기본관리 후보 (제형·실제 사용감 미확인)':'공식 용도·대상 피부·제형과 전성분 기반의 보수적 기본관리 비교 후보',caution,sensitivitySafe:false,beginnerFriendly:false,link:f.sourceUrl,usageType:category,usage:{when:'공식 사용법에 따름',howToUse:[value('useDirections')],caution},catalogAudit:{status:'reviewed',reviewedAt:facts.useDirections.checkedAt.slice(0,10),formulaStatus:'domestic_official',careProfileSource:'internal_conservative_assessment',careProfileNote:'제조사 표시와 성분 분류 기반 내부 비교값. 실제 보습량·세안 후 당김·내약성·효능 미확인.',qualificationRuleVersion:ruleVersion,formulaHash:hash,assessmentBasis:facts,internalAssessment:assessment,unknownScorePolicy:'zero ranking contribution, not zero efficacy'}};
 return {status:'ready_for_review',gaps:[],signals,facts,draft};
}
