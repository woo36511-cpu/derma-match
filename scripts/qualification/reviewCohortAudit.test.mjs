import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './evaluate.mjs';
import { auditReviewCohorts } from './reviewCohortAudit.mjs';
const now=Date.parse('2026-12-14T12:00:00Z'),id='lookup:fixture:1';
const formula={name:'Synthetic fixture only',category:'moisturizer',volume:'50ml',sourceUrl:'https://example.com/product',ingredients:['정제수','글리세린'],checkedAt:'2026-12-12T00:00:00Z'};
const hash=fingerprint(formula),source={id:'fixture',permissionProofUrl:'https://example.com/permission',methodologyUrl:'https://example.com/method',permissionReviewed:true,commercialAnalysisAllowed:true,approvedForAggregateResearch:true,permissionExpiresAt:'2027-01-01T00:00:00Z',checkedAt:'2026-12-12T00:00:00Z'};
const row={lookupId:id,formulaHash:hash,name:formula.name,category:formula.category,volume:formula.volume,market:'KR',sourceId:source.id,skinType:'dry',metric:'moisturizing_feel',positive:15,negative:3,neutral:2,distinctRespondents:20,windowStart:'2026-11-01T00:00:00Z',windowEnd:'2026-12-01T00:00:00Z',checkedAt:'2026-12-12T00:00:00Z',formulaProofUrl:'https://example.com/lot',formulaVersionVerified:true,sampleMethodUrl:'https://example.com/sample',deduplicated:true,incentivizedExcluded:true,selfReportedSkinType:true,positiveAndNegativeIncluded:true,aggregateOnly:true};
const results=[{lookupId:id,formulaHash:hash,status:'hold',gaps:['hydration_and_finish_fit','ingredient_caution_review']}];
const audit=(rows=[row],sources=[source],r=results,f=formula)=>auditReviewCohorts({formulas:{[id]:f},results:r,manifest:{rows,sources},now});
test('review cohort: valid synthetic aggregate is research only and never lifts a hold',()=>{const before=JSON.stringify(results),a=audit();assert.equal(a.accepted.length,1);assert.equal(a.accepted[0].positiveFraction,.75);assert.equal(a.accepted[0].eligibilityStatus,'hold');assert.equal(a.accepted[0].safetyProven,false);assert.equal(a.approvalEffect,'none');assert.equal(a.rankingEffect,'none');assert.equal(JSON.stringify(results),before);assert.deepEqual(a.queue[0].gaps,['hydration_and_finish_fit']);});
test('review cohort: rights, expiry, and source duplication fail closed',()=>{for(const s of [{...source,permissionReviewed:false},{...source,permissionExpiresAt:'2026-12-01T00:00:00Z'},{...source,commercialAnalysisAllowed:false}])assert.equal(audit([row],[s]).accepted.length,0);assert.equal(audit([row],[source,source]).accepted.length,0);assert.equal(audit([row],[]).accepted.length,0);});
test('review cohort: stale version, wrong volume, inferred skin type, advertisements and small samples fail closed',()=>{for(const p of [{formulaHash:'wrong'},{volume:'100ml'},{formulaVersionVerified:false},{selfReportedSkinType:false},{incentivizedExcluded:false},{distinctRespondents:19},{positive:21},{metric:'clinical_safety'},{metric:'post_rinse_comfort'},{windowEnd:'2025-01-01'},{deduplicated:false},{positiveAndNegativeIncluded:false},{rawReview:'not allowed'}])assert.equal(audit([{...row,...p}]).accepted.length,0);assert.equal(audit([row],[source],results,{...formula,ingredients:['정제수']}).accepted.length,0);});
test('review cohort: duplicate samples rejected; skin types and sources not pooled',()=>{assert.equal(audit([row,row]).accepted.length,0);const a=audit([row,{...row,skinType:'oily',positive:3,negative:15}]);assert.equal(a.accepted.length,2);assert.equal(a.accepted[1].positiveFraction,.15);assert.equal(audit([{...row,distinctRespondents:10,positive:5,negative:3,neutral:2},{...row,sourceId:'second',distinctRespondents:10,positive:5,negative:3,neutral:2}],[source,{...source,id:'second'}]).accepted.length,0);});
test('review cohort: no evidence or exclusion cannot create approval or rank',()=>{const a=audit([],[]);assert.equal(a.accepted.length,0);assert.equal(a.approvalEffect,'none');assert.equal(audit([row],[source],[{...results[0],status:'excluded'}]).accepted[0].eligibilityStatus,'excluded');});

test('noncommercial-only permission is isolated and never authorizes public ranking',()=>{const s={...source,commercialAnalysisAllowed:false,noncommercialResearchAllowed:true};const manifest={sources:[s],rows:[row]};const run=purpose=>auditReviewCohorts({formulas:{[id]:formula},results,manifest:{...manifest,purpose},now});assert.equal(run('commercial_research').accepted.length,0);assert.equal(run(undefined).accepted.length,0);const a=run('noncommercial_internal_research');assert.equal(a.accepted.length,1);assert.equal(a.accepted[0].reuseScope,'noncommercial_internal_research_only');assert.equal(a.approvalEffect,'none');assert.equal(a.rankingEffect,'none');assert.throws(()=>run('public_free_service'));});

const classified=(reviewType,patch={})=>({...row,reviewType,reviewTypeVerified:true,advertisingExcluded:true,incentivizedExcluded:reviewType!=='incentivized',...(reviewType==='first_party_verified'?{firstPartyConsentVerified:true}:{}),...patch});
test('incentivized and purchase cohorts are accepted separately with experimental weights only',()=>{
 const a=audit([classified('verified_purchase'),classified('incentivized'),classified('unverified_purchase'),classified('first_party_verified')]);
 assert.equal(a.accepted.length,4);assert.deepEqual(a.accepted.map(x=>x.researchWeight),[1,.6,.7,1]);
 assert.ok(a.accepted.every(x=>x.weightCalibrated===false&&x.n===20&&x.eligibilityStatus==='hold'));
 assert.equal(a.rankingEffect,'none');assert.equal(a.approvalEffect,'none');
});
test('no pooling of small cohorts or duplicate same-type rows; unknown classification and adverts rejected',()=>{
 const small={distinctRespondents:10,positive:7,negative:2,neutral:1};
 assert.equal(audit([classified('verified_purchase',small),classified('incentivized',small)]).accepted.length,0);
 assert.equal(audit([classified('incentivized'),classified('incentivized')]).accepted.length,0);
 for(const x of [classified('unknown'),classified('incentivized',{advertisingExcluded:false}),classified('incentivized',{incentivizedExcluded:true}),classified('verified_purchase',{reviewTypeVerified:false}),classified('first_party_verified',{firstPartyConsentVerified:false})])assert.equal(audit([x]).accepted.length,0);
 assert.equal(audit().accepted[0].researchWeight,null);
});
test('irritation reports from incentivized cohorts are not discounted and zero is not safety proof',()=>{
 const a=audit([classified('incentivized',{metric:'irritation_reported',positive:3,negative:15,neutral:2})]).accepted[0];
 assert.equal(a.irritationReports,3);assert.equal(a.irritationSignal,true);assert.equal(a.safetyProven,false);
 const b=audit([classified('incentivized',{metric:'irritation_reported',positive:0,negative:20,neutral:0})]).accepted[0];
 assert.equal(b.irritationSignal,false);assert.equal(b.safetyProven,false);
});
