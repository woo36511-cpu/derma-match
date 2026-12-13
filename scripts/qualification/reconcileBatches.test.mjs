import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint } from './evaluate.mjs';
import { reconcileBatches } from './reconcileBatches.mjs';
const id='lookup:test:1', id2='lookup:test:2';
const f={name:'test cream',category:'moisturizer',volume:'50ml',sourceUrl:'https://example.com/1',checkedAt:'2026-12-04',ingredients:['정제수','글리세린']};
const formulas={[id]:f,[id2]:{...f,sourceUrl:'https://example.com/2'}};
const listings={products:Object.entries(formulas).map(([id,f])=>({id,name:f.name,category:f.category,volume:f.volume,officialUrl:f.sourceUrl}))};
const row=k=>({lookupId:k,formulaHash:fingerprint(formulas[k]),facts:{},observations:{sourceUrl:formulas[k].sourceUrl,checkedAt:'2026-12-04'}});
const batch=(name,rows)=>({name,rows});
const go=(batches,main={})=>reconcileBatches({main,batches,formulas,listings});
test('independent additions and identical duplicates are deterministic and idempotent',()=>{
 const b=[batch('b',{[id2]:row(id2),[id]:row(id)}),batch('a',{[id]:row(id)})];
 const r=go(b);assert.deepEqual(r.added,[id,id2]);assert.equal(r.blocked.length,0);
 assert.deepEqual(go([...b].reverse()).evidence,r.evidence);
 const again=go(b,r.evidence);assert.equal(again.added.length,0);assert.equal(again.skipped.length,2);assert.deepEqual(again.evidence,r.evidence);
});
test('two different variants block only that ID regardless of input order',()=>{
 const b=[batch('a',{[id]:row(id),[id2]:row(id2)}),batch('b',{[id]:{...row(id),observations:{...row(id).observations,note:'different'}}})];
 for(const batches of [b,[...b].reverse()]) {const r=go(batches);assert.deepEqual(r.added,[id2]);assert.equal(r.blocked[0].id,id);assert.equal(r.evidence[id],undefined);}
});
test('stale formula and existing differing evidence are never overwritten',()=>{
 const old=row(id);const main={[id]:old};const copy=structuredClone(main);
 const r=go([batch('a',{[id]:{...old,formulaHash:'0'.repeat(64)},[id2]:row(id2)})],main);
 assert.equal(r.blocked[0].id,id);assert.deepEqual(r.added,[id2]);assert.deepEqual(r.evidence[id],old);assert.deepEqual(main,copy);
 const r2=go([batch('b',{[id]:{...old,observations:{...old.observations,note:'new'}}})],main);
 assert.equal(r2.blocked.length,1);assert.deepEqual(r2.evidence,main);
});
test('invalid input and unknown ID fail closed',()=>{
 assert.throws(()=>go([batch('bad',[])]));
 assert.equal(go([batch('bad',{'lookup:test:999':row(id)})]).blocked.length,1);
});

test('same ID and hash accumulate independent reviewed facts without changing sources',()=>{
 const old=row(id);
 const fact=(value)=>({value,quote:'official description',sourceUrl:f.sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt:'2026-12-07'});
 const role={...old,facts:{role:fact('hydration')}};
 const face={...old,facts:{facialUse:fact('face')}};
 const main={[id]:old};
 const batches=[batch('role',{[id]:role}),batch('face',{[id]:face})];
 const r=go(batches,main);
 assert.deepEqual(r.added,[]);assert.deepEqual(r.updated,[id]);assert.equal(r.addedFacts.length,2);assert.deepEqual(r.blocked,[]);
 assert.deepEqual(r.evidence[id].facts,{facialUse:face.facts.facialUse,role:role.facts.role});
 assert.deepEqual(r.evidence[id].observations,old.observations);assert.deepEqual(main[id],old);
 assert.deepEqual(go([...batches].reverse(),main),r);
 const again=go(batches,r.evidence);assert.deepEqual(again.updated,[]);assert.deepEqual(again.evidence,r.evidence);
 const wrong=structuredClone(role);wrong.facts.role.value='cleansing';
 const conflict=go([...batches,batch('wrong',{[id]:wrong,[id2]:row(id2)})],main);
 assert.deepEqual(conflict.updated,[]);assert.deepEqual(conflict.added,[id2]);assert.match(conflict.blocked[0].reason,/fact_value_conflict/);
 const provenance=structuredClone(role);provenance.facts.role.checkedAt='2026-12-08';
 const other=go([batch('other',{[id]:provenance})],r.evidence);
 assert.match(other.blocked[0].reason,/same_value_different_provenance/);assert.deepEqual(other.evidence,r.evidence);
 const stale=structuredClone(role);stale.formulaHash='0'.repeat(64);
 assert.match(go([batch('stale',{[id]:stale})],main).blocked[0].reason,/formula hash/);
 const retailer=structuredClone(role);retailer.facts.role.sourceUrl='https://retailer.example/1';
 assert.match(go([batch('retailer',{[id]:retailer})],main).blocked[0].reason,/invalid fact/);
});
test('explicit amendment manifest permits only additive facts',async()=>{
 const {extractAdditions}=await import('./mergeEvidence.mjs');
 const old=row(id),next={...old,facts:{role:{value:'hydration'}}};
 assert.deepEqual(extractAdditions({[id]:old},{[id]:next},[],{[id]:['role']}),{[id]:next});
 assert.throws(()=>extractAdditions({[id]:old},{[id]:next},[]));
 assert.throws(()=>extractAdditions({[id]:next},{[id]:old},[],{[id]:['role']}));
});

