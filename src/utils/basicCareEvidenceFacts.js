// Narrow review-only provenance contract. Never converts third-party observations
// into official product-page facts or proves tolerability/clinical efficacy.
const current=(x,now)=>{const t=Date.parse(typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+"T00:00:00+09:00":x);return Number.isFinite(t)&&t<=now&&now-t<=90*86400000;};
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const https=x=>{try{const u=new URL(x);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
const sourceTypes=new Set(["manufacturer_domestic_guide","responsible_seller_store","authorized_retailer_disclosure","verified_domestic_packaging"]);
const allowed=new Set(["facialUse","useDirections","role"]);
const validValue=(k,v,f)=>k==="facialUse"?v==="face":k==="role"?v===(f.category==="cleanser"?"cleansing":"hydration"):k==="useDirections"&&nonempty(v);
// Records are explicit human/source reviews, not automatic assertions from a name.
function validateAlternateRecord({id,formula,hash,row,now=Date.now()}){
 if(!row)return "no_alternate_record";
 if(row.status!=="reviewed")return "source_review_pending";
 if(!formula||row.lookupId!==id||row.formulaHash!==hash||row.canonicalUrl!==formula.sourceUrl||row.name!==formula.name||row.volume!==formula.volume||row.category!==formula.category||row.market!=="KR")return "identity_mismatch";
 if(!sourceTypes.has(row.sourceType)||!https(row.sourceUrl)||!https(row.authorityProofUrl)||!https(row.identityProofUrl)||!nonempty(row.authorityProof)||!nonempty(row.identityProof)||!nonempty(row.manufacturer)||!nonempty(row.responsibleSeller)||!nonempty(row.observedSku)||row.directAccessVerified!==true||row.sameDomesticSkuVerified!==true||row.displayedFormulaHash!==hash||row.unresolvedVersionConflict!==false)return "source_or_formula_unverified";
 if(!current(row.checkedAt,now)||row.functionalStatus!=="none"||row.ordinaryUseReviewed!==true||row.unresolvedCautions!==false||!nonempty(row.cautionReview))return "safety_or_freshness_unverified";
 const entries=Object.entries(row.facts??{});
 if(!entries.length||entries.some(([k,v])=>!allowed.has(k)||v?.sourceUrl!==row.sourceUrl||v?.sourceType!==row.sourceType||v?.verification!=="reviewed"||!nonempty(v.quote)||!current(v.checkedAt,now)||!validValue(k,v.value,formula)))return "invalid_or_unsupported_fact";
 return null;
}
function resolveBasicCareFacts({id,formula,hash,evidence,alternate,now=Date.now()}){
 const identityValid=!evidence||(evidence.lookupId===id&&evidence.formulaHash===hash);
 if(!identityValid)return {facts:{},alternateUsed:false,reason:"canonical_identity_mismatch",observations:{}};
 const original=evidence?.facts??{},facts={};
 for(const [k,x] of Object.entries(original))if(x?.sourceType==="official_domestic_product_page"&&x.verification==="reviewed"&&x.sourceUrl===formula.sourceUrl&&nonempty(x.quote)&&current(x.checkedAt,now))facts[k]=x;
 const reason=validateAlternateRecord({id,formula,hash,row:alternate,now});
 if(reason)return {facts,alternateUsed:false,reason,observations:evidence?.observations??{}};
 // Never replace any existing fact (even a stale one), or mask disagreement.
 for(const [k,x] of Object.entries(alternate.facts))if(Object.hasOwn(original,k)&&original[k]?.value!==x.value)return {facts,alternateUsed:false,reason:"existing_fact_conflict",observations:evidence?.observations??{}};
 let alternateUsed=false;
 for(const [k,x] of Object.entries(alternate.facts))if(!Object.hasOwn(original,k)){facts[k]=x;alternateUsed=true;}
 return {facts,alternateUsed,reason:null,observations:evidence?.observations??{}};
}
// Pin the facts actually used, so later source changes require re-review.
function basicCareFactProvenance(facts){
 return ["facialUse","useDirections","role"].map(key=>{const x=facts[key];return x?{key,sourceUrl:x.sourceUrl,sourceType:x.sourceType,checkedAt:x.checkedAt,value:x.value,quote:x.quote}:null;});
}
module.exports={validateAlternateRecord,resolveBasicCareFacts,basicCareFactProvenance};
