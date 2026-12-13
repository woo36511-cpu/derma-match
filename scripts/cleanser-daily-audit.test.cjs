const test=require('node:test'),assert=require('node:assert/strict');
const {summarizeCleanserAudit,readCleanserAudit}=require('./cleanser-daily-audit.cjs');
const row=(n,unknown=false)=>({searchIds:n,publishedFormulaOrReviewedFlags:0,engineEvidenceEligible:0,nameCandidates:unknown?0:1,officialReviewed:unknown?0:n-1,legacyCategory:0,conflicts:0,unconfirmed:unknown?n:0});
const s={schemaVersion:2,reportedAt:'2026-12-13T00:00:00Z',searchIds:3,rows:{gel:row(2),unknown:row(1,true)},unknownQueue:[{id:'a'}],excludedBalmCount:1,excludedBalmEntries:[{id:'b'}],excluded:0};
const u={verifiedDirectionProfiles:1,profiles:[{lookupId:'a'}],holds:[]};
test('daily summary separates search, candidate and exact formula usage counts',()=>{const r=summarizeCleanserAudit(s,u);assert.equal(r.searchIds,3);assert.equal(r.classifiedOrCandidate,2);assert.equal(r.unknown,1);assert.equal(r.excludedBalms,1);assert.equal(r.verifiedDirectionProfiles,1);assert.equal(r.bySubtype.gel.searchIds,2);assert.deepEqual(r.classificationBasisTotals,{nameCandidates:1,officialReviewed:1,legacyCategory:0,conflicts:0,unconfirmed:1});});
test('rejects count drift and any balm leakage',()=>{assert.throws(()=>summarizeCleanserAudit({...s,searchIds:4},u));assert.throws(()=>summarizeCleanserAudit({...s,excluded:1},u));assert.throws(()=>summarizeCleanserAudit(s,{...u,verifiedDirectionProfiles:2}));});
test('failed optional diagnostic stays unavailable, not zero and not a publication gate',()=>{const r=readCleanserAudit('.',()=>{throw Error('missing audit')});assert.equal(r.status,'unavailable');assert.equal(r.searchIds,null);assert.equal(r.unknown,null);});

test('classification basis cannot double count or mark an unknown subtype as official',()=>{assert.throws(()=>summarizeCleanserAudit({...s,rows:{...s.rows,gel:{...s.rows.gel,officialReviewed:2}}},u));assert.throws(()=>summarizeCleanserAudit({...s,rows:{...s.rows,unknown:{...s.rows.unknown,unconfirmed:0,officialReviewed:1}}},u));});
