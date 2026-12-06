// Review-only field-level evidence. This module never grants eligibility or writes approvals.
const {matchIngredientSignals}=require("./qualificationIngredientSignals");
const ingredientFields=Object.freeze({humectants:"humectantIngredients",emollients:"emollientIngredients",barrierRelated:"barrierRelatedIngredients",soothingRelated:"soothingRelatedIngredients",toneRelated:"toneRelatedIngredients",cleansingAbsorbents:"cleansingAbsorbentIngredients",cautionSignals:"cautionSignalIngredients"});
const basicFields=new Set(["facialUse","useDirections","role","format","texture"]);
const trialFields=new Set(["hydrationMeasurement","irritationMeasurement","cleansingMeasurement"]);
const experienceFields=new Set(["absorption","spread","finish","tightness","irritationObserved"]);
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const norm=x=>String(x??"").normalize("NFKC").trim();
const https=x=>{try{const u=new URL(x);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
const date=x=>Date.parse(typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+"T00:00:00+09:00":x);
const current=(x,now)=>Number.isFinite(date(x))&&date(x)<=now&&now-date(x)<=90*86400000;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const goodValue=(key,v,f)=>key==="facialUse"?v==="face":key==="role"?v===(f.category==="cleanser"?"cleansing":f.category==="sunscreen"?"uv_protection":"hydration"):key==="sunProtection"?!!v&&/^(?:[1-9]\d?\+?)$/.test(v.spf)&&/^\+{1,4}$/.test(v.pa):key==="texture"?["light","medium","rich"].includes(v):key==="format"?["foam","gel","milk","cream","lotion","leave_on","rinse_off","liquid","essence","serum","balm","oil","water"].includes(v):nonempty(v);
function reviewedIdentity(link,formula,id){
 return !!link&&link.lookupId===id&&link.market==="KR"&&norm(link.name)===norm(formula.name)&&norm(link.volume)===norm(formula.volume)&&link.category===formula.category&&link.reviewed===true&&link.unresolvedConflict===false&&https(link.proofUrl)&&nonempty(link.proof)&&["official_sku_cross_reference","matched_gtin","reviewed_package_and_option"].includes(link.basis);
}
// An ingredient list match alone does not establish a trial batch or percentages.
function declaredFormulaMatch(link,formula,hash){
 return link?.formulaHash===hash&&Array.isArray(link.observedIngredients)&&link.observedIngredients.length>0&&same(link.observedIngredients,formula.ingredients)&&https(link.formulaProofUrl);
}
function assessEvidence({id,formula,hash,claim,now=Date.now()}={}){
 const reject=reason=>({accepted:false,reason});
 if(!formula||!nonempty(id)||!nonempty(hash)||!claim||claim.lookupId!==id||claim.formulaHash!==hash)return reject("canonical_identity_mismatch");
 const {field,sourceType,value,sourceUrl,checkedAt,quote,identity}=claim;
 if(claim.verification!=="reviewed"||!current(checkedAt,now)||!https(sourceUrl)||!nonempty(quote)||claim.unresolvedConflict===true)return reject("source_pending_stale_or_conflicting");
 const canonical=sourceType==="official_domestic_product_page"&&sourceUrl===formula.sourceUrl;
 const sku=canonical||reviewedIdentity(identity,formula,id);
 if(!canonical&&identity?.observedIngredients!=null&&(!Array.isArray(identity.observedIngredients)||!same(identity.observedIngredients,formula.ingredients)))return reject("declared_formula_conflict");
 const declaration=canonical||declaredFormulaMatch(identity,formula,hash);
 const ok=(tier,use,link)=>({accepted:true,tier,use,link,field,value,sourceUrl,checkedAt,quote,sourceType,formulaHash:hash});
 if(sourceType==="official_domestic_product_page"){
  if(!canonical)return reject("canonical_url_mismatch");
  if(!(basicFields.has(field)||field==="sunProtection")||!goodValue(field,value,formula))return reject("unsupported_official_claim");
  return ok("A","descriptive_fact","canonical_record");
 }
 if(["manufacturer_domestic_guide","responsible_seller_store","verified_domestic_packaging"].includes(sourceType)){
  if(!sku||claim.directAccessVerified!==true||!https(claim.authorityProofUrl)||!nonempty(claim.authorityProof))return reject("official_source_identity_unverified");
  if(!(basicFields.has(field)||field==="sunProtection")||!goodValue(field,value,formula))return reject("unsupported_official_claim");
  if(field==="sunProtection"&&!declaration)return reject("formula_declaration_required");
  return ok("A","descriptive_fact",declaration?"declared_formula_match":"product_only");
 }
 if(["authorized_retailer_disclosure","retailer_product_description"].includes(sourceType)){
  if(!sku||claim.directAccessVerified!==true)return reject("retailer_identity_unverified");
  if(!basicFields.has(field)||!goodValue(field,value,formula))return reject("unsupported_retailer_claim");
  return ok("B",declaration?"descriptive_fact":"limited_product_description",declaration?"declared_formula_match":"product_only");
 }
 if(sourceType==="same_finished_product_study"){
  const t=claim.study;
  if(!sku||!declaration||!trialFields.has(field)||!t||t.versionVerified!==true||!https(t.versionProofUrl)||!nonempty(t.versionProof)||!nonempty(t.institution)||!Number.isInteger(t.sampleSize)||t.sampleSize<1||!nonempty(t.population)||!nonempty(t.duration)||!nonempty(t.conditions)||!nonempty(t.endpoint)||!nonempty(t.method)||!nonempty(t.limitations)||!Number.isFinite(value?.measurement)||!nonempty(value?.unit))return reject("study_version_or_method_unverified");
  return ok("S","endpoint_specific_measurement","trial_version_reviewed");
 }
 if(sourceType==="internal_verified_formula_analysis"){
  const group=Object.keys(ingredientFields).find(k=>ingredientFields[k]===field);
  const expected=group?matchIngredientSignals(formula.ingredients)[group]:null;
  const valid=field==="hydrationRoleSignal"?value===true&&formula.hydrationSignal===true:Array.isArray(expected)&&expected.length>0&&same(value,expected);
  if(sourceUrl!==formula.sourceUrl||!valid)return reject("unsupported_internal_inference");
  return ok("C","inference_only","canonical_record");
 }
 if(sourceType==="public_review_observation"){
  if(!sku||claim.directAccessVerified!==true||!experienceFields.has(field)||!nonempty(value))return reject("review_identity_or_field_unverified");
  return ok("D","observation_only",declaration?"declared_formula_match":"product_only");
 }
 // Actual consent-based aggregate validation stays in the existing experience service.
 // Do not accept an asserted count or a fabricated score from an evidence row.
 return reject("unsupported_source");
}
function summarizeFields(rows){
 const fields={},conflicts=[];
 for(const row of rows.filter(x=>x.accepted)){
  (fields[row.field]??=[]).push(row);
 }
 const descriptive={};
 for(const [field,items] of Object.entries(fields)){
  const facts=items.filter(x=>["descriptive_fact","limited_product_description"].includes(x.use));
  if(!facts.length)continue;
  if(facts.some(x=>!same(x.value,facts[0].value))){conflicts.push(field);continue;}
  descriptive[field]=facts.find(x=>x.link==="canonical_record")??facts.find(x=>x.tier==="A"&&x.link==="declared_formula_match")??facts.find(x=>x.link==="declared_formula_match")??facts.find(x=>x.tier==="A")??facts[0];
 }
 return {fields,descriptive,conflicts};
}
// Only compare a relevant, corroborated descriptive preference in the already
// eligible pool. Product-only B, internal inference and reviews cannot displace
// an eligible product with verified fit. No invented numerical scores.
function compareDescriptivePreference(rows,field,preference){
 if(!nonempty(preference))return rows.map(x=>({...x,comparison:"not_requested"}));
 return rows.map(x=>{
  const fact=x.evidence?.descriptive?.[field];
  const comparable=x.eligible===true&&!x.evidence?.conflicts?.includes(field)&&fact&&
    ((fact.tier==="A"||fact.tier==="B")&&["canonical_record","declared_formula_match"].includes(fact.link));
  return {...x,comparison:!comparable?"not_comparable":same(fact.value,preference)?"description_matches_preference":"description_differs"};
 });
}
function auditCanonicalFields({id,formula,hash,evidence,now=Date.now()}){
 if(evidence&&(evidence.lookupId!==id||evidence.formulaHash!==hash))return {identityConflict:true,...summarizeFields([])};
 const claims=Object.entries(evidence?.facts??{}).map(([field,fact])=>({...fact,field,lookupId:id,formulaHash:hash}));
 if(formula.hydrationSignal===true)claims.push({field:"hydrationRoleSignal",value:true,lookupId:id,formulaHash:hash,sourceType:"internal_verified_formula_analysis",sourceUrl:formula.sourceUrl,checkedAt:formula.checkedAt,verification:"reviewed",quote:"Existing verified formula hydration-role signal (internal inference, not measured efficacy)."});
 for(const [group,ingredients] of Object.entries(matchIngredientSignals(formula.ingredients))){
  if(ingredients.length)claims.push({field:ingredientFields[group],value:ingredients,lookupId:id,formulaHash:hash,sourceType:"internal_verified_formula_analysis",sourceUrl:formula.sourceUrl,checkedAt:formula.checkedAt,verification:"reviewed",quote:"Declared ingredient-name match only; no concentration, clinical efficacy or measured tolerance inferred."});
 }
 return {identityConflict:false,...summarizeFields(claims.map(claim=>assessEvidence({id,formula,hash,claim,now})))};
}
function summarizeSupplementaryEvidence(graded){
 const rows=Object.entries(graded.fields??{}).flatMap(([field,items])=>items.filter(x=>!graded.conflicts?.includes(field)&&(["S","C","D"].includes(x.tier)||x.use==="limited_product_description"||x.link==="product_only")).map(x=>({field,tier:x.tier,use:x.use,link:x.link,value:x.value,sourceUrl:x.sourceUrl,checkedAt:x.checkedAt,formulaHash:x.formulaHash})));
 return rows.filter((x,i)=>rows.findIndex(y=>same(x,y))===i);
}
module.exports={assessEvidence,summarizeFields,compareDescriptivePreference,auditCanonicalFields,summarizeSupplementaryEvidence};
