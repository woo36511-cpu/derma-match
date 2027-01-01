const test=require('node:test'),assert=require('node:assert/strict');
const {summarizeCleanserAudit,readCleanserAudit}=require('./cleanser-daily-audit.cjs');
const row=(n,unknown=false)=>({searchIds:n,publishedFormulaOrReviewedFlags:0,engineEvidenceEligible:0,nameCandidates:unknown?0:1,officialReviewed:unknown?0:n-1,legacyCategory:0,conflicts:0,unconfirmed:unknown?n:0});
const s={schemaVersion:2,reportedAt:'2026-12-13T00:00:00Z',searchIds:3,rows:{gel:row(2),unknown:row(1,true)},unknownQueue:[{id:'a',classificationBasis:'unconfirmed'}],excludedBalmCount:1,excludedBalmEntries:[{id:'b'}],excluded:0};
const u={verifiedDirectionProfiles:1,profiles:[{lookupId:'a'}],holds:[]};
test('daily summary separates search, candidate and exact formula usage counts',()=>{const r=summarizeCleanserAudit(s,u);assert.equal(r.searchIds,3);assert.equal(r.classifiedOrCandidate,2);assert.equal(r.unknown,1);assert.equal(r.excludedBalms,1);assert.equal(r.verifiedDirectionProfiles,1);assert.equal(r.bySubtype.gel.searchIds,2);assert.deepEqual(r.classificationBasisTotals,{nameCandidates:1,officialReviewed:1,legacyCategory:0,conflicts:0,unconfirmed:1});});
test('rejects count drift and any balm leakage',()=>{assert.throws(()=>summarizeCleanserAudit({...s,searchIds:4},u));assert.throws(()=>summarizeCleanserAudit({...s,excluded:1},u));assert.throws(()=>summarizeCleanserAudit(s,{...u,verifiedDirectionProfiles:2}));});
test('failed optional diagnostic stays unavailable, not zero and not a publication gate',()=>{const r=readCleanserAudit('.',()=>{throw Error('missing audit')});assert.equal(r.status,'unavailable');assert.equal(r.searchIds,null);assert.equal(r.unknown,null);});

test('classification basis cannot double count or mark an unknown subtype as official',()=>{assert.throws(()=>summarizeCleanserAudit({...s,rows:{...s.rows,gel:{...s.rows.gel,officialReviewed:2}}},u));assert.throws(()=>summarizeCleanserAudit({...s,rows:{...s.rows,unknown:{...s.rows.unknown,unconfirmed:0,officialReviewed:1}}},u));});

const application={dryFace:true,wetFace:null,rinse:true,foam:null,emulsify:null,cottonPad:null,maskMode:null};
const performance={cleansingPower:null,moistureRetention:null,irritationRisk:null,sebumRemoval:null,sunscreenRemoval:null,waterproofRemoval:null,makeupRemoval:null,residue:null,friction:null,pH:null};
const profile={lookupId:'a',formulaHash:'a'.repeat(64),application,performance};
const comparison={...profile,productId:4};
const usage={...u,profiles:[profile]};
test('daily bridge counts runtime products, distinct formulas and ranked overlap without double counting across scenarios',()=>{
 const r=summarizeCleanserAudit({...s,runtimeReviewedComparisons:[comparison,{...comparison,productId:5}],scenarioGroups:{1:{gel:[4,9]},2:{gel:[4,9]}}},usage).runtimeComparisons;
 assert.equal(r.runtimeProducts,2);assert.equal(r.distinctFormulaLookupIds,1);
 assert.equal(r.rankedScenarioProducts,2);assert.equal(r.rankedWithReviewedDirections,1);
 assert.equal(r.affirmativeDirections.rinse,2);assert.equal(r.unknownPerformance.cleansingPower,2);
});
test('runtime audit rejects duplicate IDs, wrong formula hash, unsupported performance and mismatched direction',()=>{
 for(const rows of [[comparison,{...comparison,productId:'4'}],[{...comparison,formulaHash:'b'.repeat(64)}],[{...comparison,performance:{...performance,cleansingPower:5}}],[{...comparison,application:{...application,wetFace:true}}]])
  assert.throws(()=>summarizeCleanserAudit({...s,runtimeReviewedComparisons:rows},usage));
});
test('older runtime metric is unknown while an explicitly empty measured set is zero',()=>{
 assert.equal(summarizeCleanserAudit(s,u).runtimeComparisons,null);
 assert.equal(summarizeCleanserAudit({...s,runtimeReviewedComparisons:[]},u).runtimeComparisons.runtimeProducts,0);
});

