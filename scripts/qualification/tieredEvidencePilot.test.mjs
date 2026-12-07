import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBatch, fingerprint } from './evaluate.mjs';
import { buildShadowReport, contextAllowsComparison } from './tieredEvidencePilot.mjs';
import { loadPilotInputs, hypotheticalGeneralAdult, runPilot } from './runTieredEvidencePilot.mjs';

const id='lookup:test:501';
const formula={name:'테스트 수분 크림',category:'moisturizer',volume:'50ml',sourceUrl:'https://example.com/product/501',
 checkedAt:'2026-12-04',ingredients:['정제수','글리세린','스쿠알란']};
const listing={id,name:formula.name,category:formula.category,volume:formula.volume,officialUrl:formula.sourceUrl,brand:'테스트'};
const fact=(value,quote='synthetic test only')=>({value,quote,sourceUrl:formula.sourceUrl,checkedAt:'2026-12-04',
 sourceType:'official_domestic_product_page',verification:'reviewed'});
const row={lookupId:id,formulaHash:fingerprint(formula),facts:{facialUse:fact('face'),useDirections:fact('apply'),role:fact('hydration')}};
const input={listings:{products:[listing]},formulas:{[id]:formula},evidenceById:{[id]:row},context:hypotheticalGeneralAdult};
const run=x=>buildShadowReport({...input,...x}).rows[0];
const assertNoPublish=x=>{for(const k of ['routineEligible','purchaseEligible','rankingEligible','sensitivitySafe'])assert.equal(x[k],false);
 assert.equal(x.approvalEffect,'none');assert.equal(x.productionEffect,'none');assert.equal(x.hydrationLevel,null);assert.equal(x.irritationProbability,null);assert.equal(x.draft,undefined);};
