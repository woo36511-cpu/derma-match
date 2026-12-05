import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildEvidenceQueue,summarizeCadence} from './evidenceWorkQueue.mjs';
const listing=(id,brand='A')=>({id,brand,name:id,volume:'50ml',category:'serum',officialUrl:'https://example.com/'+id});
const hold=(p,gaps,extra={})=>({lookupId:p.id,status:'hold',formulaHash:'hash-'+p.id,gaps,facts:{sourceUrl:p.officialUrl},...extra});
test('brand batches prioritize fewer fields and collapse gap aliases',()=>{
 const a=listing('a'),b=listing('b'),c=listing('c','B');
 const r=buildEvidenceQueue([hold(a,['texture','texture_fit_unconfirmed','facialUse']),hold(b,['useDirections']),hold(c,['hydration_and_finish_fit'])],[a,b,c]);
 assert.equal(r.counts.researchCandidates,3);assert.equal(r.counts.batches,2);
 const g=r.batches.find(b=>b.brand==='A');assert.deepEqual(g.items.map(i=>i.lookupId),['b','a']);assert.deepEqual(g.items[1].fields,['facialUse','texture']);
 assert.equal(r.approvalEffect,'none');
});
test('identity and manual holds remain separate',()=>{
 const a=listing('a'),b=listing('b'),c=listing('c'),d=listing('d');
 const r=buildEvidenceQueue([hold(a,['existing_recheck_hold_requires_explicit_resolution']),hold(b,['formula_identity_mismatch']),hold(c,['unknown_gap']),hold(d,[],{status:'ready_for_integration'})],[a,b,c,d]);
 assert.deepEqual(r.counts,{researchCandidates:0,manual:2,identity:1,deferred:0,batches:0});
});
test('reservations are tied to formula and missing fields',()=>{
 const a=listing('a'),row=hold(a,['texture']);const key=buildEvidenceQueue([row],[a]).batches[0].items[0].workKey;
 assert.equal(buildEvidenceQueue([row],[a],{reserved:[key]}).counts.deferred,1);
 assert.equal(buildEvidenceQueue([{...row,formulaHash:'new'}],[a],{reserved:[key]}).counts.researchCandidates,1);
 assert.equal(buildEvidenceQueue([hold(a,['useDirections'])],[a],{reserved:[key]}).counts.researchCandidates,1);
});
test('duplicate identifiers fail closed and batch limits apply',()=>{
 const a=listing('a'),b=listing('b');assert.throws(()=>buildEvidenceQueue([hold(a,['texture']),hold(a,['texture'])],[a]));assert.throws(()=>buildEvidenceQueue([],[a,a]));
 assert.equal(buildEvidenceQueue([hold(a,['texture']),hold(b,['texture'])],[a,b],{batchSize:1}).counts.batches,2);
});
test('schedule intervals exclude manual and push runs',()=>{
 const run=(h,conclusion,event='schedule')=>({event,createdAt:'2026-12-05T'+h+':00:00Z',status:'completed',conclusion});
 const r=summarizeCadence([run('09','success'),run('00','failure'),run('04','success','push'),run('01','cancelled')]);
 assert.equal(r.observedScheduledRuns,3);assert.equal(r.largestObservedIntervalHours,8);assert.equal(r.intervalsOverTwiceExpected,1);assert.equal(r.failures,1);assert.equal(r.otherNonSuccess,1);assert.equal(summarizeCadence([]).largestObservedIntervalHours,null);
});