test('direction coverage partitions ledger IDs by actual runtime gate, missing profile, and exact connection without promoting any candidate',()=>{
 const keys=['lookup:test:a','lookup:test:b','lookup:test:c','lookup:test:d','lookup:test:e','lookup:test:f'];
 const profiles=keys.map(lookupId=>({...profile,lookupId}));
 const row=(productId,lookupId,eligible,cleanserInScope=true)=>({productId,lookupIds:[lookupId],eligible,cleanserInScope,issues:eligible?[]:['hold']});
 const snapshot={...s,runtimeReviewedComparisons:[{...profiles[0],productId:4}],runtimeDirectionCandidates:[row(4,keys[0],true),row(5,keys[3],false,false),row(6,keys[4],false),row(7,keys[5],true)],directionApprovalProfiles:[{lookupId:keys[2],status:'reviewed'}]};
 const ledger={...u,profiles,verifiedDirectionProfiles:profiles.length};
 const result=summarizeCleanserAudit(snapshot,ledger).directionCoverage;
 assert.deepEqual(result.totals,{connected:1,no_runtime_or_approval_profile:1,approval_profile_not_materialized:1,runtime_scope_blocked:1,runtime_evidence_gate_blocked:1,runtime_reference_or_direction_mismatch:1});
 assert.equal(result.rows[4].gateIssues[0],'hold');
 assert.throws(()=>summarizeCleanserAudit({...snapshot,runtimeDirectionCandidates:snapshot.runtimeDirectionCandidates.slice(1)},ledger),/missing eligible/);
 assert.equal(summarizeCleanserAudit(s,u).directionCoverage,null);
});


test('per-subtype runtime coverage preserves exact formula identity and unknown formats, without summing formula IDs across groups',()=>{
 const snapshot={...s,runtimeComparisonSubtypeVersion:1,runtimeReviewedComparisons:[{...comparison,subCategory:'gel'},{...comparison,productId:5,subCategory:'unknown'}]};
 const r=summarizeCleanserAudit(snapshot,usage).runtimeComparisons;
 assert.equal(r.runtimeProducts,2);assert.equal(r.distinctFormulaLookupIds,1);
 assert.deepEqual(r.byRuntimeSubtype,{gel:{runtimeProducts:1,distinctFormulaLookupIds:1,productsWithAffirmativeDirections:1},unknown:{runtimeProducts:1,distinctFormulaLookupIds:1,productsWithAffirmativeDirections:1}});
 assert.equal(summarizeCleanserAudit({...s,runtimeReviewedComparisons:[comparison]},usage).runtimeComparisons.byRuntimeSubtype,null);
 assert.deepEqual(summarizeCleanserAudit({...snapshot,runtimeReviewedComparisons:[]},usage).runtimeComparisons.byRuntimeSubtype.gel,{runtimeProducts:0,distinctFormulaLookupIds:0,productsWithAffirmativeDirections:0});
 for(const rows of [[comparison],[{...comparison,subCategory:'excluded_balm'}],[{...comparison,subCategory:'bogus'}],[{...comparison,subCategory:'gel'},{...comparison,productId:5}]]) assert.throws(()=>summarizeCleanserAudit({...snapshot,runtimeReviewedComparisons:rows},usage));
});

test('daily bridge validates unknown queue partition and excluded balm IDs independently',()=>{
 const two={...s,searchIds:4,rows:{...s.rows,unknown:{...row(2,true),unconfirmed:1,conflicts:1}},unknownQueue:[{id:'a',classificationBasis:'unconfirmed'},{id:8,classificationBasis:'conflict'}]};
 assert.equal(summarizeCleanserAudit(two,u).classificationBasisTotals.conflicts,1);
 assert.throws(()=>summarizeCleanserAudit({...two,unknownQueue:two.unknownQueue.map(p=>({...p,classificationBasis:'unconfirmed'}))},u),/classification count mismatch/);
 assert.throws(()=>summarizeCleanserAudit({...s,unknownQueue:[{id:'a',classificationBasis:'official_format_reviewed'}]},u),/invalid unknown queue/);
 assert.throws(()=>summarizeCleanserAudit({...s,unknownQueue:[{id:null,classificationBasis:'unconfirmed'}]},u),/invalid or duplicate unknown/);
 assert.throws(()=>summarizeCleanserAudit({...two,unknownQueue:[{id:'8',classificationBasis:'unconfirmed'},two.unknownQueue[1]]},u),/duplicate unknown/);
 assert.throws(()=>summarizeCleanserAudit({...two,excludedBalmEntries:[{id:'8'}]},u),/overlapping excluded balm/);
 assert.throws(()=>summarizeCleanserAudit({...s,excludedBalmCount:2,excludedBalmEntries:[{id:'b'},{id:'b'}]},u),/duplicate or overlapping/);
 const unavailable=readCleanserAudit('.',(_node,args)=>JSON.stringify(args[0].includes('subtypes')?{...two,excludedBalmEntries:[{id:'8'}]}:u));
 assert.equal(unavailable.status,'unavailable');assert.equal(unavailable.searchIds,null);
});


