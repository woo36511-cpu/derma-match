import { fingerprint } from './evaluate.mjs';
import { buildShadowReport, contextAllowsComparison } from './tieredEvidencePilot.mjs';

const sources=new Set(['official_manufacturer_catalog','official_manufacturer_guide','official_domestic_importer','verified_manufacturer_store','finished_product_test_report']);
const https=x=>{try{return new URL(x).protocol==='https:';}catch{return false;}};
const text=x=>typeof x==='string'&&x.trim().length>0;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const basicCategories=new Set(['cleanser','toner','serum','moisturizer']);
const factTypes={facialUse:v=>v==='face',useDirections:text,role:v=>['hydration','cleansing'].includes(v),texture:v=>['light','medium','rich'].includes(v)};
// Alternative official-source records remain separate. A hash is a binding to the
// already verified formula, not proof by itself of the external source's identity.
export function reviewAlternativeFacts({lookupId,formula,listing,records=[],existingFacts={}}){
 const accepted={}, rejected=[], conflicted=new Set();
 if(!formula||!listing||listing.id!==lookupId||listing.name!==formula.name||listing.volume!==formula.volume||listing.category!==formula.category||listing.officialUrl!==formula.sourceUrl)
  return {accepted,rejected:records.map(()=>({reason:'listing_identity_mismatch'}))};
 const hash=fingerprint(formula);
 for(const r of records){
  const key=r?.key, i=r?.identity;
  const fail=reason=>rejected.push({key,reason});
  if(!Object.hasOwn(factTypes,key)||!factTypes[key](r.value)){fail('unsupported_fact');continue;}
  if(r.lookupId!==lookupId||r.formulaHash!==hash||i?.formulaHash!==hash||i?.name!==formula.name||i?.volume!==formula.volume||i?.market!=='KR'||i?.category!==formula.category||i?.verified!==true||!text(i?.proof)||!https(i?.proofUrl)||!text(i?.reviewer)){fail('identity_unverified');continue;}
  if(!sources.has(r.sourceType)||!https(r.sourceUrl)||!text(r.authorityProof)||r.verification!=='reviewed'||!text(r.quote)||!Number.isFinite(Date.parse(r.checkedAt))){fail('source_unverified');continue;}
  if(r.sourceType==='finished_product_test_report'){fail('test_report_requires_separate_method_review');continue;}
  if(key==='role'&&r.value!==(formula.category==='cleanser'?'cleansing':'hydration')){fail('role_mismatch');continue;}
  if(conflicted.has(key)){fail('conflicting_fact');continue;}
  if((Object.hasOwn(existingFacts,key)&&!equal(existingFacts[key]?.value,r.value))||(Object.hasOwn(accepted,key)&&!equal(accepted[key].value,r.value))){delete accepted[key];conflicted.add(key);fail('conflicting_fact');continue;}
  if(Object.hasOwn(existingFacts,key)){fail('already_recorded');continue;}
  // Preserve the real source URL/type; never recast as original domestic page.
  accepted[key]={...r,interpretation:'verified descriptive statement; not a measured outcome'};
 }
 return {accepted,rejected};
}

// This is a proposal queue, NOT a new production eligibility gate. Unknown
// sensory properties and individual tolerability remain unknown, not low risk.
export function buildAlternativeReviewQueue(inputs){
 const shadow=buildShadowReport(inputs);
 const rows=shadow.rows.filter(r=>r.grade==='B'&&r.comparisonEligible&&basicCategories.has(inputs.formulas[r.lookupId]?.category)).map(r=>{
  const f=inputs.formulas[r.lookupId];
  const signals=r.texture.ingredientSignals;
  const supported=f.category==='cleanser'||signals.humectants.length>0||signals.emollients.length>0;
  return {lookupId:r.lookupId,formulaHash:r.formulaHash,category:f.category,
   decision:supported?'limited_basic_review_proposal':'insufficient_basic_formula_support',
   strictStatus:r.strictStatus,remainingGaps:r.strictGaps,
   formulaSupport:signals,formatLabel:r.texture.formLabel,
   comparativeTexture:r.texture.source==='reviewed_official_description_not_measured'?r.texture.range:null,
   hydrationScore:null,irritationScore:null,measuredEfficacy:null,
   restriction:'adult general basic-care review only; no sensitivity, treatment, ranking, purchase or auto substitution',
   requiresHumanReview:true,approvalEffect:'none',productionEffect:'none'};
 });
 return {total:shadow.total,strictCounts:shadow.strictCounts,shadowCounts:shadow.counts,
  proposals:contextAllowsComparison(inputs.context)?rows.filter(r=>r.decision==='limited_basic_review_proposal'):[],
  approvalEffect:'none',productionEffect:'none'};
}
