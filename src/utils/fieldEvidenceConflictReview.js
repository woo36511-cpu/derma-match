// Shadow conflict review only. Never writes or changes eligibility/approvals.
const {assessEvidence}=require("./fieldEvidenceTiers");
const exactLinks=new Set(["canonical_record","declared_formula_match"]);
const descriptiveFields=new Set(["texture","format","facialUse","role","useDirections","sunProtection"]);
const optionalFields=new Set(["texture","format"]);
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function day(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const time=Date.parse(value+"T00:00:00Z");
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value?time:null;
}
function kstCalendarDay(time){
 return Number.isFinite(time)?Math.floor((time+9*60*60*1000)/86400000)*86400000:null;
}
function checkedCalendarDay(value){
 if(typeof value!=="string")return null;
 if(/^\d{4}-\d{2}-\d{2}$/.test(value))return day(value);
 // An instant must specify its timezone before it can establish a Korean date.
 if(!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value))return null;
 return kstCalendarDay(Date.parse(value));
}
function verifiedSourceDay(claim,now){
 // A fresh crawl is not a fresh product description. Compare explicit reviewed
 // document revision dates on the Korean calendar, including early KST hours.
 const source=day(claim.sourceUpdatedOn);
 const checked=checkedCalendarDay(claim.checkedAt);
 const today=kstCalendarDay(now);
 return source!==null&&checked!==null&&today!==null&&source<=checked&&source<=today&&
  claim.sourceDateVerified===true&&claim.sourceDateProofUrl===claim.sourceUrl&&
  nonempty(claim.sourceDateQuote)?source:null;
}
function band(grade){
 if(grade.use!=="descriptive_fact"&&grade.use!=="limited_product_description")return null;
 if(grade.tier==="A")return exactLinks.has(grade.link)?4:2;
 if(grade.tier==="B")return exactLinks.has(grade.link)?3:1;
 return null;
}
// The bands represent provenance, not product performance or probabilities.
// Only equal bands are close enough to use a verified document revision date.
function reviewFieldConflict({id,formula,hash,field,claims=[],now=Date.now()}){
 // Explicit verified formula contradictions are product-wide, not merely a
 // disputed description. A different field cannot hide a version conflict.
 const allReviewed=claims.filter(Boolean).map(claim=>{
  const grade=assessEvidence({id,formula,hash,claim,now});
  return {claim,grade,band:grade.accepted?band(grade):null,sourceDay:verifiedSourceDay(claim,now)};
 });
 const reviewed=allReviewed.filter(x=>x.claim.field===field);
 const accepted=reviewed.filter(x=>x.grade.accepted);
 const candidates=accepted.filter(x=>x.band!==null&&descriptiveFields.has(field));
 const base={field,reviewed,selected:null,comparisonCandidate:null,approvalEffect:"none"};
 if(allReviewed.some(({claim,grade})=>{
  const related=claim.lookupId===id&&claim.formulaHash===hash;
  if(!related)return claim.field===field&&grade.reason==="canonical_identity_mismatch";
  if(grade.reason==="declared_formula_conflict"||claim.unresolvedConflict===true)return true;
  // Do not let canonical-source status conceal a contradictory declaration.
  const observed=claim.identity?.observedIngredients;
  return grade.accepted&&((observed!=null&&!same(observed,formula.ingredients))||
    (nonempty(claim.identity?.formulaHash)&&claim.identity.formulaHash!==hash));
 }))return {...base,status:"identity_or_version_review_required"};
 if(!candidates.length)return {...base,status:"no_comparable_description"};
 const topBand=Math.max(...candidates.map(x=>x.band));
 const top=candidates.filter(x=>x.band===topBand);
 const conflict=candidates.some(x=>!same(x.grade.value,candidates[0].grade.value));
 const topAgree=top.every(x=>same(x.grade.value,top[0].grade.value));
 const bySource=(a,b)=>a.grade.sourceUrl.localeCompare(b.grade.sourceUrl)||a.grade.quote.localeCompare(b.grade.quote);
 let selected,reason;
 if(topAgree){
  selected=[...top].sort(bySource)[0];
  reason=conflict?"higher_confidence":"corroborated_or_single";
 }else{
  // Every tied conflicting source must have its own verified revision date.
  if(top.some(x=>x.sourceDay===null))return {...base,status:"unresolved_source_date_missing"};
  const newest=Math.max(...top.map(x=>x.sourceDay));
  const latest=top.filter(x=>x.sourceDay===newest);
  if(latest.some(x=>!same(x.grade.value,latest[0].grade.value)))
   return {...base,status:"unresolved_equal_revision_date"};
  selected=[...latest].sort(bySource)[0];
  reason="newer_verified_revision";
 }
 // Required use/role/UV disagreements stay on manual review. Optional
 // descriptions may be proposed for existing eligible-pool comparison only.
 const optional=optionalFields.has(field)&&exactLinks.has(selected.grade.link);
 return {...base,status:conflict?(optional?"descriptive_preference_proposal":"required_fact_review_required"):"no_conflict",
  reason,selected:selected.grade,comparisonCandidate:optional?selected.grade:null,conflict};
}
module.exports={reviewFieldConflict};