test('reviewed stage coverage is formula-bound, partitioned by subtype and never inferred from form',()=>{
 const stage={firstCleanse:true,secondCleanse:null,standalone:null};
 const unknown={firstCleanse:null,secondCleanse:null,standalone:null};
 const p={...profile,stage},q={...profile,lookupId:'b',stage:unknown};
 const ledger={...u,profiles:[p,q],verifiedDirectionProfiles:2};
 const rows=[{...p,productId:4,subCategory:'gel'},{...q,productId:5,subCategory:'gel'}];
 const snapshot={...s,runtimeComparisonSubtypeVersion:1,runtimeComparisonStageVersion:1,runtimeReviewedComparisons:rows};
 const r=summarizeCleanserAudit(snapshot,ledger).runtimeComparisons;
 assert.deepEqual(r.byStage,{firstCleanse:1,secondCleanse:0,standalone:0,unknown:1});
 assert.deepEqual(r.byRuntimeSubtype.gel.byStage,r.byStage);
 assert.equal(summarizeCleanserAudit({...s,runtimeReviewedComparisons:[comparison]},usage).runtimeComparisons.byStage,null);
 assert.deepEqual(summarizeCleanserAudit({...snapshot,runtimeReviewedComparisons:[]},ledger).runtimeComparisons.byStage,{firstCleanse:0,secondCleanse:0,standalone:0,unknown:0});
 for(const bad of [undefined,{...stage,secondCleanse:true},{...stage,firstCleanse:false},unknown,{...stage,other:null}])assert.throws(()=>summarizeCleanserAudit({...snapshot,runtimeReviewedComparisons:[{...rows[0],stage:bad},rows[1]]},ledger),/stage evidence mismatch/);
 assert.throws(()=>summarizeCleanserAudit({...snapshot,runtimeComparisonStageVersion:2},ledger),/stage version/);
});

test('separate basic care scenarios count selected products and deduplicate exact direction identities across paths',()=>{
 const stage={firstCleanse:null,secondCleanse:null,standalone:true};
 const p={...profile,lookupId:'lookup:test:one',stage},q={...profile,lookupId:'lookup:test:two',stage};
 const ledger={...u,profiles:[p,q],verifiedDirectionProfiles:2};
 const first={productId:'lookup:test:one',lookupId:p.lookupId,formulaHash:p.formulaHash,subCategory:'gel',comparison:p,levels:[1,2,3]};
 const other={productId:'lookup:test:two',lookupId:q.lookupId,formulaHash:q.formulaHash,subCategory:'unknown',comparison:null,levels:[5]};
 const snapshot={...s,runtimeComparisonStageVersion:1,runtimeReviewedComparisons:[{...p,productId:4}],reviewedBasicCareCandidates:[first,other]};
 const r=summarizeCleanserAudit(snapshot,ledger).reviewedBasicCareComparisons;
 assert.equal(r.selectedProducts,2);assert.equal(r.distinctSelectedFormulaIdentities,2);assert.equal(r.withReviewedDirections,1);
 assert.equal(r.combinedDistinctReviewedFormulaIdentities,1);assert.equal(r.reviewed.byStage.standalone,1);
 assert.deepEqual(r.bySubtype.unknown,{selectedProducts:1,withReviewedDirections:0});
 assert.equal(summarizeCleanserAudit(s,u).reviewedBasicCareComparisons,null);
 assert.equal(summarizeCleanserAudit({...s,reviewedBasicCareCandidates:[]},u).reviewedBasicCareComparisons.selectedProducts,0);
 for(const bad of [[first,first],[{...first,formulaHash:'b'.repeat(64)}],[{...first,comparison:{...p,performance:{...performance,irritationRisk:2}}}],[{...first,subCategory:'excluded_balm'}],[{...first,productId:'b'}],[{...first,levels:[1,1]}]])assert.throws(()=>summarizeCleanserAudit({...snapshot,reviewedBasicCareCandidates:bad},ledger));
});

