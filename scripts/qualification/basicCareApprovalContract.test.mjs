import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {qualificationListings} from './qualificationListings.mjs';
import {fingerprint} from './evaluate.mjs';
import {basicCareContextAllowed,proposeBasicCareApproval} from './basicCareApprovalContract.mjs';
const read=async name=>JSON.parse(await readFile(new URL('../../src/data/'+name+'.json',import.meta.url),'utf8'));
const [base,expansion,formulas,approvals,evidence]=await Promise.all(['routineLookupProducts','routineLookupExpansion','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence'].map(read));
const listings=qualificationListings(base,expansion);
const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
const data=JSON.parse(await readFile(new URL('./supplemental-observations/20261205-etude-basic-care-approval-review.json',import.meta.url),'utf8'));
const input=id=>{const listing=listings.products.find(x=>x.id===id);return {lookupId:id,listing,formula:formulas[id],evidence:evidence[id],existing:approvals.find(x=>x.lookupId===id),review:data.records[id],scopeIssue:scopeCheck(listing),excluded:listings.discontinued.some(x=>x.id===id)};};
test('real reviewed products: produce explicit policy review proposals, no catalog write',()=>{
 const snapshot=JSON.stringify({formulas,approvals,evidence});
 const rows=Object.keys(data.records).map(id=>proposeBasicCareApproval(input(id)));
 for(const x of rows){assert.equal(x.status,'ready_for_basic_approval_review');assert.equal(x.strictStatus,'hold');assert.equal(x.productionEffect,'none');assert.equal(x.proposal.hydrationLevel,null);assert.equal(x.proposal.irritationProbability,null);assert.equal(x.proposal.sensitivitySafe,false);}
 assert.equal(JSON.stringify({formulas,approvals,evidence}),snapshot);
 console.log('BASIC_APPROVAL_CONTRACT '+JSON.stringify(rows.map(x=>({id:x.lookupId,name:x.proposal.name,status:x.status,formulaHash:x.formulaHash,productionEffect:x.productionEffect}))));
});
test('changed formula, missing scope, existing holds, caution signals or missing evidence do not promote',()=>{
 const x=input('lookup:etude:42424');
 for(const y of [{...x,review:{...x.review,formulaHash:'wrong'}},{...x,scopeIssue:'excluded'},{...x,excluded:true},{...x,existing:{catalogAudit:{status:'recheck_hold'}}},{...x,evidence:null},{...x,review:{...x.review,dryFitQuote:''}},{...x,listing:{...x.listing,isAvailable:false}}])assert.equal(proposeBasicCareApproval(y).status,'hold');
 const f={...x.formula,ingredients:[...x.formula.ingredients,'향료']},hash=fingerprint(f);
 assert.equal(proposeBasicCareApproval({...x,formula:f,evidence:{...x.evidence,formulaHash:hash},review:{...x.review,formulaHash:hash}}).status,'hold');
});
test('unknown or adverse user context never eligible even for basic moisturizing',()=>{
 const c={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 assert.equal(basicCareContextAllowed(c),true);
 for(const key of ['sensitive','activeSkinProblem','irritated','barrierCompromised','priorProductReaction'])assert.equal(basicCareContextAllowed({...c,[key]:true}),false);
 for(const v of [undefined,{}, {...c,dry:false},{...c,adult:false},{...c,knownAllergies:['x']}])assert.equal(basicCareContextAllowed(v),false);
});