test('B permits only internal comparison and does not fabricate measured texture or low irritation',()=>{
 const x=run();assert.equal(x.grade,'B');assert.equal(x.comparisonEligible,true);assert.equal(x.strictStatus,'hold');
 assert.deepEqual(x.texture.range,['light','medium','rich']);assert.equal(x.texture.formLabel,'cream');
 assert.equal(x.tolerability.status,'unconfirmed');assert.equal(x.tolerability.individualRisk,'unknown');assertNoPublish(x);
});
test('B comparison fails closed on sensitivity, irritation, barrier, active problems, reactions, allergies and missing answers',()=>{
 for(const context of [undefined,{},...['sensitive','irritated','barrierCompromised','activeSkinProblem','priorProductReaction'].map(k=>({...hypotheticalGeneralAdult,[k]:true})),{...hypotheticalGeneralAdult,knownAllergies:['향료']},{...hypotheticalGeneralAdult,adult:false}]){
  assert.equal(contextAllowsComparison(context),false);assert.equal(run({context}).comparisonEligible,false);
 }
});
test('official descriptive texture remains distinct from measured spread and individual risk',()=>{
 const x=run({evidenceById:{[id]:{...row,facts:{...row.facts,texture:fact('light')}}}});
 assert.deepEqual(x.texture.range,['light']);assert.equal(x.texture.source,'reviewed_official_description_not_measured');assert.equal(x.grade,'B');assertNoPublish(x);
});
test('core identity, adult face use, official directions, role, and prior hold never relaxed',()=>{
 for(const key of ['facialUse','useDirections','role']){
  const facts={...row.facts};delete facts[key];
  assert.equal(run({evidenceById:{[id]:{...row,facts}}}).grade,'C');
 }
 assert.equal(run({listings:{products:[]}}).grade,'C');
 assert.equal(run({evidenceById:{[id]:{...row,formulaHash:'0'.repeat(64)}}}).grade,'C');
 assert.equal(run({approvals:[{lookupId:id,catalogAudit:{status:'recheck_hold'}}]}).grade,'C');
 assert.equal(run({listings:{products:[{...listing,volume:'10ml'}]}}).grade,'C');
});
test('out of scope and discontinued cannot become B',()=>{
 for(const x of [run({scopeCheck:()=> 'body only'}),run({listings:{products:[listing],discontinued:[{id}]}}),run({listings:{products:[{...listing,isAvailable:false}]}})]){
  assert.equal(x.grade,'D');assertNoPublish(x);
 }
});
test('broadened ingredient warning signals conservatively block B, including fragrance allergens and exfoliating acids',()=>{
 for(const ing of ['향료','티트리잎오일','리모넨','카프릴로일살리실릭애씨드','레티놀']){
  const f={...formula,ingredients:[...formula.ingredients,ing]};
  const x=run({formulas:{[id]:f},evidenceById:{[id]:{...row,formulaHash:fingerprint(f)}}});
  assert.equal(x.grade,'C');assert.ok(x.tolerability.cautionSignals.includes(ing));assertNoPublish(x);
 }
});
test('sunscreen without verified SPF/PA stays C even in hypothetical general context',()=>{
 const f={...formula,category:'sunscreen'};
 const x=run({formulas:{[id]:f},listings:{products:[{...listing,category:'sunscreen'}]},
  evidenceById:{[id]:{...row,formulaHash:fingerprint(f),facts:{...row.facts,role:fact('uv_protection')}}}});
 assert.equal(x.grade,'C');assert.ok(x.strictGaps.includes('official_spf_pa_unconfirmed'));
});
test('strict draft remains draft, existing reviewed stays distinct, nothing published',()=>{
 const e={...row,facts:{...row.facts,texture:fact('rich'),fitBand:fact('dry_rich'),tolerabilityReview:fact('general_use_no_unresolved_signal')}};
 const x=run({evidenceById:{[id]:e}});assert.equal(x.grade,'A');assert.equal(x.stage,'strict_draft_not_approved');assertNoPublish(x);
 const approval={lookupId:id,name:formula.name,brand:listing.brand,category:'cream',volume:formula.volume,link:formula.sourceUrl,
 fullIngredients:formula.ingredients,catalogAudit:{status:'reviewed'}};
 const a=run({approvals:[approval]});assert.equal(a.grade,'A');assert.equal(a.stage,'existing_reviewed');assertNoPublish(a);
});
test('review permission, same formula and minimum 20 mentions are enforced; subjective data never promotes a product',()=>{
 const b={provider:'test',batchId:'synthetic-1',lookupId:id,formulaHash:fingerprint(formula),volume:'50ml',
  sameFormulaVerified:true,deduplicated:true,incentivizedExcluded:true,url:'https://reviews.example.com/501',
  from:'2026-11-01',through:'2026-11-30',collectedAt:'2026-12-04',count:25,metrics:{lightweight:{positive:22,negative:3}}};
 const p={provider:'test',status:'allowed',scope:'aggregate_review_analysis',hostname:'reviews.example.com',
  evidenceUrl:'https://reviews.example.com/rights',reviewedAt:'2026-10-01',expiresAt:'2027-01-01'};
 const denied=run({reviewBatchesById:{[id]:[b]}});assert.equal(denied.reviewSourceCount,0);assert.equal(denied.rejectedReviewBatchCount,1);
 const good=run({reviewBatchesById:{[id]:[b]},permissions:[p]});assert.equal(good.reviewSourceCount,1);
 assert.equal(good.grade,'B');assert.deepEqual(good.texture.range,['light','medium','rich']);assertNoPublish(good);
 const small=run({reviewBatchesById:{[id]:[{...b,count:19,metrics:{lightweight:{positive:19,negative:0}}}]},permissions:[p]});
 assert.equal(small.reviewSourceCount,0);
 const stale=run({reviewBatchesById:{[id]:[{...b,formulaHash:'0'.repeat(64)}]},permissions:[p]});assert.equal(stale.reviewSourceCount,0);
});
test('real current catalog: preserve strict status and gaps, no writes or published approvals, count internal candidates',async()=>{
 const args=await loadPilotInputs(), snapshot=JSON.stringify({...args,scopeCheck:undefined});
 const strict=evaluateBatch(args), report=await runPilot();
 assert.equal(report.total,strict.length);
 assert.equal(Object.values(report.counts).reduce((a,b)=>a+b,0),strict.length);
 for(let i=0;i<strict.length;i++){
  const s=strict[i],r=report.rows[i];assert.equal(r.lookupId,s.lookupId);assert.equal(r.strictStatus,s.status);
  assert.deepEqual(r.strictGaps,s.gaps);assert.equal(r.formulaHash,s.formulaHash??null);assertNoPublish(r);
  if(r.grade==='B'){assert.equal(s.status,'hold');assert.equal(r.tolerability.cautionSignals.length,0);}
 }
 assert.equal(report.contextPreview.unknown,0);assert.equal(report.contextPreview.sensitive,0);
 assert.equal(report.contextPreview.hypotheticalGeneralAdult,report.counts.B);
 assert.equal(JSON.stringify({...args,scopeCheck:undefined}),snapshot);
 console.log('TIERED_EVIDENCE_PILOT '+JSON.stringify({total:report.total,counts:report.counts,strictCounts:report.strictCounts,
  existingReviewed:report.existingReviewed,strictDrafts:report.strictDrafts,contexts:report.contextPreview,
  verifiedReviewSources:report.verifiedReviewSources,blockedGaps:report.blockedGaps,
  B:report.rows.filter(r=>r.grade==='B').map(r=>({id:r.lookupId,name:r.name,range:r.texture.range,gaps:r.strictGaps}))}));
});


