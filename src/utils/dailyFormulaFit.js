// C-grade ingredient-presence inference, never a measured fit, safety or efficacy score.
// Ingredient order is a heuristic only: low-concentration ingredients can be unordered.
const {classifyCompositionIngredients,normalizeCompositionIngredient}=require('./internalCompositionComparison.js');
const VERSION='daily_formula_fit_v2';
const slots=new Set(['toner','serum','cream','moisturizer','sunscreen','cleanser','gel_cleanser','cleansing_milk']);
const rank={inferred_match:0,unconfirmed:1,different_tendency:2};
// Exact ingredient-function additions for daily comparison only. Do not silently
// change the older composition-cohort percentiles or approval contracts.
// https://cosmileeurope.eu/inci/detail/17975/hydrolyzed-hyaluronic-acid/
// https://cosmileeurope.eu/inci/detail/14518/sodium-acetylated-hyaluronate/
// https://cosmileeurope.eu/inci/detail/14810/sodium-hyaluronate-crosspolymer/
const additionalHumectants=/^(하이드롤라이즈드하이알루로닉애씨드|hydrolyzed hyaluronic acid|소듐아세틸레이티드하이알루로네이트|sodium acetylated hyaluronate|소듐하이알루로네이트크로스폴리머|sodium hyaluronate crosspolymer)$/iu;
const validAxis=x=>Number.isFinite(x)&&x>=0&&x<=10;
// Use both reported axes; a single oil-minus-dryness level can mask simultaneous needs.
// These are routing heuristics, not diagnostic skin types or measured thresholds.
function skinPattern(context,band){
 const profile=context.experienceSkinProfile;
 const state=profile?.skinState??context.skinState??{};
 const assessment=profile?.observationAssessment;
 const observed=context.observedSkin??assessment?.resolvedObservations??{};
 const dry=validAxis(state.dryness)?state.dryness:null;
 const oil=validAxis(state.oiliness)?state.oiliness:null;
 const dehydration=validAxis(state.dehydration)?state.dehydration:null;
 const unknown={kind:'unconfirmed',basis:'incomplete_survey',needsWater:false};
 // An adaptive survey can use level 5 for incomplete inputs. It is not a
 // reported balanced skin type. Do not resolve missing axes from that level.
 if(assessment?.canRecommendBasics===false||assessment?.currentIrritation===true||assessment?.typeComplete===false||['partial','guidance_only','insufficient','inconsistent'].includes(assessment?.status))return unknown;
 if((dry===null)!==(oil===null)||[state.dryness,state.oiliness,state.dehydration].some(x=>x!=null&&!validAxis(x)))return unknown;
 // The older observed-skin-v2 profile encodes transient tightness as
 // dryness 3 and does not forward resolvedObservations.
 const transient=observed.washOnly===true||observed.drynessTiming==='wash'||
  (profile?.surveyVersion==='observed-skin-v2'&&dry===3);
 const tZone=observed.observedOil==='tzone'||(!observed.observedOil&&
  profile?.surveyVersion==='observed-skin-v2'&&profile.skinType==='복합성 성향');
 const reportedDry=(dehydration!==null&&dehydration>=4)||(!transient&&(
  (dry!==null&&dry>=4)||['cheeks','tzone','whole'].includes(observed.drynessArea)));
 const needsWater=reportedDry||(Number.isFinite(context.careNeeds?.hydrationNeed)&&context.careNeeds.hydrationNeed>=5);
 if(tZone)return {kind:'combination',basis:'reported_oil_area',needsWater};
 if(((oil!==null&&oil>=5)||observed.observedOil==='whole')&&reportedDry)
  return {kind:'oily_with_dryness',basis:'reported_combined_needs',needsWater:true};
 // The legacy questionnaire does not send observedSkin. Respect its
 // combined pattern without claiming that a specific area was observed.
 if(dry!==null&&oil!==null&&!observed.observedOil&&!transient){
  if(profile?.skinType==='복합성')return {kind:'combination',basis:'legacy_survey_type',needsWater};
  if(profile?.skinType==='수부지')return {kind:'oily_with_dryness',basis:'legacy_survey_type',needsWater:true};
 }
 if(transient&&!reportedDry&&(oil===null||oil<5))return {kind:'unconfirmed',basis:'wash_only',needsWater:false};
 if(oil!==null&&dry!==null){
  if(oil>=5)return {kind:'oily',basis:'reported_axes',needsWater};
  if(reportedDry)return {kind:'dry',basis:'reported_axes',needsWater};
  return {kind:'balanced',basis:'reported_axes',needsWater};
 }
 return {kind:band??'unconfirmed',basis:band?'legacy_level':'unknown',needsWater};
}
function inferDailyFormulaFit({ingredients,slot,context={}}={}){
 if(!slots.has(slot)||!Array.isArray(ingredients)||!ingredients.length||ingredients.some(x=>typeof x!=='string'||!x.trim()))return null;
 const level=context.level;
 const band=Number.isFinite(level)&&level>=1&&level<=10?(level<=4?'dry':level<=6?'balanced':'oily'):null;
 const pattern=skinPattern(context,band);
 const groups=classifyCompositionIngredients(ingredients);
 // Preserve the actual declared spelling for explanations, not aliases or quantities.
 const originals=new Map(ingredients.map(x=>[normalizeCompositionIngredient(x),x]));
 groups.humectant=[...new Set([...groups.humectant,...[...originals.keys()].filter(x=>additionalHumectants.test(x))])];
 const display=xs=>[...new Set(xs)].map(x=>originals.get(x));
 const rinseOff=['cleanser','gel_cleanser','cleansing_milk'].includes(slot);
 const front=new Set(ingredients.slice(0,8).map(normalizeCompositionIngredient));
 const frontHas=xs=>xs.some(x=>front.has(x));
 const humectant=frontHas(groups.humectant);
 const lipid=frontHas([...groups.emollient,...groups.occlusive,...groups.barrierLipid]);
 const occlusive=frontHas(groups.occlusive.filter(x=>!/^(다이메티콘|dimethicone)$/iu.test(x)));
 let tendency='unconfirmed',bands=[];
 if(rinseOff)tendency='rinse_off_unconfirmed';
 else if(lipid&&occlusive){tendency='moisture_sealing_signal';bands=['dry'];}
 else if(humectant&&lipid){tendency='mixed_moisture_signal';bands=['dry','balanced'];}
 else if(humectant){
  // Not proof of lightweight texture or absence of oils; only a hydration-first signal.
  tendency='humectant_forward_signal';bands=['balanced','oily'];
  if(slot==='toner'||slot==='serum')bands.unshift('dry');
 }else if(lipid){tendency='lipid_signal';bands=['dry'];}
 // Both water and oil needs remain visible. Mixed and humectant-forward
 // formulas are plausible candidates; this is not a prediction of finish.
 const mixedNeeds=['combination','oily_with_dryness'].includes(pattern.kind);
 const matchesMixed=['humectant_forward_signal','mixed_moisture_signal'].includes(tendency);
 const effectiveBand=['dry','balanced','oily'].includes(pattern.kind)?pattern.kind:null;
 const match=rinseOff||!bands.length?'unconfirmed':mixedNeeds?
  (matchesMixed?'inferred_match':'different_tendency'):effectiveBand?
  (bands.includes(effectiveBand)?'inferred_match':'different_tendency'):'unconfirmed';

 const needs=context.careNeeds??{};
 const wanted=n=>Number.isFinite(needs[n])&&needs[n]>=5;
 const supportMatches=[],informationalMatches=[];
 const add=(goal,label,names)=>{if(names.length)supportMatches.push({goal,label,ingredients:display(names)});};
 // A rinse-off ingredient list cannot establish a meaningful leave-on benefit.
 if(!rinseOff&&!['incomplete_survey','wash_only'].includes(pattern.basis)){
  if(wanted('hydrationNeed')||context.mainConcern==='dehydration'||pattern.needsWater||pattern.kind==='dry')add('hydration','수분·보습 관련',groups.humectant);
  if(wanted('barrierCareNeed'))add('barrier','장벽 보습 관련',groups.barrierLipid);
  if(wanted('soothingNeed'))add('soothing','진정 관련',groups.soothingRelated);
  // PMID 16766489 studied a specific topical niacinamide formulation; presence
  // alone is not evidence that this product has the studied concentration/effect.
  if(context.mainConcern==='oiliness'||pattern.kind==='oily_with_dryness'){
   const names=groups.toneRelated.filter(x=>/^(나이아신아마이드|niacinamide)$/iu.test(x));
   if(context.mainConcern==='oiliness')add('oiliness','유분 관리 관련',names);
   else if(names.length)informationalMatches.push({goal:'oiliness',label:'유분 관리 관련',ingredients:display(names)});
  }
  // Only an explicitly requested cosmetic tone goal; never infer a whitening claim.
  if(wanted('toneCareNeed')||context.mainConcern==='uneven_tone')add('tone','피부톤 관리 관련',groups.toneRelated);
 }
 // Keep the exact declared names and optional amounts; no concentration is
 // derived from list position, number of ingredients, or unrecognized labels.
 const roles=rinseOff?['surfactant','humectant','oilAbsorbent','cautionSignal']:
  ['humectant','emollient','occlusive','barrierLipid','soothingRelated','toneRelated','exfoliatingRelated','cautionSignal'];
 const composition=Object.fromEntries(roles.map(role=>[role,display(groups[role])]));
 const recognized=new Set(Object.values(groups).flat());
 const disclosedAmounts=ingredients.filter(x=>/\(\s*\d+(?:[.,]\d+)*\s*(?:%|ppm|ppb|ppt)\s*\)$/iu.test(x));
 const primaryGoal=context.mainConcern==='dehydration'?'hydration':
  context.mainConcern==='oiliness'?'oiliness':context.mainConcern==='uneven_tone'?'tone':null;
 return {version:VERSION,grade:'C',evidenceType:'ingredient_inference',band,bands,tendency,match,supportMatches,informationalMatches,
  skinPattern:pattern.kind,skinPatternBasis:pattern.basis,composition,disclosedAmounts,
  unclassifiedLabelCount:[...originals.keys()].filter(x=>!recognized.has(x)).length,
  primaryGoalMatched:primaryGoal!==null&&supportMatches.some(x=>x.goal===primaryGoal),
  actualCleansingPower:null,measuredTolerability:null,measuredEfficacy:null,
  basisIngredients:display([...groups.humectant,...groups.emollient,...groups.occlusive,...groups.barrierLipid].filter(x=>front.has(x))),
  measuredHydration:null,measuredTexture:null,clinicalEfficacyValidated:false,approvalEffect:'none'};
}
// Match direction, then the primary goal and distinct requested goals (not potency).
function compareFormulaFit(a,b){
 const x=a?.formulaFit,y=b?.formulaFit;
 return (rank[x?.match]??1)-(rank[y?.match]??1)||Number(y?.primaryGoalMatched===true)-Number(x?.primaryGoalMatched===true)||(y?.supportMatches?.length??0)-(x?.supportMatches?.length??0);
}
module.exports={VERSION,inferDailyFormulaFit,compareFormulaFit};