test('conditional usage counts are separate, versioned, exact-formula matched and may overlap',()=>{
 const stage={firstCleanse:null,secondCleanse:null,standalone:null};
 const conditionalStage={standaloneSunscreenOnly:true,secondCleanseAfterMakeup:true};
 const p={...profile,stage,conditionalStage};
 const ledger={...u,profiles:[p]};
 const rows=[{...p,productId:4,subCategory:'gel'}];
 const snapshot={...s,runtimeComparisonSubtypeVersion:1,runtimeComparisonStageVersion:1,runtimeComparisonConditionalStageVersion:1,runtimeReviewedComparisons:rows};
 const r=summarizeCleanserAudit(snapshot,ledger).runtimeComparisons;
 assert.deepEqual(r.byConditionalStage,{standaloneSunscreenOnly:1,secondCleanseAfterMakeup:1});
 assert.deepEqual(r.byRuntimeSubtype.gel.byConditionalStage,r.byConditionalStage);
 assert.equal(r.byStage.standalone,0);
 assert.equal(summarizeCleanserAudit({...s,runtimeReviewedComparisons:[comparison]},usage).runtimeComparisons.byConditionalStage,null);
 assert.throws(()=>summarizeCleanserAudit({...snapshot,runtimeReviewedComparisons:[{...rows[0],conditionalStage:{...conditionalStage,standaloneSunscreenOnly:null}}]},ledger),/conditional stage evidence mismatch/);
 assert.throws(()=>summarizeCleanserAudit({...snapshot,runtimeReviewedComparisons:[{...rows[0],conditionalStage:undefined}]},ledger),/conditional stage evidence mismatch/);
});

test('ledger stage coverage partitions exact formula identities across both diagnostic paths without duplicate counts or promotion',()=>{
 const stage={firstCleanse:true,secondCleanse:null,standalone:null};
 const unknown={firstCleanse:null,secondCleanse:null,standalone:null};
 const noConditional={standaloneSunscreenOnly:null,secondCleanseAfterMakeup:null};
 const p={...profile,lookupId:'lookup:test:one',stage,conditionalStage:noConditional};
 const q={...profile,lookupId:'lookup:test:two',stage:unknown,conditionalStage:{...noConditional,standaloneSunscreenOnly:true}};
 const z={...profile,lookupId:'lookup:test:three',stage:unknown,conditionalStage:{...noConditional,secondCleanseAfterMakeup:true}};
 const ledger={...u,profiles:[p,q,z],verifiedDirectionProfiles:3};
 const basic=(v,productId=v.lookupId)=>({productId,lookupId:v.lookupId,formulaHash:v.formulaHash,subCategory:'gel',comparison:v,levels:[1]});
 const snapshot={...s,runtimeComparisonStageVersion:1,runtimeComparisonConditionalStageVersion:1,runtimeReviewedComparisons:[{...p,productId:4},{...p,productId:5}],reviewedBasicCareCandidates:[basic(p),basic(q)]};
 const r=summarizeCleanserAudit(snapshot,ledger).ledgerStageCoverage;
 assert.equal(r.linked.formulas,2);
 assert.equal(r.unlinked.formulas,1);
 assert.deepEqual(r.linked.byStage,{firstCleanse:1,secondCleanse:0,standalone:0,unknown:1});
 assert.deepEqual(r.unlinked.byConditionalStage,{standaloneSunscreenOnly:0,secondCleanseAfterMakeup:1});
 assert.equal(r.linked.byConditionalStage.standaloneSunscreenOnly,1);
 assert.equal(summarizeCleanserAudit(s,u).ledgerStageCoverage,null);
 assert.equal(summarizeCleanserAudit({...snapshot,reviewedBasicCareCandidates:undefined},ledger).ledgerStageCoverage,null);
 assert.throws(()=>summarizeCleanserAudit(snapshot,{...ledger,profiles:[p,q,{...z,stage:{...stage,standalone:true}}]}),/invalid reviewed ledger stage/);
 assert.throws(()=>summarizeCleanserAudit(snapshot,{...ledger,profiles:[p,q,{...z,conditionalStage:undefined}]}),/invalid reviewed ledger conditional/);
 assert.throws(()=>summarizeCleanserAudit({...snapshot,reviewedBasicCareCandidates:[basic({...q,formulaHash:'b'.repeat(64)})]},ledger));
});
