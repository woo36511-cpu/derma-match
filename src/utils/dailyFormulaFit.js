// C-grade ingredient-presence inference, never a measured fit, safety or efficacy score.
// Ingredient order is a heuristic only: low-concentration ingredients can be unordered.
const {classifyCompositionIngredients,normalizeCompositionIngredient}=require('./internalCompositionComparison.js');
const VERSION='daily_formula_fit_v1';
const slots=new Set(['toner','serum','cream','moisturizer','sunscreen','cleanser','gel_cleanser','cleansing_milk']);
const rank={inferred_match:0,unconfirmed:1,different_tendency:2};
function inferDailyFormulaFit({ingredients,slot,context={}}={}){
 if(!slots.has(slot)||!Array.isArray(ingredients)||!ingredients.length||ingredients.some(x=>typeof x!=='string'||!x.trim()))return null;
 const level=context.level;
 const band=Number.isFinite(level)&&level>=1&&level<=10?(level<=4?'dry':level<=6?'balanced':'oily'):null;
 const groups=classifyCompositionIngredients(ingredients);
 // Preserve the actual declared spelling for explanations, not aliases or quantities.
 const originals=new Map(ingredients.map(x=>[normalizeCompositionIngredient(x),x]));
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
 const match=band&&bands.includes(band)?'inferred_match':band&&bands.length?'different_tendency':'unconfirmed';
 const needs=context.careNeeds??{};
 const wanted=n=>Number.isFinite(needs[n])&&needs[n]>=5;
 const supportMatches=[];
 const add=(goal,label,names)=>{if(names.length)supportMatches.push({goal,label,ingredients:display(names)});};
 // A rinse-off ingredient list cannot establish a meaningful leave-on benefit.
 if(!rinseOff){
  if(wanted('hydrationNeed')||context.mainConcern==='dehydration'||band==='dry')add('hydration','수분·보습 관련',groups.humectant);
  if(wanted('barrierCareNeed'))add('barrier','장벽 보습 관련',groups.barrierLipid);
  if(wanted('soothingNeed'))add('soothing','진정 관련',groups.soothingRelated);
  // PMID 16766489 studied a specific topical niacinamide formulation; presence
  // alone is not evidence that this product has the studied concentration/effect.
  if(context.mainConcern==='oiliness')add('oiliness','유분 관리 관련',groups.toneRelated.filter(x=>/^(나이아신아마이드|niacinamide)$/iu.test(x)));
  // Only an explicitly requested cosmetic tone goal; never infer a whitening claim.
  if(wanted('toneCareNeed')||context.mainConcern==='uneven_tone')add('tone','피부톤 관리 관련',groups.toneRelated);
 }
 return {version:VERSION,grade:'C',band,bands,tendency,match,supportMatches,
  basisIngredients:display([...groups.humectant,...groups.emollient,...groups.occlusive,...groups.barrierLipid].filter(x=>front.has(x))),
  measuredHydration:null,measuredTexture:null,clinicalEfficacyValidated:false,approvalEffect:'none'};
}
// Match direction, then coverage of distinct requested goals (not ingredient count or potency).
function compareFormulaFit(a,b){
 const x=a?.formulaFit,y=b?.formulaFit;
 return (rank[x?.match]??1)-(rank[y?.match]??1)||(y?.supportMatches?.length??0)-(x?.supportMatches?.length??0);
}
module.exports={VERSION,inferDailyFormulaFit,compareFormulaFit};