test('new verified basic-role observations: read-only overlay on existing rows, no approval or unrelated changes',async()=>{
 const {readFile}=await import('node:fs/promises');
 const delta=JSON.parse(await readFile(new URL('./supplemental-observations/20261205-0435-basic-role-pilot.json',import.meta.url),'utf8'));
 const args=await loadPilotInputs();
 const before=buildShadowReport({...args,context:hypotheticalGeneralAdult});
 const snapshot=JSON.stringify(args.evidenceById);
 const evidenceById=structuredClone(args.evidenceById);
 const ids=Object.keys(delta.records).sort();
 assert.deepEqual(ids,['lookup:bioderma:1204','lookup:bioderma:1262','lookup:bioderma:1271']);
 for(const id of ids){
  const d=delta.records[id],f=args.formulas[id],old=evidenceById[id];
  assert.equal(d.lookupId,id);assert.equal(d.formulaHash,fingerprint(f));assert.equal(d.formulaHash,old.formulaHash);
  assert.equal(d.volume,f.volume);assert.equal(d.approvalEffect,'none');
  assert.deepEqual(Object.keys(d.newFacts),['role']);
  assert.equal(d.newFacts.role.value,'hydration');assert.equal(d.newFacts.role.sourceUrl,f.sourceUrl);
  assert.equal(d.newFacts.role.sourceType,'official_domestic_product_page');assert.equal(d.newFacts.role.verification,'reviewed');
  assert.ok(d.newFacts.role.quote.trim());assert.ok(Number.isFinite(Date.parse(d.newFacts.role.checkedAt)));
  assert.equal(Object.hasOwn(old.facts,'role'),false);
  old.facts={...old.facts,...d.newFacts};
 }
 const after=buildShadowReport({...args,evidenceById,context:hypotheticalGeneralAdult});
 const prior=new Map(before.rows.map(r=>[r.lookupId,r]));
 for(const x of after.rows){
  const p=prior.get(x.lookupId);
  if(!ids.includes(x.lookupId)){assert.deepEqual(x,p);continue;}
  assert.equal(p.grade,'C');assert.equal(p.strictStatus,'hold');
  assert.ok(p.strictGaps.includes('official_basic_role_unconfirmed'));
  assert.ok(!x.strictGaps.includes('official_basic_role_unconfirmed'));
  assert.equal(x.grade,'B');assert.equal(x.strictStatus,'hold');assertNoPublish(x);
  assert.equal(x.tolerability.individualRisk,'unknown');
 }
 assert.equal(after.counts.B,before.counts.B+ids.length);
 assert.equal(after.counts.A,before.counts.A);
 assert.equal(buildShadowReport({...args,evidenceById,context:{...hypotheticalGeneralAdult,sensitive:true}}).eligibleInternalComparisons,0);
 assert.equal(buildShadowReport({...args,evidenceById}).eligibleInternalComparisons,0);
 assert.equal(JSON.stringify(args.evidenceById),snapshot);
 console.log('BASIC_ROLE_PILOT '+JSON.stringify({total:after.total,before:before.counts,after:after.counts,unchanged:after.total-ids.length,ids,approvalEffect:after.approvalEffect}));
});
