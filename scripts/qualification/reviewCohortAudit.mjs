// Research-only: accepted aggregates never become official facts or approval inputs.
// Provider permissions and distinct-account/lot linkage are independently reviewed
// upstream; this validator checks the envelope, not the truth of those attestations.
import { fingerprint } from './evaluate.mjs';
const day=86400000;
const types=new Set(['dry','normal','combination','oily']);
const categories=new Set(['cleanser','toner','serum','moisturizer']);
const metrics=new Set(['moisturizing_feel','light_finish','absorption','spread','post_rinse_comfort','irritation_reported']);
const str=x=>typeof x==='string'&&x.trim().length>0;
const secure=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
const recent=(v,now,days)=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&Date.parse(v)<=now&&now-Date.parse(v)<=days*day;
const keysOnly=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
const weights=Object.freeze({first_party_verified:1,verified_purchase:1,unverified_purchase:0.7,incentivized:0.6});
// Legacy rows only attest non-incentivized status, not purchase authentication.
const cohortType=r=>r?.reviewType??(r?.incentivizedExcluded===true?'legacy_nonincentivized':null);
const rowKeys=['lookupId','formulaHash','name','category','volume','market','sourceId','skinType','metric','positive','negative','neutral','distinctRespondents','windowStart','windowEnd','checkedAt','formulaProofUrl','formulaVersionVerified','sampleMethodUrl','deduplicated','incentivizedExcluded','selfReportedSkinType','positiveAndNegativeIncluded','aggregateOnly','reviewType','reviewTypeVerified','advertisingExcluded','firstPartyConsentVerified'];
const sourceKeys=['id','permissionProofUrl','methodologyUrl','permissionReviewed','commercialAnalysisAllowed','permissionExpiresAt','checkedAt','approvedForAggregateResearch','noncommercialResearchAllowed'];
const int=x=>Number.isSafeInteger(x)&&x>=0;
// Wilson interval is only descriptive sampling uncertainty; selection bias remains.
function interval(k,n){
 const p=k/n,z=1.96,d=1+z*z/n,c=(p+z*z/(2*n))/d,m=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
 return [Math.max(0,c-m),Math.min(1,c+m)].map(x=>Math.round(x*1000)/1000);
}
export function auditReviewCohorts({formulas={},results=[],manifest={},now=Date.now()}={}){
 const purpose=manifest.purpose??'commercial_research';
 if(!['commercial_research','noncommercial_internal_research'].includes(purpose))throw new Error('Unsupported review research purpose');
 const sources=Array.isArray(manifest.sources)?manifest.sources:[], rows=Array.isArray(manifest.rows)?manifest.rows:[];
 const sourceIndex=new Map(), duplicateSources=new Set();
 for(const s of sources){if(!str(s?.id))continue;if(sourceIndex.has(s.id))duplicateSources.add(s.id);sourceIndex.set(s.id,s);}
 const resultIndex=new Map(results.map(r=>[r.lookupId,r]));
 const key=r=>JSON.stringify([r?.lookupId,r?.formulaHash,r?.sourceId,r?.skinType,r?.metric,cohortType(r)]);
 const counts=new Map();for(const r of rows)counts.set(key(r),(counts.get(key(r))??0)+1);
 const accepted=[],rejected=[];
 for(const r of rows){
  const reject=reason=>rejected.push({lookupId:typeof r?.lookupId==='string'?r.lookupId:null,reason});
  if(!keysOnly(r,rowKeys)){reject('invalid_or_nonaggregate_fields');continue;}
  const f=Object.hasOwn(formulas,r.lookupId)?formulas[r.lookupId]:null, result=resultIndex.get(r.lookupId);
  if(!f||!result||!categories.has(f.category)||!recent(f.checkedAt,now,90)||r.formulaHash!==fingerprint(f)||result.formulaHash!==r.formulaHash||r.name!==f.name||r.volume!==f.volume||r.category!==f.category||r.market!=='KR'||r.formulaVersionVerified!==true||!secure(r.formulaProofUrl)){reject('identity_or_formula_version_unverified');continue;}
  const s=sourceIndex.get(r.sourceId);
  if(!keysOnly(s,sourceKeys)||duplicateSources.has(r.sourceId)||s.permissionReviewed!==true||(purpose==='commercial_research'?s.commercialAnalysisAllowed!==true:s.commercialAnalysisAllowed!==true&&s.noncommercialResearchAllowed!==true)||s.approvedForAggregateResearch!==true||!secure(s.permissionProofUrl)||!secure(s.methodologyUrl)||!recent(s.checkedAt,now,90)||!Number.isFinite(Date.parse(s.permissionExpiresAt))||Date.parse(s.permissionExpiresAt)<=now){reject('source_permission_unverified');continue;}
  if(!types.has(r.skinType)||!metrics.has(r.metric)||(r.metric==='post_rinse_comfort'&&f.category!=='cleanser')||!secure(r.sampleMethodUrl)||r.deduplicated!==true||r.selfReportedSkinType!==true||r.positiveAndNegativeIncluded!==true||r.aggregateOnly!==true){reject('cohort_method_unverified');continue;}
  const type=cohortType(r),legacy=type==='legacy_nonincentivized'&&r.reviewType==null;
  if(!legacy&&(!Object.hasOwn(weights,type)||r.reviewTypeVerified!==true||r.advertisingExcluded!==true||
    (type==='incentivized'?r.incentivizedExcluded!==false:r.incentivizedExcluded!==true)||
    (type==='first_party_verified'&&r.firstPartyConsentVerified!==true))){
    reject('review_type_or_advertising_unverified');continue;
  }
  if(!recent(r.checkedAt,now,90)||!recent(r.windowEnd,now,180)||!recent(r.windowStart,now,180)||Date.parse(r.windowStart)>Date.parse(r.windowEnd)||Date.parse(r.windowEnd)>Date.parse(r.checkedAt)){reject('stale_or_invalid_window');continue;}
  const n=r.distinctRespondents;
  if(!int(n)||n<20||![r.positive,r.negative,r.neutral].every(int)||r.positive+r.negative+r.neutral!==n){reject('insufficient_or_inconsistent_distinct_sample');continue;}
  if(counts.get(key(r))!==1){reject('duplicate_cohort');continue;}
  accepted.push({lookupId:r.lookupId,formulaHash:r.formulaHash,sourceId:r.sourceId,skinType:r.skinType,metric:r.metric,reviewType:type,researchWeight:legacy?null:weights[type],weightCalibrated:false,irritationSignal:r.metric==='irritation_reported'&&r.positive>0,irritationReports:r.metric==='irritation_reported'?r.positive:null,n,positive:r.positive,negative:r.negative,neutral:r.neutral,positiveFraction:r.positive/n,positiveInterval:interval(r.positive,n),checkedAt:r.checkedAt,eligibilityStatus:result.status,use:'research_only',reuseScope:s.commercialAnalysisAllowed===true?'commercial_research':'noncommercial_internal_research_only',safetyProven:false});
 }
 const reviewable=new Set(['texture','texture_fit_unconfirmed','hydration_and_finish_fit','post_rinse_comfort_unconfirmed','collect_skinTarget','review_skinTarget','collect_texture']);
 const queue=results.filter(r=>r.status==='hold'&&r.formulaHash&&categories.has(formulas[r.lookupId]?.category)).map(r=>({lookupId:r.lookupId,category:formulas[r.lookupId].category,gaps:(r.gaps??[]).filter(g=>reviewable.has(g))})).filter(r=>r.gaps.length);
 return {policy:'review_cohort_research_v2',purpose,accepted,rejected,queue,approvalEffect:'none',rankingEffect:'none',limitations:'Self-reported selected samples, not clinical evidence; no cross-source or review-type pooling; weights are uncalibrated research metadata only, no downweighting of irritation signals, no safety/functional proof or official skin target.'};
}
