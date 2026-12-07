// One shared planner/selector evidence contract. Existing #628 provenance gate
// remains necessary for alternate approval, with #631 field grades applied on top.
const tiers=require("./fieldEvidenceTiers");
const {reviewFieldConflict}=require("./fieldEvidenceConflictReview");
const current=(x,now)=>{const t=Date.parse(typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+"T00:00:00+09:00":x);return Number.isFinite(t)&&t<=now&&now-t<=90*86400000;};
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const https=x=>{try{const u=new URL(x);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
const sourceTypes=new Set(["manufacturer_domestic_guide","responsible_seller_store","authorized_retailer_disclosure","verified_domestic_packaging"]);
const allowed=new Set(["facialUse","useDirections","role","texture"]);
const required=["facialUse","useDirections","role"];
const validValue=(k,v,f)=>k==="facialUse"?v==="face":k==="role"?v===(f.category==="cleanser"?"cleansing":"hydration"):k==="texture"?["light","medium","rich"].includes(v):k==="useDirections"&&nonempty(v);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const linked=(row,id,f,hash)=>!!row&&row.lookupId===id&&row.formulaHash===hash&&row.canonicalUrl===f.sourceUrl&&row.name===f.name&&row.volume===f.volume&&row.category===f.category&&row.market==="KR";
function alternateClaims({id,formula,hash,row,now}){
 if(!row||!linked(row,id,formula,hash)||!["reviewed","description_reviewed"].includes(row.status)||!current(row.checkedAt,now)||!https(row.sourceUrl)||!([...sourceTypes,"retailer_product_description"].includes(row.sourceType)))return [];
 const identity={lookupId:id,name:row.name,volume:row.volume,category:row.category,market:row.market,reviewed:row.sameDomesticSkuVerified===true,unresolvedConflict:row.unresolvedVersionConflict,basis:row.identityBasis,proofUrl:row.identityProofUrl,proof:row.identityProof,formulaHash:row.displayedFormulaHash,observedIngredients:row.observedIngredients,formulaProofUrl:row.formulaProofUrl};
 return Object.entries(row.facts??{}).filter(([field,claim])=>allowed.has(field)&&claim?.sourceUrl===row.sourceUrl&&claim?.sourceType===row.sourceType).map(([field,claim])=>({...claim,field,lookupId:id,formulaHash:hash,identity,directAccessVerified:row.directAccessVerified,authorityProofUrl:row.authorityProofUrl,authorityProof:row.authorityProof}));
}
function gradeAlternate(args){
 return alternateClaims(args).map(claim=>tiers.assessEvidence({...args,claim}));
}
function validateAlternateRecord({id,formula,hash,row,now=Date.now()}){
 if(!row)return "no_alternate_record";
 if(row.status!=="reviewed")return "source_review_pending";
 if(!formula||!linked(row,id,formula,hash))return "identity_mismatch";
 if(!sourceTypes.has(row.sourceType)||!https(row.sourceUrl)||!https(row.authorityProofUrl)||!https(row.identityProofUrl)||!nonempty(row.authorityProof)||!nonempty(row.identityProof)||!nonempty(row.manufacturer)||!nonempty(row.responsibleSeller)||!nonempty(row.observedSku)||row.directAccessVerified!==true||row.sameDomesticSkuVerified!==true||row.displayedFormulaHash!==hash||row.unresolvedVersionConflict!==false)return "source_or_formula_unverified";
 if(!Array.isArray(row.observedIngredients)||!row.observedIngredients.length||!same(row.observedIngredients,formula.ingredients)||!https(row.formulaProofUrl))return "declared_formula_unverified";
 if(!current(row.checkedAt,now)||row.functionalStatus!=="none"||row.ordinaryUseReviewed!==true||row.unresolvedCautions!==false||!nonempty(row.cautionReview))return "safety_or_freshness_unverified";
 const entries=Object.entries(row.facts??{});
 if(!entries.length||entries.some(([k,v])=>!allowed.has(k)||v?.sourceUrl!==row.sourceUrl||v?.sourceType!==row.sourceType||v?.verification!=="reviewed"||!nonempty(v.quote)||!current(v.checkedAt,now)||!validValue(k,v.value,formula)))return "invalid_or_unsupported_fact";
 const grades=gradeAlternate({id,formula,hash,row,now});
 if(grades.length!==entries.length||grades.some(x=>!x.accepted||!["A","B"].includes(x.tier)||x.link!=="declared_formula_match"))return "field_provenance_unverified";
 return null;
}
function resolveBasicCareFacts({id,formula,hash,evidence,alternate,now=Date.now()}){
 const observations=evidence?.observations??{};
 // Approval facts and optional descriptive comparison are intentionally distinct.
 // Keep the original facts, grades, provenance, and approval gates unchanged.
 const result=(facts,reason,graded,alternateUsed=false,comparison=null)=>({facts,alternateUsed,reason,observations,graded,comparison});
 if(!formula||(evidence&&(evidence.lookupId!==id||evidence.formulaHash!==hash)))return result({},"canonical_identity_mismatch",tiers.summarizeFields([]));
 const original=evidence?.facts??{},facts={};
 const canonicalClaims=Object.entries(original).map(([field,claim])=>({...claim,field,lookupId:id,formulaHash:hash}));
 const canonical=canonicalClaims.map(claim=>tiers.assessEvidence({id,formula,hash,now,claim}));
 for(const x of canonical)if(x.accepted&&x.tier==="A"&&x.link==="canonical_record")facts[x.field]=original[x.field];
 const inferred=tiers.auditCanonicalFields({id,formula,hash,evidence,now}).fields.hydrationRoleSignal??[];
 const altGrades=gradeAlternate({id,formula,hash,row:alternate,now});
 // Structured supplementary claims do not fill missing eligibility facts.
 const supplemental=(Array.isArray(alternate?.supplementalClaims)?alternate.supplementalClaims:[]).map(claim=>tiers.assessEvidence({id,formula,hash,now,claim})).filter(x=>x.accepted&&["S","C","D"].includes(x.tier));
 const graded=tiers.summarizeFields([...canonical,...inferred,...altGrades,...supplemental]);
 const versionConflict=linked(alternate,id,formula,hash)&&alternate.directAccessVerified===true&&alternate.sameDomesticSkuVerified===true&&https(alternate.identityProofUrl)&&nonempty(alternate.identityProof)&&
  ((alternate.unresolvedVersionConflict===true&&https(alternate.formulaProofUrl))||(Array.isArray(alternate.observedIngredients)&&alternate.observedIngredients.length>0&&alternate.observedIngredients.every(nonempty)&&https(alternate.formulaProofUrl)&&!same(alternate.observedIngredients,formula.ingredients)));
 if(versionConflict)return result({},"declared_formula_conflict",graded);
 const reason=validateAlternateRecord({id,formula,hash,row:alternate,now});
 // Review the actual source claims, not flattened grades (which omit revision proof).
 // Do not let an unreviewed or only SKU-linked alternate resolve a conflict.
 const textureReview=reviewFieldConflict({id,formula,hash,field:"texture",now,
  claims:[...canonicalClaims,...(reason?[]:alternateClaims({id,formula,hash,row:alternate,now}))]});
 if(textureReview.status==="identity_or_version_review_required")return result({},"declared_formula_conflict",graded);
 function comparisonFor(approvedFacts){
  const old=graded.descriptive.texture;
  const existing=old?.value===approvedFacts.texture?.value&&["A","B"].includes(old?.tier)&&["canonical_record","declared_formula_match"].includes(old?.link)?old:null;
  // Only an exact, fully validated alternate can change a disputed optional description.
  const resolved=!reason&&graded.conflicts.includes("texture")&&textureReview.status==="descriptive_preference_proposal"?textureReview.comparisonCandidate:null;
  const selected=resolved??existing;
  return {descriptive:selected?{texture:selected}:{},
   conflicts:resolved?graded.conflicts.filter(field=>field!=="texture"):graded.conflicts,
   status:resolved?textureReview.status:graded.conflicts.includes("texture")?"unresolved_description_conflict":selected?"no_conflict":"no_comparable_description",
   reason:resolved?textureReview.reason:graded.conflicts.includes("texture")?(reason?"alternate_source_not_validated":textureReview.status):null};
 }
 if(reason)return result(facts,reason,graded,false,comparisonFor(facts));
 // Never overwrite an existing fact, even a stale one; reviewed disagreement
 // blocks the basic recommendation pending review, rather than picking a source.
 for(const [k,x] of Object.entries(alternate.facts))if(required.includes(k)&&Object.hasOwn(original,k)&&!same(original[k]?.value,x.value))return result({},"existing_fact_conflict",graded);
 let alternateUsed=false;
 for(const [k,x] of Object.entries(alternate.facts))if(!Object.hasOwn(original,k)){facts[k]=x;if(required.includes(k))alternateUsed=true;}
 return result(facts,null,graded,alternateUsed,comparisonFor(facts));
}
// Pin actual grade and source for eligibility facts; optional descriptive updates do not rewrite approvals.
function basicCareFactProvenance(facts,graded){
 return required.map(key=>{const x=facts[key];if(!x)return null;const g=graded?.fields?.[key]?.find(y=>y.sourceUrl===x.sourceUrl&&same(y.value,x.value)&&y.quote===x.quote);return {key,sourceUrl:x.sourceUrl,sourceType:x.sourceType,checkedAt:x.checkedAt,value:x.value,quote:x.quote,tier:g?.tier??null,link:g?.link??null};});
}
module.exports={validateAlternateRecord,resolveBasicCareFacts,basicCareFactProvenance};