test('actual reviewed Bioderma role amendments preserve all unrelated evaluation decisions',async(t)=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {evaluateBatch}=await import('./evaluate.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async n=>JSON.parse(await readFile(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
 const [main,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(read));
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const reviewed=[
 ['1272','78e5c25e8cdbc5c1df4d1b84db8152e9617ed685c1db5d174f59ec58b3619c9d','수분 장벽 강화 토너','2026-12-07',677],
 ['1439','0f71c0b1e9fc43a1500a32d1fabebf4d0295bc5fa57895840d4ba78a05fa5a48','수분 광채 세럼','2026-12-07',670],
 ['1204','04d00a84aca44e78aabcac72dba6d2c394f154a914d1cf5b628e2fb58b6303d4','피부의 붉은기를 진정 보습 케어','2026-12-05',538],
 ['1262','0a989b3bf467002d5ed21f0178b9fa641f6c488c247160bafb496794b813e358','#수분크림','2026-12-05',538],
 ['1271','0f618e3298cff2383e58551e4c1b9d4845e9c47ffe13f502c1e4762bc102dee0','#보습크림','2026-12-05',538]];
 const batches=[];
 for(const [sku,hash,quote,checkedAt,pr] of reviewed){
  const id='lookup:bioderma:'+sku,old=main[id],formula=formulas[id];
  if(!old||!formula||fingerprint(formula)!==hash||old.formulaHash!==hash||Object.hasOwn(old.facts,'role')){t.diagnostic(id+' historical proposal no longer applicable');continue;}
  assert.equal(formula.sourceUrl,'https://naosmall.kr/product/detail.html?product_no='+sku);
  batches.push({name:'PR-'+pr+'-'+sku,rows:{[id]:{...old,facts:{role:{value:'hydration',quote,checkedAt,sourceUrl:formula.sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed'}}}}});
 }
 if(!batches.length){t.skip('All historical proposals superseded; synthetic regression remains active');return;}
 const snapshot=structuredClone({main,formulas,approvals});
 const result=reconcileBatches({main,batches,formulas,listings});
 assert.deepEqual(result.added,[]);assert.deepEqual(result.blocked,[]);assert.equal(result.updated.length,batches.length);assert.equal(result.addedFacts.length,batches.length);
 for(const [id,e] of Object.entries(main)){for(const [key,value] of Object.entries(e.facts))assert.deepEqual(result.evidence[id].facts[key],value);assert.deepEqual(result.evidence[id].observations,e.observations);}
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(result.evidence),targets=new Set(result.updated);
 assert.deepEqual(after.filter(x=>!targets.has(x.lookupId)),before.filter(x=>!targets.has(x.lookupId)));
 const report=after.filter(x=>targets.has(x.lookupId)).map(x=>{
  const previous=before.find(y=>y.lookupId===x.lookupId);
  assert.equal(previous.status,'hold');assert.equal(x.status,'hold');
  assert.ok(previous.gaps.includes('official_basic_role_unconfirmed'));assert.deepEqual(x.gaps,previous.gaps.filter(g=>g!=='official_basic_role_unconfirmed'));
  assert.equal(x.draft,undefined);assert.equal(x.estimates.sensitivitySafe,false);
  return {id:x.lookupId,before:previous.gaps,after:x.gaps};
 });
 const repeat=reconcileBatches({main:result.evidence,batches,formulas,listings});assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,result.evidence);
 assert.deepEqual({main,formulas,approvals},snapshot);
 console.log('ADDITIVE_ROLE_REVIEW '+JSON.stringify({mainRows:Object.keys(main).length,updated:result.updated,report,approvalEffect:'none'}));
});

test('published Bioderma role field batch replays without changing existing facts or approvals',async(t)=>{
 const {readFile}=await import('node:fs/promises');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async n=>JSON.parse(await readFile(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
 const [published,formulas,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(read));
 const historical=JSON.parse(await readFile(new URL('./evidence-batches/20261207-bioderma-role-amendments.json',import.meta.url),'utf8'));
 const listings=qualificationListings(base,expansion,retail,sources);
 const before=structuredClone(published),batch={};
 for(const [id,row] of Object.entries(historical)){
  if(!formulas[id]||fingerprint(formulas[id])!==row.formulaHash||published[id]?.formulaHash!==row.formulaHash){t.diagnostic(id+' historical hash no longer current');continue;}
  assert.deepEqual(published[id].facts.role,row.facts.role);
  delete before[id].facts.role;
  batch[id]={...before[id],facts:row.facts};
 }
 if(!Object.keys(batch).length){t.skip('historical formulas no longer current');return;}
 const batches=[{name:'reviewed-role-fields',rows:batch}];
 const result=reconcileBatches({main:before,batches,formulas,listings});
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,[]);assert.equal(result.updated.length,Object.keys(batch).length);
 assert.deepEqual(result.evidence,published);assert.equal(result.approvalEffect,'none');
 const again=reconcileBatches({main:published,batches,formulas,listings});
 assert.deepEqual(again.updated,[]);assert.deepEqual(again.blocked,[]);assert.deepEqual(again.evidence,published);
});

test('serial replay of three reviewed December 7 evidence fields preserves existing facts and eligibility',async(t)=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {evaluateBatch}=await import('./evaluate.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async n=>JSON.parse(await readFile(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
 const [published,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(read));
 const listings=qualificationListings(base,expansion,retail,sources);
 const before=structuredClone(published),batches=[],ids=[];
 for(const name of ["avene48763-20261207-1850.json","bioderma52-role-20261207-2150.json","avene4130-role-20261207-2250.json"]){
  const rows=JSON.parse(await readFile(new URL('./evidence-batches/'+name,import.meta.url),'utf8'));
  for(const [id,row] of Object.entries(rows)){
   if(!formulas[id]||fingerprint(formulas[id])!==row.formulaHash||published[id]?.formulaHash!==row.formulaHash){t.diagnostic(id+' historical hash no longer current');continue;}
   for(const [k,v] of Object.entries(row.facts))assert.deepEqual(published[id].facts[k],v);
   const remaining=Object.keys(before[id].facts).filter(k=>!Object.hasOwn(row.facts,k));
   if(!remaining.length){assert.deepEqual(published[id].observations,row.observations);delete before[id];}
   else{for(const k of Object.keys(row.facts))delete before[id].facts[k];}
   batches.push({name,rows:{[id]:{...row,observations:published[id].observations}}});ids.push(id);
  }
 }
 if(!ids.length){t.skip('Historical formula versions no longer active');return;}
 const result=reconcileBatches({main:before,batches,formulas,listings});
 assert.deepEqual(result.blocked,[]);assert.equal(result.added.length+result.updated.length,ids.length);
 assert.deepEqual(result.evidence,published);assert.equal(result.approvalEffect,'none');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const prior=run(before),after=run(result.evidence),targets=new Set(ids);
 assert.deepEqual(prior.filter(x=>!targets.has(x.lookupId)),after.filter(x=>!targets.has(x.lookupId)));
 const report=after.filter(x=>targets.has(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps}));
 const repeat=reconcileBatches({main:result.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,published);
 console.log('THREE_REVIEWED_FIELDS_REPLAY '+JSON.stringify({added:result.added,updated:result.updated,report,approvalEffect:'none'}));
});


test('four explicitly reviewed APOTHE URL aliases keep actual provenance and safety holds',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {evaluateBatch}=await import('./evaluate.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const require=createRequire(import.meta.url);
 const alias=require('../../src/utils/reviewedOfficialSourceAlias.js');
 const {resolveBasicCareFacts}=require('../../src/utils/basicCareEvidenceFacts.js');
 const {assessEvidence}=require('../../src/utils/fieldEvidenceTiers.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const [base,expansion,retail,sources,formulas,approvals,evidenceById,alternateEvidenceById,batch]=await Promise.all([
   ...['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data),
   read('./evidence-batches/apothe-36-38-35-41-20261214-0450.json')
 ]);
 const ids=Object.keys(batch).sort(),listing=qualificationListings(base,expansion,retail,sources);
 assert.equal(ids.length,4);
 assert.equal(Object.values(batch).reduce((n,x)=>n+Object.keys(x.facts).length,0),8);
 for(const id of ids){
  const f=formulas[id],row=batch[id],hash=fingerprint(f),arg={id,formula:f,hash,row};
  assert.equal(row.formulaHash,hash);assert.ok(!evidenceById[id]);assert.ok(!approvals.some(x=>x.lookupId===id));
  assert.ok(alias.reviewedOfficialAliasRow(arg));
  const missingObservation=structuredClone(row);delete missingObservation.observations;
  assert.equal(alias.reviewedOfficialAliasRow({...arg,row:missingObservation}),false);
  assert.equal(alias.reviewedOfficialAliasRow({...arg,formula:{...f,evidenceUrl:undefined}}),false);
  assert.equal(alias.reviewedOfficialAliasRow({...arg,id:'lookup:legacy:1',row:{...missingObservation,lookupId:'lookup:legacy:1'}}),false);
  assert.ok(!alias.reviewedOfficialAliasRow({...arg,hash:'0'.repeat(64)}));
  const badProof=structuredClone(row);badProof.observations.formulaProofUrl='https://example.com/wrong.jpg';assert.ok(!alias.reviewedOfficialAliasRow({...arg,row:badProof}));
  const resolved=resolveBasicCareFacts({id,formula:f,hash,evidence:row,now:Date.parse('2026-12-14T08:00:00+09:00')});
  for(const [field,fact] of Object.entries(row.facts)){
   const input={id,formula:f,hash,field,claim:fact};
   assert.ok(alias.reviewedOfficialAlias(input));assert.ok(!alias.reviewedOfficialAlias({...input,field:'tolerabilityReview'}));
   assert.ok(!alias.reviewedOfficialAlias({...input,claim:{...fact,quote:'altered'}}));
   assert.ok(!alias.reviewedOfficialAlias({...input,claim:{...fact,sourceUrl:fact.sourceUrl+'&option=other'}}));
   assert.ok(!alias.reviewedOfficialAlias({...input,claim:{...fact,sourceUrl:fact.sourceUrl.replace('apothe.kr','example.com')}}));
   assert.ok(!alias.reviewedOfficialAlias({...input,claim:{...fact,sourceUrl:fact.sourceUrl.replace(/product_no=\d+/,'product_no=999')}}));
   assert.ok(!alias.reviewedOfficialAlias({...input,id:'listed:000000000000000000000000'}));
   assert.ok(!alias.reviewedOfficialAlias({...input,formula:{...f,evidenceUrl:'https://example.com/other.jpg'}}));
   assert.deepEqual(resolved.facts[field],fact);
   const gradeInput={id,formula:f,hash,claim:{...fact,field,lookupId:id,formulaHash:hash},now:Date.parse('2026-12-14T08:00:00+09:00')};
   const grade=assessEvidence({...gradeInput,evidence:row});
   assert.equal(assessEvidence(gradeInput).accepted,false);
   assert.equal(assessEvidence({...gradeInput,evidence:badProof}).accepted,false);
   assert.equal(grade.tier,'A');assert.equal(grade.reviewedOfficialAlias,true);assert.equal(grade.sourceUrl,fact.sourceUrl);
  }
  assert.ok(!resolved.facts.tolerabilityReview);assert.ok(!resolved.facts.fitBand);
 }
 const original=structuredClone({formulas,approvals,evidenceById,alternateEvidenceById,batch});
 const args={listings:listing,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck:require('../../src/utils/getAdultFacialScopeIssue.js')};
 const before=evaluateBatch(args);
 const input={main:evidenceById,batches:[{name:'apothe-36-38-35-41',rows:batch}],formulas,listings:listing};
 const result=reconcileBatches(input);
 assert.deepEqual(result.added,ids);assert.deepEqual(result.updated,[]);assert.deepEqual(result.blocked,[]);
 const repeated=reconcileBatches({...input,main:result.evidence});
 assert.deepEqual(repeated.evidence,result.evidence);assert.deepEqual(repeated.added,[]);assert.deepEqual(repeated.updated,[]);
 const after=evaluateBatch({...args,evidenceById:result.evidence});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const report=ids.map(id=>{const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);
  assert.equal(a.status,'hold');assert.equal(a.draft,undefined);assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);
  for(const [key,fact] of Object.entries(batch[id].facts))assert.deepEqual(result.evidence[id].facts[key],fact);
  return {id,hash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status};});
 assert.deepEqual({formulas,approvals,evidenceById,alternateEvidenceById,batch},original);
 console.log('REVIEWED_APOTHE_ALIAS_ACTUAL '+JSON.stringify({total:after.length,report,approvalEffect:'none'}));
});
