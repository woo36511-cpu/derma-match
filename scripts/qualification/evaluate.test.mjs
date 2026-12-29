import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate,evaluateBatch,fingerprint } from './evaluate.mjs';
const fixtures=[
['558','아비브 어성초 흔적 에센스 패드 클리어 터치','toner','250ml',true,'정제수|글리세린|부틸렌글라이콜|나이아신아마이드|흑효모발효물|약모밀추출물(7,150ppm)|1,2-헥산다이올|하이드록시아세토페논|판테놀|프로판다이올|알란토인|카페인|아크릴레이트/C10-30알킬아크릴레이트크로스폴리머|트로메타민|카프릴릴글라이콜|세틸에틸헥사노에이트|하이드록시에틸셀룰로오스|잔탄검|폴리글리세릴-10아이소스테아레이트|에틸헥실글리세린|스쿠알란|폴리글리세린-10올리에이트|녹두싹추출물|밀싹추출물|하이드로제네이티드레시틴|브로콜리싹추출물|카프릴릭/카프릭트라이글리세라이드|다이소듐이디티에이|셀룰로오스|석시닉애씨드|백미꽃추출물|셀룰로오스검|접시꽃추출물|호노키올|토코페롤|서양벌노랑이씨추출물|솔비톨|쿼세틴',38,'pad_routine_compatibility_review'],
['573','아비브 하이퍼 유브이 선크림 퍼펙트 쉴드 SPF50+ PA++++','sunscreen','50ml',true,'정제수|부틸렌글라이콜|디에칠아미노하이드록시벤조일헥실벤조에이트|티타늄디옥사이드|C12-15알킬벤조에이트|에칠헥실살리실레이트|부틸옥틸살리실레이트|비스-에칠헥실옥시페놀메톡시페닐트리아진|다이프로필렌글라이콜|알루미나|알루미늄스테아레이트|폴리아크릴레이트-13|폴리하이드록시스테아릭애씨드|하이드록시아세토페논|폴리아이소부텐|카프릴릴글라이콜|알루미늄하이드록사이드|스테아릭애씨드|카보머|폴리솔베이트20|솔비탄아이소스테아레이트|티트리잎오일|글리세린|알란토인|소듐팔미토일프롤린|다이포타슘글리시리제이트|1,2-헥산다이올|하이드로제네이티드레시틴|꽃송이버섯추출물|폴리글리세릴-10스테아레이트|판테놀|글루타티온|황벽나무껍질추출물|황련뿌리추출물|소듐아스코빌포스페이트|소목껍질추출물|베타-글루칸|치자추출물|옥틸도데칸올|알바수련꽃추출물|아스코빅애씨드|나이아신아마이드|수국잎추출물|세라마이드엔피|피리독신|폴릭애씨드|바이오틴|사이아노코발아민|토코페롤|이노시톨|베타-카로틴|리보플라빈|티아민에이치씨엘|리놀레익애씨드|다이소듐이디티에이',55,'official_spf_pa_unconfirmed'],
['597','아비브 포어 클레이 팩 클렌저 어성초 차콜 팩 투 폼','cleanser','120ml',false,'정제수|글리세린|카올린|벤토나이트|미리스틱애씨드|메틸프로판다이올|1,2-헥산다이올|옥수수전분|티타늄디옥사이드|포타슘하이드록사이드|부틸렌글라이콜|글리세릴스테아레이트|셀룰로오스|소듐코코일글라이시네이트|숯가루(7,744 ppm)|팔미틱애씨드|스테아릭애씨드|마그네슘알루미늄실리케이트|약모밀추출물(3,038 ppm)|잔탄검|하이드록시아세토페논|약모밀가루(2,550 ppm)|에틸헥실글리세린|다이프로필렌글라이콜|크로뮴옥사이드그린|아가|소듐파이테이트|다시마추출물|한련초잎추출물|아이리쉬모스추출물|프룩토올리고사카라이드|베타-글루칸|하이드로제네이티드레시틴|하이드롤라이즈드하이알루로닉애씨드|알란토인|4-터피네올|석시닉애씨드|캐나다콜로이달클레이|일라이트|아시아티코사이드|마데카식애씨드|아시아틱애씨드|몬모릴로나이트|소듐하이알루로네이트|하이알루로닉애씨드|감나무잎추출물|포도추출물|잇꽃꽃추출물|호장근뿌리추출물|커피콩추출물|녹차추출물|밤껍질추출물|초피나무열매추출물|소듐하이알루로네이트크로스폴리머|하이드록시프로필트라이모늄하이알루로네이트|소듐아세틸레이티드하이알루로네이트',56,'post_rinse_comfort_unconfirmed'],
['612','아비브 브라이트 포스 세럼 13.0 펌프','serum','30ml',true,'정제수|나이아신아마이드|글리세린|트라넥사믹애씨드|하이드로제네이티드폴리(C6-14올레핀)|1,2-헥산다이올|베타인|폴리글리세린-3|카프릴릭/카프릭트라이글리세라이드|세테아릴알코올|알파-알부틴|펜틸렌글라이콜|글리세릴스테아레이트|알파-비사보롤|마그네슘아스코빌포스페이트|판테놀|소듐아스코빌포스페이트|하이드로제네이티드레시틴|암모늄아크릴로일다이메틸타우레이트/브이피코폴리머|클로렐라 불가리스추출물|글루코오스|카보머|트로메타민|부틸렌글라이콜|프룩토올리고사카라이드|프룩토오스|유비퀴논|잔탄검|팔미틱애씨드|스테아릭애씨드|소듐하이알루로네이트|베타-글루칸|에틸헥실글리세린|토코페롤',34,'functional_addon_review']];
for(const [n,name,category,volume,hydrationSignal,raw,count,gap] of fixtures){
  test(`PR #448 ${n} exact ingredient count and hold`,()=>{
    const lookupId=`lookup:abib:${n}`, sourceUrl=`https://abib.com/product/detail.html?product_no=${n}`;
    const formula={name,category,volume,sourceUrl,checkedAt:'2026-12-03T16:42:42Z',ingredients:raw.split('|'),hydrationSignal};
    const listing={id:lookupId,name,category,volume,officialUrl:sourceUrl,brand:'아비브'};
    const result=evaluate({lookupId,listing,formula});
    assert.equal(result.facts.ingredientCount,count);assert.equal(result.status,'hold');assert.ok(result.gaps.includes(gap));assert.equal(result.estimates.hydrationLevel,null);assert.equal(result.draft,undefined);
    if(n==='573') assert.ok(!result.facts.matchedIngredientNames.cautionSignals.includes('부틸옥틸살리실레이트'));
    if(n==='597') assert.equal(result.facts.hydrationSignal,false);
    if(n==='612') assert.equal(result.facts.disclosedAmounts.length,0);
  });
}
const lookupId='lookup:test:1', sourceUrl='https://example.com/product/1';
const formula={name:'테스트 보습 크림',category:'moisturizer',volume:'50ml',sourceUrl,checkedAt:'2026-12-04T00:00:00Z',ingredients:['정제수','글리세린']};
const listing={id:lookupId,name:formula.name,category:formula.category,volume:formula.volume,officialUrl:sourceUrl,brand:'테스트'};
const input={lookupId,formula,listing};
// Synthetic reviewed-evidence fixture only; not a claim about any real product.
const facts=Object.fromEntries(Object.entries({facialUse:'face',useDirections:'얼굴에 펴 바름',texture:'medium',tolerabilityReview:'general_use_no_unresolved_signal',role:'hydration',fitBand:'normal_medium'}).map(([k,value])=>[k,{value,sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt:'2026-12-04T00:00:00Z',quote:`synthetic ${k}`} ]));
const evidence={lookupId,formulaHash:fingerprint(formula),facts};
test('positive synthetic path produces draft, not published approval',()=>{const r=evaluate({...input,evidence});assert.equal(r.status,'ready_for_integration');assert.equal(r.draft.category,'cream');assert.equal(r.draft.id,undefined);assert.equal(r.draft.sensitivitySafe,false);assert.equal(r.draft.careProfile.soothingSupport,0);});
test('missing evidence does not use midpoint or guess',()=>assert.equal(evaluate(input).estimates.hydrationLevel,null));
test('reformulation invalidates evidence',()=>assert.equal(evaluate({...input,formula:{...formula,ingredients:['정제수','판테놀']},evidence}).status,'hold'));
test('volume mismatch',()=>assert.ok(evaluate({...input,listing:{...listing,volume:'100ml'},evidence}).gaps.includes('formula_identity_mismatch')));
test('discontinued and facial scope excluded',()=>{assert.equal(evaluate({...input,excluded:true,evidence}).status,'excluded');assert.equal(evaluate({...input,scopeIssue:'out of scope',evidence}).status,'excluded');});
test('stock status alone does not block qualification; confirmed discontinuation and explicit exclusions do',()=>{
 for(const availability of ['SOLD OUT','품절; 단종 여부 미확인','재고 미확인'])assert.equal(evaluate({...input,listing:{...listing,isAvailable:false,availabilityReason:'out_of_stock'},evidence:{...evidence,observations:{availability}}}).status,'ready_for_integration');
 assert.equal(evaluate({...input,listing:{...listing,isAvailable:false,availabilityReason:'official_discontinued_confirmed'},evidence}).status,'excluded');
 assert.equal(evaluate({...input,listing:{...listing,isAvailable:false,availabilityReason:'manual_safety_hold'},evidence}).status,'excluded');
 assert.equal(evaluate({...input,evidence:{...evidence,observations:{availabilityStatus:'discontinued'}}}).status,'excluded');
});
test('existing hold never silently upgraded',()=>assert.equal(evaluate({...input,evidence,existing:{catalogAudit:{status:'recheck_hold'}}}).status,'hold'));
test('existing reviewed profile preserved and stale profile flagged',()=>{const existing={name:formula.name,brand:listing.brand,volume:formula.volume,category:'cream',link:sourceUrl,fullIngredients:formula.ingredients,catalogAudit:{status:'reviewed'}};assert.equal(evaluate({...input,existing}).status,'existing_reviewed');assert.equal(evaluate({...input,existing:{...existing,fullIngredients:['정제수']}}).status,'hold');});
test('wrong SKU evidence rejected',()=>assert.equal(evaluate({...input,evidence:{...evidence,lookupId:'other'}}).status,'hold'));
test('duplicate listing rejected, rerun deterministic, input untouched',()=>{const batch={listings:{products:[listing]},formulas:{[lookupId]:formula},evidenceById:{[lookupId]:evidence}};const before=JSON.stringify(batch);assert.deepEqual(evaluateBatch(batch),evaluateBatch(batch));assert.equal(JSON.stringify(batch),before);assert.throws(()=>evaluateBatch({...batch,listings:{products:[listing,listing]}}));});

// Run evidence consolidation regressions in the existing qualification CI job.
import './mergeEvidence.test.mjs';

test('reviewed Bioderma 2350 batch: actual integrator, idempotency, and unchanged holds', async () => {
  const { readFile } = await import('node:fs/promises');
  const { mergeEvidence } = await import('./mergeEvidence.mjs');
  const { createRequire } = await import('node:module');
  const scopeCheck = createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
  const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
  const [published, batch, formulas, listings, approvals] = await Promise.all([
    read('../../src/data/catalogQualificationEvidence.json'),
    read('./evidence-batches/bioderma-held-20261204-2350.json'),
    read('../../src/data/verifiedRoutineFormulas.json'),
    read('../../src/data/routineLookupExpansion.json'),
    read('../../src/data/catalogRecommendationApprovals.json')
  ]);
  const ids = Object.keys(batch).sort();
  assert.deepEqual(ids, ['lookup:bioderma:1391','lookup:bioderma:1422','lookup:bioderma:1475']);
  const baseline = Object.fromEntries(Object.entries(published).filter(([id]) => !ids.includes(id)));
  const args = { formulas, listings, fingerprint };
  const integrated = mergeEvidence({ ...args, main: baseline, batches: [batch] });
  assert.deepEqual(integrated.added, ids);
  const historical=structuredClone(published);
  for(const id of ids){const {facts:prior,...meta}=batch[id],{facts:current,...currentMeta}=published[id];assert.deepEqual(currentMeta,meta);for(const [key,value] of Object.entries(prior))assert.deepEqual(current[key],value);historical[id].facts=Object.fromEntries(Object.keys(prior).map(k=>[k,current[k]]));}
  assert.deepEqual(integrated.evidence,historical);
  assert.equal(integrated.approvalEffect, 'none');
  const repeat = mergeEvidence({ ...args, main: published, batches: [batch] });
  assert.deepEqual(repeat.added, []);
  assert.deepEqual(repeat.duplicates, ids);
  assert.deepEqual(repeat.evidence, published);
  // Replay the historical state, not the later separately reviewed restoration.
  const previous1391=await read('./restoration-history/20261212-bioderma1391-previous-profile.json');
  const historicalApprovals=approvals.map(p=>p.lookupId===previous1391.lookupId?previous1391:p);
  const before = evaluateBatch({ listings, formulas, approvals:historicalApprovals, evidenceById: baseline, scopeCheck });
  const after = evaluateBatch({ listings, formulas, approvals:historicalApprovals, evidenceById: published, scopeCheck });
  assert.equal(after.length, before.length);
  const original = new Map(before.map(row => [row.lookupId, row]));
  for (const row of after) {
    if (!ids.includes(row.lookupId)) assert.deepEqual(row, original.get(row.lookupId));
    else {
      assert.equal(original.get(row.lookupId).status, 'hold');
      assert.equal(row.status, 'hold');
      assert.equal(row.draft, undefined);
      assert.equal(row.estimates.hydrationLevel, null);
      assert.equal(row.estimates.sensitivitySafe, false);
    }
  }
});

test('20261205 verified sun and Mediheal batches: exact real integration, all unrelated outcomes preserved', async()=>{
 await assertHistoricalBatchRecheck(["20261205-0051-sun.json","20261205-0154-mediheal.json"],["lookup:etude:47271","lookup:logicallyskin:48","lookup:mediheal:521","lookup:mediheal:955","lookup:numbuzin:25"]);
});


import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { qualificationListings } from './qualificationListings.mjs';

test('official base and expansion catalogs join without changing existing evaluation rows',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../../src/data/'+name+'.json',import.meta.url),'utf8'));
  const base=read('routineLookupProducts'), expansion=read('routineLookupExpansion');
  const formulas=read('verifiedRoutineFormulas'), approvals=read('catalogRecommendationApprovals');
  const evidenceById=read('catalogQualificationEvidence');
  const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
  const listings=qualificationListings(base,expansion);
  const before=evaluateBatch({listings:expansion,formulas,approvals,evidenceById,scopeCheck});
  const after=evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
  const expanded=new Set(expansion.products.map(p=>p.id));
  const original=new Map(base.products.map(p=>[p.id,p]));
  const previous=new Map(before.map(row=>[row.lookupId,row]));
  for (const row of after) {
    const id=row.lookupId, prior=previous.get(id), p=original.get(id), f=formulas[id];
    if (expanded.has(id)||!p) assert.deepEqual(row,prior);
    else {
      if (p.name===f.name && p.category===f.category && p.volume===f.volume && p.officialUrl===f.sourceUrl)
        assert.ok(!row.gaps.includes('missing_listing_or_formula'));
      if (!evidenceById[id] && !approvals.some(a=>a.lookupId===id)) {
        assert.notEqual(row.status,'ready_for_integration');
        assert.equal(row.draft,undefined);
      }
    }
  }
  assert.ok(original.has('lookup:roundlab:130'));
  assert.ok(!after.find(x=>x.lookupId==='lookup:roundlab:130').gaps.includes('missing_listing_or_formula'));
});
test('qualification listing join fails closed on duplicate IDs and preserves exclusions',()=>{
  const a={market:'KR',products:[{id:'a'}],discontinued:[{id:'a'}]};
  const b={market:'KR',products:[{id:'b'}],discontinued:[{id:'b'}]};
  assert.deepEqual(qualificationListings(a,b).discontinued,[{id:'b'},{id:'a'}]);
  assert.throws(()=>qualificationListings(a,a),/Duplicate/);
  assert.throws(()=>qualificationListings({...a,market:'US'},b),/domestic/);
});

test('20261205 Aestura and Numbuzin: actual strict reconciler and latest catalog regression', async()=>{
 await assertHistoricalBatchRecheck(["20261205-0250-aestura-numbuzin.json"],["lookup:aestura:1012","lookup:aestura:1111","lookup:numbuzin:20"]);
});


test('20261205 Manyo Torriden independent image/text evidence: actual hash and strict reconciler, no approval mutation', async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,expansion,base,approvals,batch]=await Promise.all(['../../src/data/catalogQualificationEvidence.json','../../src/data/verifiedRoutineFormulas.json','../../src/data/routineLookupExpansion.json','../../src/data/routineLookupProducts.json','../../src/data/catalogRecommendationApprovals.json','./evidence-batches/20261205-0656-manyo-torriden.json'].map(read));
 const ids=["lookup:manyo:1000000395","lookup:manyo:1906","lookup:torriden:2361","lookup:torriden:2393"];
 const listings=qualificationListings(base,expansion);
 const main=Object.fromEntries(Object.entries(published).filter(([id])=>!ids.includes(id)));
 assert.deepEqual(Object.keys(batch).sort(),ids);
 for(const id of ids){assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));assert.equal(Object.hasOwn(main,id),false);}
 const snapshot=structuredClone({main,formulas,listings,approvals,batch});
 const args={main,formulas,listings,batches:[{name:'manyo-torriden',rows:batch}]};
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,ids);assert.equal(result.approvalEffect,'none');
 // Preserve every historical field and metadata; independently reviewed additions are checked in their own integration test.
 const historical=structuredClone(published);
 for(const id of ids){const {facts:oldFacts,...oldMeta}=batch[id],{facts:currentFacts,...currentMeta}=published[id];assert.deepEqual(currentMeta,oldMeta);for(const [k,v] of Object.entries(oldFacts))assert.deepEqual(currentFacts[k],v);historical[id].facts=Object.fromEntries(Object.keys(oldFacts).map(k=>[k,currentFacts[k]]));}
 assert.deepEqual(result.evidence,historical);
 const {mergeEvidence}=await import('./mergeEvidence.mjs');
 assert.deepEqual(mergeEvidence({main,formulas,listings,fingerprint,batches:[batch]}).evidence,historical);
 const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluate(main),after=evaluate(result.evidence),prior=new Map(before.map(x=>[x.lookupId,x]));
 for(const x of after){if(!ids.includes(x.lookupId)){assert.deepEqual(x,prior.get(x.lookupId));continue;}assert.equal(x.status,'hold');assert.equal(x.draft,undefined);assert.equal(x.estimates.hydrationLevel,null);assert.equal(x.estimates.sensitivitySafe,false);assert.ok(x.gaps.length<prior.get(x.lookupId).gaps.length);}
 const again=reconcileBatches({...args,main:result.evidence});assert.deepEqual(again.added,[]);assert.deepEqual(again.blocked,[]);assert.deepEqual(again.evidence,result.evidence);
 assert.deepEqual({main,formulas,listings,approvals,batch},snapshot);
 const summarize=rows=>{const counts={},gaps={};const group=g=>({facialUse:'adult_face_use_unconfirmed',useDirections:'usage_unconfirmed',texture:'texture_fit_unconfirmed',tolerabilityReview:'tolerability_review_incomplete'}[g]||g);for(const x of rows){counts[x.status]=(counts[x.status]||0)+1;for(const g of new Set(x.gaps.map(group)))gaps[g]=(gaps[g]||0)+1;}return {counts,gaps};};
 console.log('MANYO_TORRIDEN_BATCH '+JSON.stringify({before:summarize(before),after:summarize(after),targets:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,gaps:x.gaps})),priority:after.filter(x=>x.status==='hold').sort((a,b)=>a.gaps.length-b.gaps.length).slice(0,15).map(x=>({id:x.lookupId,gaps:x.gaps}))}));
});


test('20261205 combined five independently reviewed batches: exact reconciliation, hashes and unchanged approvals', async()=>{
 await assertHistoricalBatchRecheck(["20261205-0346-etude-cleanser.json","20261205-0950-manyo-creams.json","20261205-1050-beplain.json","20261205-1153-mediheal-vitamin.json","20261205-1254-arencia.json"],["lookup:arencia:42","lookup:arencia:48","lookup:arencia:78","lookup:beplain:43","lookup:etude:31531","lookup:manyo:714","lookup:manyo:76","lookup:mediheal:1031"]);
});

/** Previously integrated batches may lose active formula eligibility after a recheck.
 * Archive data verifies historical identity only; it is never passed to the live evaluator or integrator.
 */
async function assertHistoricalBatchRecheck(names, expectedIds) {
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {mergeEvidence}=await import('./mergeEvidence.mjs');
 const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
 const published=read('../../src/data/catalogQualificationEvidence.json');
 const formulas=read('../../src/data/verifiedRoutineFormulas.json');
 const archive=read('../../src/data/formulaRecheckArchive.json').products;
 const approvals=read('../../src/data/catalogRecommendationApprovals.json');
 const listings=qualificationListings(read('../../src/data/routineLookupProducts.json'),read('../../src/data/routineLookupExpansion.json'));
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const batches=names.map(name=>({name,rows:read('./evidence-batches/'+name)}));
 const rows=Object.fromEntries(batches.flatMap(b=>Object.entries(b.rows)));
 assert.deepEqual(Object.keys(rows).sort(),expectedIds);
 const active=[],inactive=[];
 for(const id of expectedIds){
   const row=rows[id];
   assert.deepEqual(published[id],row,'historical evidence must remain unchanged: '+id);
   if(formulas[id] && fingerprint(formulas[id])===row.formulaHash){active.push(id);continue;}
   const saved=archive[id];
   assert.ok(saved && saved.eligibility==='review_only','missing verified archive: '+id);
   assert.ok(Object.values(saved.versions).some(v=>v.previousVerified && fingerprint(v.previousVerified)===row.formulaHash),'archived formula fingerprint must match: '+id);
   inactive.push(id);
 }
 const baseline=Object.fromEntries(Object.entries(published).filter(([id])=>!active.includes(id)));
 const snapshot=structuredClone({published,formulas,archive,approvals,listings,batches,baseline});
 const result=reconcileBatches({main:baseline,batches,formulas,listings});
 assert.deepEqual(result.added,active);
 assert.deepEqual(result.blocked.map(x=>x.id),inactive);
 for(const x of result.blocked) assert.match(x.reason,/missing or inactive domestic identity|stale or invalid formula hash/);
 assert.deepEqual(result.skipped,[]);
 assert.deepEqual(result.evidence,published);
 assert.equal(result.approvalEffect,'none');
 const activeRows=Object.fromEntries(active.map(id=>[id,rows[id]]));
 assert.deepEqual(mergeEvidence({main:baseline,formulas,listings,fingerprint,batches:[activeRows]}).evidence,published);
 for(const id of inactive){
   assert.throws(()=>mergeEvidence({main:{},formulas,listings,fingerprint,batches:[{[id]:rows[id]}]}),/missing or inactive domestic identity|stale or invalid formula hash/);
 }
 const repeat=reconcileBatches({main:published,batches,formulas,listings});
 assert.deepEqual(repeat.added,[]);
 assert.deepEqual(repeat.blocked.map(x=>x.id),inactive);
 assert.deepEqual(repeat.skipped.map(x=>x.id),active);
 assert.deepEqual(repeat.evidence,published);
 const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluate(baseline),after=evaluate(published);
 const prior=new Map(before.map(x=>[x.lookupId,x]));
 assert.equal(after.length,before.length);
 for(const row of after){
   if(!active.includes(row.lookupId)){assert.deepEqual(row,prior.get(row.lookupId));continue;}
   assert.equal(prior.get(row.lookupId).status,'hold');
   assert.equal(row.status,'hold');
   assert.equal(row.draft,undefined);
   assert.equal(row.estimates.hydrationLevel,null);
   assert.equal(row.estimates.sensitivitySafe,false);
   assert.ok(row.gaps.length<prior.get(row.lookupId).gaps.length);
 }
 for(const id of inactive){
   const row=after.find(x=>x.lookupId===id);
   if(!formulas[id]) assert.equal(row,undefined,'archived-only formula must not enter evaluation');
   else {assert.notEqual(row?.status,'ready_for_integration');assert.equal(row?.draft,undefined);}
 }
 assert.deepEqual({published,formulas,archive,approvals,listings,batches,baseline},snapshot);
 console.log('HISTORICAL_BATCH_RECHECK '+JSON.stringify({active,inactive,blocked:result.blocked,activeFormulaCount:after.length}));
}


test('20261206 1650 Fation and Numbuzin evidence integration is exact, append-only and idempotent',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,expansion,base,approvals,fation,numbuzin]=await Promise.all(['../../src/data/catalogQualificationEvidence.json','../../src/data/verifiedRoutineFormulas.json','../../src/data/routineLookupExpansion.json','../../src/data/routineLookupProducts.json','../../src/data/catalogRecommendationApprovals.json','./evidence-batches/fation-basic-20261206-1256.json','./evidence-batches/20261206-1551-numbuzin59.json'].map(read));
 const ids=['lookup:fation:1021','lookup:fation:1022','lookup:numbuzin:59'];
 const batches=[{name:'fation-basic-20261206-1256',rows:fation},{name:'20261206-1551-numbuzin59',rows:numbuzin}];
 const rows={...fation,...numbuzin};
 assert.deepEqual(Object.keys(rows).sort(),ids);
 const main=Object.fromEntries(Object.entries(published).filter(([id])=>!ids.includes(id)));
 // Historical batch facts and metadata remain immutable; later separately validated fields may be appended.
 for(const id of ids){const {facts:oldFacts,...oldMeta}=rows[id],{facts:currentFacts,...currentMeta}=published[id];assert.deepEqual(currentMeta,oldMeta);for(const [k,v] of Object.entries(oldFacts))assert.deepEqual(currentFacts[k],v);assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));}
 const listings=qualificationListings(base,expansion),scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const snapshot=structuredClone({published,main,formulas,listings,approvals,batches});
 const args={main,formulas,listings,batches},merged=reconcileBatches(args);
 assert.deepEqual(merged.blocked,[]);assert.deepEqual(merged.added,ids);
 assert.deepEqual(merged.evidence,{...published,...rows});assert.equal(merged.approvalEffect,'none');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(published),prior=new Map(before.map(x=>[x.lookupId,x]));
 assert.equal(after.length,before.length);
 for(const row of after){
  if(!ids.includes(row.lookupId)){assert.deepEqual(row,prior.get(row.lookupId));continue;}
  assert.equal(row.status,'hold');assert.equal(row.draft,undefined);
  assert.equal(row.estimates.hydrationLevel,null);assert.equal(row.estimates.sensitivitySafe,false);
  assert.ok(row.gaps.length<prior.get(row.lookupId).gaps.length);
 }
 const repeat=reconcileBatches({...args,main:published});
 assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.evidence,published);
 assert.deepEqual({published,main,formulas,listings,approvals,batches},snapshot);
 const counts=rows=>rows.reduce((a,x)=>(a[x.status]=(a[x.status]??0)+1,a),{});
 console.log('FATION_NUMBUZIN_INTEGRATION '+JSON.stringify({before:counts(before),after:counts(after),added:ids,targets:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps}))}));
});


test('20261207 Cicapio serial integration matches native reconciler and preserves all other decisions',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,expansion,base,approvals,batch]=await Promise.all(['../../src/data/catalogQualificationEvidence.json','../../src/data/verifiedRoutineFormulas.json','../../src/data/routineLookupExpansion.json','../../src/data/routineLookupProducts.json','../../src/data/catalogRecommendationApprovals.json','./evidence-batches/20261207-0754-bioderma86.json'].map(read));
 const id='lookup:bioderma:86';
 assert.deepEqual(Object.keys(batch),[id]);
 assert.deepEqual(published[id],batch[id]);
 assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
 const main=Object.fromEntries(Object.entries(published).filter(([key])=>key!==id));
 const listings=qualificationListings(base,expansion),scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={main,formulas,listings,batches:[{name:'20261207-0754-bioderma86',rows:batch}]};
 const snapshot=structuredClone({published,args,approvals});
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,[id]);
 assert.deepEqual(result.evidence,published);assert.equal(result.approvalEffect,'none');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(published);
 assert.deepEqual(after.filter(x=>x.lookupId!==id),before.filter(x=>x.lookupId!==id));
 const old=before.find(x=>x.lookupId===id),target=after.find(x=>x.lookupId===id);
 assert.equal(old.status,'hold');assert.equal(target.status,'hold');assert.equal(target.draft,undefined);
 assert.equal(target.estimates.sensitivitySafe,false);assert.equal(target.estimates.hydrationLevel,null);
 assert.ok(target.gaps.length<old.gaps.length);
 const repeat=reconcileBatches({...args,main:published});
 assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.evidence,published);
 assert.deepEqual({published,args,approvals},snapshot);
 const counts=rows=>rows.reduce((a,x)=>(a[x.status]=(a[x.status]??0)+1,a),{});
 console.log('CICAPIO_SERIAL_INTEGRATION '+JSON.stringify({before:counts(before),after:counts(after),id,formulaHash:batch[id].formulaHash,beforeGaps:old.gaps,afterGaps:target.gaps,approvalEffect:'none'}));
});


test('serial December 8 thermal and Atoderm role fields replay through native reconciler',async(t)=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(n=>read('../../src/data/'+n+'.json')));
 const names=["avene-thermal-role-20261208-0050.json","atoderm1301-role-20261208-0250.json"];
 const main=structuredClone(published),batches=[],ids=[];
 for(const name of names){
  const rows=await read('./evidence-batches/'+name);
  for(const [id,row] of Object.entries(rows)){
   if(!formulas[id]||fingerprint(formulas[id])!==row.formulaHash||published[id]?.formulaHash!==row.formulaHash){t.diagnostic(id+' historical formula no longer active');continue;}
   assert.deepEqual(published[id].facts.role,row.facts.role);
   assert.deepEqual(published[id].observations,row.observations);
   if(id==='lookup:avene:3282779003131')delete main[id];else delete main[id].facts.role;
   batches.push({name,rows:{[id]:row}});ids.push(id);
  }
 }
 if(!ids.length){t.skip('Historical formulas no longer active');return;}
 const listings=qualificationListings(base,expansion,retail,sources);
 const args={main,formulas,listings,batches};
 const snapshot=structuredClone({published,args,approvals});
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.equal(result.added.length+result.updated.length,ids.length);
 assert.deepEqual(result.evidence,published);assert.equal(result.approvalEffect,'none');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 // Historical evidence replay isolates the pre-existing policy; the new policy is independently audited below.
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck,allowUnknownTexture:false});
 const before=run(main),after=run(published),targets=new Set(ids);
 assert.deepEqual(before.filter(x=>!targets.has(x.lookupId)),after.filter(x=>!targets.has(x.lookupId)));
 for(const id of ids){const a=before.find(x=>x.lookupId===id),z=after.find(x=>x.lookupId===id);assert.equal(a.status,'hold');assert.equal(z.status,'hold');assert.equal(z.draft,undefined);assert.ok(a.gaps.includes('official_basic_role_unconfirmed'));assert.deepEqual(z.gaps,a.gaps.filter(g=>g!=='official_basic_role_unconfirmed'));assert.equal(z.estimates.sensitivitySafe,false);}
 const repeat=reconcileBatches({...args,main:published});
 assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,published);
 assert.deepEqual({published,args,approvals},snapshot);
 console.log('THERMAL_ATODERM_SERIAL '+JSON.stringify({ids,added:result.added,updated:result.updated,targets:after.filter(x=>targets.has(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps})),approvalEffect:'none'}));
});


test('serial listed SKU evidence integration preserves prior evaluations and replays native reconciliation',async(t)=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(n=>read('../../src/data/'+n+'.json')));
 const name='listed-four-slot-20261208-1250.json';
 const batch=await read('./evidence-batches/'+name);
 assert.equal(Object.keys(batch).length,4);
 assert.equal(Object.values(batch).reduce((n,x)=>n+Object.keys(x.facts).length,0),11);
 const main=structuredClone(published),rows={};
 for(const [id,row] of Object.entries(batch)){
  if(!formulas[id]||fingerprint(formulas[id])!==row.formulaHash||published[id]?.formulaHash!==row.formulaHash){t.diagnostic(id+' historical formula no longer active');continue;}
  assert.deepEqual(published[id],row);
  delete main[id];rows[id]=row;
 }
 const ids=Object.keys(rows).sort();
 if(!ids.length){t.skip('Historical formulas no longer active');return;}
 const listings=qualificationListings(base,expansion,retail,sources);
 const args={main,formulas,listings,batches:[{name,rows}]};
 const snapshot=structuredClone({args,approvals,published});
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,ids);
 assert.deepEqual(result.updated,[]);assert.deepEqual(result.evidence,published);assert.equal(result.approvalEffect,'none');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(published),targets=new Set(ids);
 assert.deepEqual(before.filter(x=>!targets.has(x.lookupId)),after.filter(x=>!targets.has(x.lookupId)));
 for(const id of ids){const a=before.find(x=>x.lookupId===id),z=after.find(x=>x.lookupId===id);assert.equal(a.status,'hold');assert.equal(z.status,'hold');assert.equal(z.draft,undefined);assert.equal(z.estimates.sensitivitySafe,false);assert.equal(z.estimates.hydrationLevel,null);assert.ok(z.gaps.length<a.gaps.length);}
 const repeat=reconcileBatches({...args,main:published});
 assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,published);
 assert.deepEqual({args,approvals,published},snapshot);
 console.log('LISTED_SERIAL_INTEGRATION '+JSON.stringify({ids,added:result.added,targets:after.filter(x=>targets.has(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps})),approvalEffect:'none'}));
});

test('serial listed FAQ evidence integration is append-only and preserves all other decisions',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(n=>read('../../src/data/'+n+'.json')));
 const name='listed-faq-three-20261208-1350.json';
 const batch=await read('./evidence-batches/'+name);
 const ids=Object.keys(batch).sort();
 assert.equal(ids.length,3);
 assert.equal(Object.values(batch).reduce((n,x)=>n+Object.keys(x.facts).length,0),8);
 const main=structuredClone(published),rows={};
 for(const id of ids){
   const row=batch[id];
   assert.equal(row.lookupId,id);
   const {facts:originalFacts,...originalMetadata}=row, {facts:currentFacts,...currentMetadata}=published[id];
    assert.deepEqual(currentMetadata,originalMetadata);
    for(const [key,fact] of Object.entries(originalFacts))assert.deepEqual(currentFacts[key],fact);
   if(!formulas[id]||fingerprint(formulas[id])!==row.formulaHash)continue;
   assert.ok(!approvals.some(a=>a.lookupId===id));
   assert.equal(row.facts.tolerabilityReview,undefined);
   assert.equal(row.facts.riskResolution,undefined);
   assert.equal(row.facts.fitBand,undefined);
   for(const fact of Object.values(row.facts)){assert.equal(fact.sourceUrl,formulas[id].sourceUrl);assert.equal(fact.sourceType,'official_domestic_product_page');assert.equal(fact.verification,'reviewed');}
   for(const key of Object.keys(row.facts))delete main[id].facts[key];
    if(!Object.keys(main[id].facts).length)delete main[id];
    rows[id]=row;
 }
 const active=Object.keys(rows).sort();
 const listings=qualificationListings(base,expansion,retail,sources);
 for(const id of active)assert.ok(listings.products.some(p=>p.id===id&&p.name===formulas[id].name&&p.volume===formulas[id].volume&&p.officialUrl===formulas[id].sourceUrl));
 const args={main,formulas,listings,batches:[{name,rows}]};
 const snapshot=structuredClone({published,args,approvals});
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,active.filter(id=>!Object.hasOwn(main,id)));assert.deepEqual(result.updated,active.filter(id=>Object.hasOwn(main,id)));assert.deepEqual(result.evidence,published);assert.equal(result.approvalEffect,'none');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(published),targets=new Set(active);
 assert.deepEqual(before.filter(x=>!targets.has(x.lookupId)),after.filter(x=>!targets.has(x.lookupId)));
 for(const id of active){const a=before.find(x=>x.lookupId===id),z=after.find(x=>x.lookupId===id);assert.equal(a.status,'hold');assert.equal(z.status,'hold');assert.equal(z.draft,undefined);assert.equal(z.estimates.sensitivitySafe,false);assert.equal(z.estimates.hydrationLevel,null);assert.ok(z.gaps.length<a.gaps.length);}
 const repeat=reconcileBatches({...args,main:published});
 assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,published);
 assert.deepEqual({published,args,approvals},snapshot);
 console.log('LISTED_FAQ_SERIAL_INTEGRATION '+JSON.stringify({active,added:result.added,targets:after.filter(x=>targets.has(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps})),approvalEffect:'none'}));
});


test('reviewed internal fit is allowed with official basis, never a measured value or automatic sensitive-safe claim',()=>{
 const internal={...facts.fitBand,sourceType:'internal_conservative_assessment',formulaHash:fingerprint(formula),rationale:'Synthetic reviewed official use, role, texture and formula support',basisFields:['facialUse','useDirections','texture','role']};
 const candidate={...evidence,facts:{...facts,fitBand:internal}};
 const r=evaluate({...input,evidence:candidate});
 assert.equal(r.status,'ready_for_integration');
 assert.equal(r.draft.catalogAudit.fitAssessmentKind,'reviewed_internal_estimate');
 assert.equal(r.draft.catalogAudit.measuredHydration,false);
 assert.equal(r.draft.sensitivitySafe,false);
 for(const change of [{formulaHash:'wrong'},{rationale:''},{basisFields:['texture']}]){
  assert.equal(evaluate({...input,evidence:{...candidate,facts:{...candidate.facts,fitBand:{...internal,...change}}}}).status,'hold');
 }
 const incomplete={...candidate.facts};delete incomplete.texture;
 assert.equal(evaluate({...input,evidence:{...candidate,facts:incomplete}}).status,'hold');
 assert.equal(evaluate({...input,evidence:candidate,existing:{catalogAudit:{status:'recheck_hold'}}}).status,'hold');
});
test('dry and normal rinse-off assessment requires matching reviewed rinse evidence',()=>{
 const f={...formula,name:'테스트 세안제',category:'cleanser'};
 const l={...listing,name:f.name,category:f.category};
 for(const [band,texture,rinse,skin] of [['dry_rich_rinse','rich','reviewed_for_dry_rinse','건성'],['dry_medium_rinse','medium','reviewed_for_dry_rinse','건성'],['normal_rinse','medium','reviewed_for_normal_rinse','중성'],['combination_rinse','light','reviewed_for_combination_rinse','복합성']]){
  const row={...evidence,formulaHash:fingerprint(f),facts:{...facts,role:{...facts.role,value:'cleansing'},texture:{...facts.texture,value:texture},fitBand:{...facts.fitBand,value:band},rinseComfort:{...facts.fitBand,value:rinse}}};
  const args={lookupId,listing:l,formula:f,evidence:row};
  const out=evaluate(args);assert.equal(out.status,'ready_for_integration');assert.ok(out.draft.skinTypes.includes(skin));
  const missing={...row.facts};delete missing.rinseComfort;
  assert.equal(evaluate({...args,evidence:{...row,facts:missing}}).status,'hold');
  assert.equal(evaluate({...args,evidence:{...row,facts:{...row.facts,rinseComfort:{...row.facts.rinseComfort,value:'reviewed_for_oily_no_tightness'}}}}).status,'hold');
 }
});
test('merge accepts only reviewed internal fit assessment, not internal substitutes for official identity',async()=>{
 const {mergeEvidence}=await import('./mergeEvidence.mjs');
 const id='lookup:test:1', hash=fingerprint(formula);
 const internal={...facts.fitBand,sourceType:'internal_conservative_assessment',formulaHash:hash,rationale:'Synthetic reviewed basis',basisFields:['facialUse','useDirections','texture','role']};
 const row={lookupId:id,formulaHash:hash,facts:{...facts,fitBand:internal},observations:{sourceUrl,checkedAt:formula.checkedAt}};
 const args={main:{},formulas:{[id]:formula},listings:{products:[listing]},fingerprint};
 assert.deepEqual(mergeEvidence({...args,batches:[{[id]:row}]}).added,[id]);
 assert.throws(()=>mergeEvidence({...args,batches:[{[id]:{...row,facts:{...row.facts,fitBand:{...internal,formulaHash:'wrong'}}}}]}),/invalid fact/);
 assert.throws(()=>mergeEvidence({...args,batches:[{[id]:{...row,facts:{...row.facts,facialUse:internal}}}]}),/invalid fact/);
});

test('serial Avene control hydration role integration preserves every other evaluator decision',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(n=>read('../../src/data/'+n+'.json')));
 const name='avene-control-20261208-2150.json',batch=await read('./evidence-batches/'+name),id='lookup:avene:3282770138801',row=batch[id];
 assert.deepEqual(Object.keys(batch),[id]);assert.deepEqual(Object.keys(row.facts),['role']);
 // Keep the 12/08 role replay exact. The independently reviewed 12/28
 // texture is a later additive field, verified against its own batch.
 const historical=structuredClone(published);
 if(Object.hasOwn(historical[id].facts,'texture')){
  const textureBatch=await read('./evidence-batches/avene-control-cream-texture-20261228.json');
  assert.deepEqual(Object.keys(textureBatch),[id]);assert.equal(textureBatch[id].formulaHash,row.formulaHash);
  assert.deepEqual(historical[id].facts.texture,textureBatch[id].facts.texture);
  delete historical[id].facts.texture;
 }
 assert.deepEqual(historical[id],row);
 if(!formulas[id]||fingerprint(formulas[id])!==row.formulaHash)return;
 assert.equal(formulas[id].volume,'40ml');assert.equal(formulas[id].sourceUrl,row.facts.role.sourceUrl);
 const main=structuredClone(historical);delete main[id];
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const args={main,formulas,listings,batches:[{name,rows:batch}]},snapshot=structuredClone({args,approvals,published});
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,[id]);assert.deepEqual(result.updated,[]);assert.deepEqual(result.evidence,historical);
 const before=run(main),after=run(historical),a=before.find(x=>x.lookupId===id),z=after.find(x=>x.lookupId===id);
 assert.deepEqual(before.filter(x=>x.lookupId!==id),after.filter(x=>x.lookupId!==id));
 assert.equal(a.status,'hold');assert.equal(z.status,'hold');assert.ok(a.gaps.includes('official_basic_role_unconfirmed'));assert.ok(!z.gaps.includes('official_basic_role_unconfirmed'));
 assert.equal(z.draft,undefined);assert.equal(z.estimates.hydrationLevel,null);assert.equal(z.estimates.sensitivitySafe,false);
 // Current ledger must retain the role and any independently verified texture
 // without changing other products or authorizing a strict approval.
 const live=run(published),current=live.find(x=>x.lookupId===id);
 assert.deepEqual(live.filter(x=>x.lookupId!==id),after.filter(x=>x.lookupId!==id));
 assert.equal(current.status,'hold');assert.equal(current.draft,undefined);
 assert.equal(current.estimates.hydrationLevel,null);assert.equal(current.estimates.sensitivitySafe,false);
 const replay=reconcileBatches({...args,main:published});assert.deepEqual(replay.blocked,[]);assert.deepEqual(replay.added,[]);assert.deepEqual(replay.updated,[]);assert.deepEqual(replay.evidence,published);
 assert.deepEqual({args,approvals,published},snapshot);
 console.log('AVENE_CONTROL_SERIAL_INTEGRATION '+JSON.stringify({id,formulaHash:row.formulaHash,before:a.gaps,after:z.gaps,approvalEffect:'none'}));
});

test('serial 2026-12-09 BOHO Goodal Avene descriptive evidence reduces only verified gaps without approval',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(n=>read('../../src/data/'+n+'.json')));
 const name='boho-goodal-avene-20261209-0050.json';
 const rows=await read('./evidence-batches/'+name);
 const ids=Object.keys(rows).sort();
 const main=structuredClone(published);
 const historical=structuredClone(published);
 for(const id of ids){const {facts:oldFacts,...oldMeta}=rows[id],{facts:currentFacts,...currentMeta}=published[id];assert.deepEqual(currentMeta,oldMeta);for(const [k,v] of Object.entries(oldFacts))assert.deepEqual(currentFacts[k],v);historical[id].facts=Object.fromEntries(Object.keys(oldFacts).map(k=>[k,currentFacts[k]]));delete main[id];}
 assert.equal(ids.length,3);
 assert.equal(Object.values(rows).reduce((n,x)=>n+Object.keys(x.facts).length,0),7);
 const listings=qualificationListings(base,expansion,retail,sources);
 for(const id of ids){
  const row=rows[id],f=formulas[id];
  assert.ok(!main[id]);assert.ok(!approvals.some(a=>a.lookupId===id));
  assert.equal(row.formulaHash,fingerprint(f));
  assert.ok(listings.products.some(p=>p.id===id&&p.name===f.name&&p.volume===f.volume&&p.officialUrl===f.sourceUrl));
  for(const fact of Object.values(row.facts)){assert.equal(fact.sourceUrl,f.sourceUrl);assert.equal(fact.verification,'reviewed');}
  for(const key of ['fitBand','tolerabilityReview','riskResolution','rinseComfort'])assert.equal(row.facts[key],undefined);
 }
 const args={main,formulas,listings,batches:[{name,rows}]};
 const snapshot=structuredClone({args,approvals});
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);
 assert.deepEqual(result.added,ids);assert.deepEqual(result.updated,[]);
 assert.equal(result.approvalEffect,'none');assert.deepEqual(result.evidence,historical);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(result.evidence),targets=new Set(ids);
 assert.deepEqual(after.filter(x=>!targets.has(x.lookupId)),before.filter(x=>!targets.has(x.lookupId)));
 const changes=[];
 for(const id of ids){
  const a=before.find(x=>x.lookupId===id),z=after.find(x=>x.lookupId===id);
  assert.equal(a.status,'hold');assert.equal(z.status,'hold');assert.equal(z.draft,undefined);
  assert.equal(z.estimates.sensitivitySafe,false);assert.equal(z.estimates.hydrationLevel,null);
  assert.ok(z.gaps.length<a.gaps.length);assert.deepEqual(z.gaps.filter(g=>!a.gaps.includes(g)),id==='listed:ff0a20456ac872239a87512b'?['separate_special_use_review']:[]);
  changes.push({id,formulaHash:rows[id].formulaHash,removed:a.gaps.filter(g=>!z.gaps.includes(g)),remaining:z.gaps});
 }
 const repeat=reconcileBatches({...args,main:result.evidence});
 assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,result.evidence);
 assert.deepEqual({args,approvals},snapshot);
 console.log('BOHO_GOODAL_AVENE_SERIAL '+JSON.stringify({changes,approvalEffect:'none'}));
});

test('serial CKD and Goodal six reviewed rows replay without changing existing decisions',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','catalogRecommendationApprovals','routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources'].map(n=>read('../../src/data/'+n+'.json')));
 const name='ckd-goodal-serial-20261209-0750.json',rows=await read('./evidence-batches/'+name),ids=Object.keys(rows).sort();
 assert.equal(ids.length,6);
 assert.equal(Object.values(rows).reduce((n,x)=>n+Object.keys(x.facts).length,0),16);
 const main=structuredClone(published);
 const listings=qualificationListings(base,expansion,retail,sources);
 for(const id of ids){
   const row=rows[id],f=formulas[id];
   assert.deepEqual(published[id],row);delete main[id];
   assert.ok(f);assert.equal(row.formulaHash,fingerprint(f));assert.ok(!approvals.some(a=>a.lookupId===id));
   assert.ok(listings.products.some(p=>p.id===id&&p.name===f.name&&p.volume===f.volume&&p.officialUrl===f.sourceUrl));
   for(const k of ['texture','fitBand','riskResolution','tolerabilityReview','rinseComfort'])assert.equal(row.facts[k],undefined);
   for(const fact of Object.values(row.facts)){assert.equal(fact.sourceUrl,f.sourceUrl);assert.equal(fact.verification,'reviewed');}
 }
 const args={main,formulas,listings,batches:[{name,rows}]},snapshot=structuredClone({args,approvals,published});
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,ids);assert.deepEqual(result.updated,[]);assert.equal(result.approvalEffect,'none');assert.deepEqual(result.evidence,published);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(result.evidence),targets=new Set(ids);
 assert.deepEqual(after.filter(x=>!targets.has(x.lookupId)),before.filter(x=>!targets.has(x.lookupId)));
 const changes=ids.map(id=>{const a=before.find(x=>x.lookupId===id),z=after.find(x=>x.lookupId===id);
   assert.equal(a.status,'hold');assert.equal(z.status,'hold');assert.equal(z.draft,undefined);
   assert.equal(z.estimates.hydrationLevel,null);assert.equal(z.estimates.sensitivitySafe,false);
   assert.ok(z.gaps.length<a.gaps.length);assert.deepEqual(z.gaps.filter(g=>!a.gaps.includes(g)),id==='listed:96eed3b55a31a67bba645dc3'?['separate_special_use_review']:[]);
   return {id,formulaHash:rows[id].formulaHash,removed:a.gaps.filter(g=>!z.gaps.includes(g)),remaining:z.gaps};
 });
 const repeat=reconcileBatches({...args,main:result.evidence});assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,published);
 assert.deepEqual({args,approvals,published},snapshot);
 console.log('CKD_GOODAL_SERIAL '+JSON.stringify({changes,approvalEffect:'none'}));
});

test('serial Torriden 212 reviewed direction matches native reconciler and preserves holds', async () => {
 const {readFile}=await import('node:fs/promises');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {createRequire}=await import('node:module');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,batch,formulas,expansion,base,retail,sources,approvals]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('./evidence-batches/20261209-1052-torriden212.json'),
 read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/routineLookupExpansion.json'),
 read('../../src/data/routineLookupProducts.json'),read('../../src/data/retailRoutineLookup.json'),
 read('../../src/data/listedFormulaSources.json'),read('../../src/data/catalogRecommendationApprovals.json')]);
 const listings=qualificationListings(base,expansion,retail,sources),id='lookup:torriden:212';
 assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
 const main=structuredClone(published); delete main[id];
 const args={formulas,listings,fingerprint,batches:[{name:'20261209-1052-torriden212.json',rows:batch}]};
 const preserved=JSON.stringify([main,formulas,approvals]);
 const merged=reconcileBatches({...args,main});
 assert.deepEqual(merged.blocked,[]); assert.deepEqual(merged.added,[id]); assert.deepEqual(merged.updated,[]);
 assert.deepEqual(merged.evidence,published); assert.equal(merged.approvalEffect,'none');
 const repeat=reconcileBatches({...args,main:published});
 assert.deepEqual(repeat.blocked,[]); assert.deepEqual(repeat.added,[]); assert.deepEqual(repeat.updated,[]); assert.deepEqual(repeat.evidence,published);
 assert.equal(JSON.stringify([main,formulas,approvals]),preserved);
 const before=evaluateBatch({listings,formulas,approvals,evidenceById:main,scopeCheck});
 const after=evaluateBatch({listings,formulas,approvals,evidenceById:published,scopeCheck});
 assert.deepEqual(after.filter(x=>x.lookupId!==id),before.filter(x=>x.lookupId!==id));
 const c=after.find(x=>x.lookupId===id); assert.equal(c.status,'hold'); assert.equal(c.draft,undefined);
 assert.ok(!c.gaps.includes('useDirections')); assert.ok(!c.gaps.includes('usage_unconfirmed'));
 assert.ok(c.gaps.includes('adult_face_use_unconfirmed')); assert.ok(c.gaps.includes('tolerability_review_incomplete'));
 console.log('TORRIDEN212_SERIAL '+JSON.stringify({before:before.find(x=>x.lookupId===id).gaps,after:c.gaps,approvalEffect:merged.approvalEffect}));
});

import './holisticReview.test.mjs';

test('serial holistic structured seven fields match native reconciler and preserve prior decisions', async () => {
 const {readFile}=await import('node:fs/promises');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {holisticReview,validHolisticFact}=await import('./holisticReview.mjs');
 const {createRequire}=await import('node:module');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,batch,formulas,expansion,base,retail,sources,approvals]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('./evidence-batches/20261209-1450-holistic-structured-fields.json'),
 read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/routineLookupExpansion.json'),
 read('../../src/data/routineLookupProducts.json'),read('../../src/data/retailRoutineLookup.json'),
 read('../../src/data/listedFormulaSources.json'),read('../../src/data/catalogRecommendationApprovals.json')]);
 const listings=qualificationListings(base,expansion,retail,sources),ids=Object.keys(batch),main=structuredClone(published);
 for(const id of ids){assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));for(const [key,fact] of Object.entries(batch[id].facts)){assert.ok(validHolisticFact(key,fact));assert.deepEqual(published[id].facts[key],fact);delete main[id].facts[key];}}
 const args={formulas,listings,fingerprint,batches:[{name:'20261209-1450-holistic-structured-fields.json',rows:batch}]};
 const snapshot=JSON.stringify([main,formulas,approvals]);
 const merged=reconcileBatches({...args,main});
 assert.deepEqual(merged.blocked,[]);assert.deepEqual(merged.added,[]);assert.deepEqual([...merged.updated].sort(),ids.sort());assert.equal(merged.addedFacts.length,7);
 assert.deepEqual(merged.evidence,published);assert.equal(merged.approvalEffect,'none');
 const repeat=reconcileBatches({...args,main:published});assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,published);
 assert.equal(JSON.stringify([main,formulas,approvals]),snapshot);
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck,allowUnknownTexture:false});
 const before=run(main),after=run(published);
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const index=new Map(listings.products.map(x=>[x.id,x]));
 const gaps=(id,all)=>{const f=formulas[id],e=all[id];return holisticReview({lookupId:id,listing:index.get(id),formula:f,hash:fingerprint(f),evidence:e,get:k=>e.facts[k],allowUnknownTexture:false}).gaps};
 const changes=ids.map(id=>{const row=after.find(x=>x.lookupId===id);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);for(const [key,fact] of Object.entries(main[id].facts))assert.deepEqual(published[id].facts[key],fact);const prev=gaps(id,main),next=gaps(id,published);for(const key of Object.keys(batch[id].facts)){assert.ok(!next.includes('collect_'+key));assert.ok(!next.includes('review_'+key));}return {id,before:prev,after:next};});
 console.log('HOLISTIC_SERIAL '+JSON.stringify({changes,addedFacts:merged.addedFacts,approvalEffect:'none'}));
 const {execFileSync}=await import('node:child_process');
 const q=JSON.parse(execFileSync(process.execPath,['scripts/qualification/run.mjs','.','src/data/catalogQualificationEvidence.json'],{encoding:'utf8',maxBuffer:32*1024*1024}));
 console.log('HOLISTIC_QUEUE_SERIAL '+JSON.stringify({counts:q.counts,queue:q.holisticQueue.map(({category,pending,deferred,next})=>({category,pending,deferred,next:next.slice(0,3)}))}));
});

test('serial four structured fields from #770 equal native reconciliation and preserve holds', async () => {
 const {readFile}=await import('node:fs/promises');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {holisticReview}=await import('./holisticReview.mjs');
 const {createRequire}=await import('node:module');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,batch,formulas,expansion,base,retail,sources,approvals]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('./evidence-batches/20261209-1750-structured-cleansing-toner.json'),
 read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/routineLookupExpansion.json'),
 read('../../src/data/routineLookupProducts.json'),read('../../src/data/retailRoutineLookup.json'),
 read('../../src/data/listedFormulaSources.json'),read('../../src/data/catalogRecommendationApprovals.json')]);
 const listings=qualificationListings(base,expansion,retail,sources),ids=Object.keys(batch).sort(),main=structuredClone(published);
 const expected={'lookup:bioderma:1263':['precautions'],'listed:120274d081f27744b043c0f5':['routineFormat','skinTarget','texture']};
 assert.deepEqual(ids,Object.keys(expected).sort());
 for(const id of ids){assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));assert.deepEqual(Object.keys(batch[id].facts).sort(),expected[id]);for(const [k,v] of Object.entries(batch[id].facts)){assert.deepEqual(published[id].facts[k],v);delete main[id].facts[k];}}
 const args={main,formulas,listings,fingerprint,batches:[{name:'20261209-1750-structured-cleansing-toner.json',rows:batch}]};
 const snapshot=structuredClone({main,formulas,approvals,published});
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,[]);assert.deepEqual(result.updated.sort(),ids);
 assert.equal(result.addedFacts.length,4);assert.deepEqual(result.evidence,published);assert.equal(result.approvalEffect,'none');
 const repeat=reconcileBatches({...args,main:published});assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.evidence,published);
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(published);
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const index=new Map(listings.products.map(x=>[x.id,x]));
 const changes=ids.map(id=>{const row=after.find(x=>x.lookupId===id);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);const e=published[id],f=formulas[id];const gaps=holisticReview({lookupId:id,listing:index.get(id),formula:f,hash:fingerprint(f),evidence:e,get:k=>e.facts[k]}).gaps;if(id.startsWith('listed:'))assert.ok(gaps.includes('separate_special_use_review'));return {id,status:row.status,gaps};});
 assert.deepEqual({main,formulas,approvals,published},snapshot);
 console.log('FOUR_STRUCTURED_SERIAL '+JSON.stringify({addedFacts:result.addedFacts,changes,approvalEffect:'none'}));
});


test('20261209 rinse and leave-on descriptive facts preserve all existing evidence and holds', async () => {
 const {readFile}=await import('node:fs/promises');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {createRequire}=await import('node:module');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,batch,formulas,expansion,base,retail,sources,approvals]=await Promise.all([
  read('../../src/data/catalogQualificationEvidence.json'),read('./evidence-batches/20261209-2050-rinse-leaveon-precautions.json'),
  read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/routineLookupExpansion.json'),
  read('../../src/data/routineLookupProducts.json'),read('../../src/data/retailRoutineLookup.json'),
  read('../../src/data/listedFormulaSources.json'),read('../../src/data/catalogRecommendationApprovals.json')]);
 const listings=qualificationListings(base,expansion,retail,sources);
 const main=structuredClone(published);
 const expected={'lookup:bioderma:1329':['precautions'],'lookup:fation:1022':['precautions','routineFormat']};
 const ids=Object.keys(batch).sort(); assert.deepEqual(ids,Object.keys(expected).sort());
 for(const id of ids){assert.deepEqual(Object.keys(batch[id].facts).sort(),expected[id]); for(const [k,v] of Object.entries(batch[id].facts)){assert.deepEqual(published[id].facts[k],v);delete main[id].facts[k];}}
 const args={main,formulas,listings,fingerprint,batches:[{name:'20261209-2050-rinse-leaveon-precautions.json',rows:batch}]};
 for(const id of ids)assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
 const preserved=JSON.stringify([main,formulas,approvals]);
 const merged=reconcileBatches(args);
 assert.deepEqual(merged.blocked,[]);assert.deepEqual(merged.added,[]);assert.deepEqual(merged.updated.sort(),ids);assert.equal(merged.addedFacts.length,3);assert.deepEqual(merged.evidence,published);assert.equal(merged.approvalEffect,'none');
 for(const id of ids)for(const [k,v] of Object.entries(batch[id].facts))assert.deepEqual(merged.evidence[id].facts[k],v);
 for(const [id,e] of Object.entries(main)){for(const [k,v] of Object.entries(e.facts))assert.deepEqual(merged.evidence[id].facts[k],v);assert.deepEqual(merged.evidence[id].observations,e.observations);}
 const replay=reconcileBatches({...args,main:merged.evidence});assert.deepEqual(replay.evidence,merged.evidence);assert.deepEqual(replay.added,[]);assert.deepEqual(replay.updated,[]);
 const before=evaluateBatch({listings,formulas,approvals,evidenceById:main,scopeCheck}),after=evaluateBatch({listings,formulas,approvals,evidenceById:merged.evidence,scopeCheck});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 for(const id of ids){const row=after.find(x=>x.lookupId===id);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);}
 assert.equal(JSON.stringify([main,formulas,approvals]),preserved);
 console.log('RINSE_LEAVEON_SERIAL '+JSON.stringify({addedFacts:merged.addedFacts,targets:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,gaps:x.gaps,status:x.status}))}));
});


test('20261210 serial Manyo format and precaution facts preserve all records and holds', async () => {
 const {readFile}=await import('node:fs/promises');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {createRequire}=await import('node:module');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,batch,formulas,expansion,base,retail,sources,approvals]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('./evidence-batches/20261210-0250-manyo-routine-precautions.json'),
 read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/routineLookupExpansion.json'),
 read('../../src/data/routineLookupProducts.json'),read('../../src/data/retailRoutineLookup.json'),
 read('../../src/data/listedFormulaSources.json'),read('../../src/data/catalogRecommendationApprovals.json')]);
 const listings=qualificationListings(base,expansion,retail,sources);
 const ids=['lookup:manyo:1867','lookup:manyo:1906'];
 assert.deepEqual(Object.keys(batch).sort(),ids);
 const main=structuredClone(published);
 for(const id of ids)for(const [k,v] of Object.entries(batch[id].facts)){assert.deepEqual(published[id].facts[k],v);delete main[id].facts[k];}
 const snapshot=structuredClone({main,formulas,approvals,published});
 for(const id of ids){
  assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
  assert.deepEqual(Object.keys(batch[id].facts).sort(),['precautions','routineFormat']);
 }
 const args={main,formulas,listings,fingerprint,batches:[{name:'20261210-0250-manyo-routine-precautions.json',rows:batch}]};
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,[]);assert.deepEqual(result.updated.sort(),ids);assert.equal(result.addedFacts.length,4);assert.deepEqual(result.evidence,published);
 for(const id of ids)for(const [k,v] of Object.entries(batch[id].facts))assert.deepEqual(result.evidence[id].facts[k],v);
 for(const [id,e] of Object.entries(main)){for(const [k,v] of Object.entries(e.facts))assert.deepEqual(result.evidence[id].facts[k],v);assert.deepEqual(result.evidence[id].observations,e.observations);}
 const repeat=reconcileBatches({...args,main:result.evidence});assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.evidence,result.evidence);
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(result.evidence);
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 for(const id of ids){const row=after.find(x=>x.lookupId===id);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);}
 assert.equal(result.approvalEffect,'none');assert.deepEqual({main,formulas,approvals,published},snapshot);
 console.log('MANYO_STRUCTURED_FOUR '+JSON.stringify({addedFacts:result.addedFacts,targets:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,gaps:x.gaps,status:x.status}))}));
});

test('20261210 toner precaution and Avene target add only reviewed fields and preserve holds', async () => {
 const {readFile}=await import('node:fs/promises');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {holisticReview}=await import('./holisticReview.mjs');
 const {createRequire}=await import('node:module');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,batch,formulas,expansion,base,retail,sources,approvals]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('./evidence-batches/20261210-0450-toner-avene.json'),
 read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/routineLookupExpansion.json'),
 read('../../src/data/routineLookupProducts.json'),read('../../src/data/retailRoutineLookup.json'),
 read('../../src/data/listedFormulaSources.json'),read('../../src/data/catalogRecommendationApprovals.json')]);
 const listings=qualificationListings(base,expansion,retail,sources),ids=Object.keys(batch).sort();
 const expected={'lookup:bioderma:1398':['precautions'],'lookup:avene:3282770146394':['skinTarget']};
 assert.deepEqual(ids,Object.keys(expected).sort());
 for(const id of ids){assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));assert.deepEqual(Object.keys(batch[id].facts),expected[id]);}
 const main=structuredClone(published);
 for(const id of ids)for(const [k,v] of Object.entries(batch[id].facts)){assert.deepEqual(published[id].facts[k],v);delete main[id].facts[k];}
 const snapshot=structuredClone({main,formulas,approvals,published});
 const args={main,formulas,listings,fingerprint,batches:[{name:'20261210-0450-toner-avene.json',rows:batch}]};
 const merged=reconcileBatches(args);
 assert.deepEqual(merged.blocked,[]);assert.deepEqual(merged.added,[]);assert.deepEqual(merged.updated.sort(),ids);assert.equal(merged.addedFacts.length,2);assert.deepEqual(merged.evidence,published);
 for(const [id,e] of Object.entries(main)){for(const [k,v] of Object.entries(e.facts))assert.deepEqual(merged.evidence[id].facts[k],v);assert.deepEqual(merged.evidence[id].observations,e.observations);}
 for(const id of ids)for(const [k,v] of Object.entries(batch[id].facts))assert.deepEqual(merged.evidence[id].facts[k],v);
 const repeat=reconcileBatches({...args,main:merged.evidence});assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.evidence,merged.evidence);
 const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluate(main),after=evaluate(merged.evidence);
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 for(const id of ids){const row=after.find(x=>x.lookupId===id);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);}
 const id='lookup:avene:3282770146394',e=merged.evidence[id],f=formulas[id],listing=listings.products.find(x=>x.id===id);
 const result=holisticReview({lookupId:id,listing,formula:f,hash:fingerprint(f),evidence:e,get:k=>e.facts[k]});
 assert.ok(result.gaps.includes('individual_caution_review'));assert.equal(result.draft,undefined);
 assert.deepEqual({main,formulas,approvals,published},snapshot);
 console.log('TONER_AVENE_STRUCTURED '+JSON.stringify({addedFacts:merged.addedFacts,targets:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps}))}));
});

test('20261210 serial Fation toner precaution preserves all prior records and hold', async () => {
 const {readFile}=await import('node:fs/promises');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {createRequire}=await import('node:module');
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,batch,formulas,expansion,base,retail,sources,approvals]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('./evidence-batches/20261210-0650-fation-toner.json'),
 read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/routineLookupExpansion.json'),
 read('../../src/data/routineLookupProducts.json'),read('../../src/data/retailRoutineLookup.json'),
 read('../../src/data/listedFormulaSources.json'),read('../../src/data/catalogRecommendationApprovals.json')]);
 const id='lookup:fation:1021',listings=qualificationListings(base,expansion,retail,sources);
 assert.deepEqual(Object.keys(batch),[id]);assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
 assert.deepEqual(Object.keys(batch[id].facts),['precautions']);
 assert.deepEqual(batch[id].observations,published[id].observations);
 assert.deepEqual(published[id].facts.precautions,batch[id].facts.precautions);
 const main=structuredClone(published);delete main[id].facts.precautions;
 const snapshot=structuredClone({main,formulas,approvals,published});
 const args={main,formulas,listings,fingerprint,batches:[{name:'20261210-0650-fation-toner.json',rows:batch}]};
 const merged=reconcileBatches(args);
 assert.deepEqual(merged.blocked,[]);assert.deepEqual(merged.added,[]);assert.deepEqual(merged.updated,[id]);
 assert.deepEqual(merged.addedFacts,[{id,field:'precautions'}]);assert.deepEqual(merged.evidence,published);
 assert.equal(merged.approvalEffect,'none');
 for(const [k,v] of Object.entries(main)){if(k!==id)assert.deepEqual(merged.evidence[k],v);else {for(const [field,fact] of Object.entries(v.facts))assert.deepEqual(merged.evidence[k].facts[field],fact);assert.deepEqual(merged.evidence[k].observations,v.observations);}}
 const repeat=reconcileBatches({...args,main:merged.evidence});assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.evidence,published);
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(merged.evidence);
 assert.deepEqual(before.filter(x=>x.lookupId!==id),after.filter(x=>x.lookupId!==id));
 const row=after.find(x=>x.lookupId===id);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);
 assert.deepEqual({main,formulas,approvals,published},snapshot);
 console.log('FATION_TONER_SERIAL '+JSON.stringify({addedFacts:merged.addedFacts,status:row.status,gaps:row.gaps}));
});

test('20261210 serial NDP and Numbuzin evidence preserves earlier rows and holds', async () => {
 const {readFile}=await import('node:fs/promises');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const {createRequire}=await import('node:module');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,batch,formulas,approvals,base,expansion,retail,sources]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('./evidence-batches/20261210-0850-ndp-numbuzin.json'),
 read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/catalogRecommendationApprovals.json'),
 read('../../src/data/routineLookupProducts.json'),read('../../src/data/routineLookupExpansion.json'),
 read('../../src/data/retailRoutineLookup.json'),read('../../src/data/listedFormulaSources.json')]);
 const ids=['listed:0bdc31b93c8dd5863ac95fb7','lookup:numbuzin:183'],listings=qualificationListings(base,expansion,retail,sources);
 assert.deepEqual(Object.keys(batch).sort(),ids);
 assert.deepEqual(Object.keys(batch[ids[0]].facts).sort(),['precautions','useDirections']);
 assert.deepEqual(Object.keys(batch[ids[1]].facts),['precautions']);
 for(const id of ids)assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
 const main=structuredClone(published);delete main[ids[0]];delete main[ids[1]].facts.precautions;
 const snapshot=structuredClone({main,published,formulas,approvals});
 const args={main,formulas,listings,fingerprint,batches:[{name:'20261210-0850-ndp-numbuzin.json',rows:batch}]};
 const result=reconcileBatches(args);
 assert.deepEqual(result.blocked,[]);assert.deepEqual(result.added,[ids[0]]);assert.deepEqual(result.updated,[ids[1]]);
 assert.deepEqual(result.addedFacts,[{id:ids[1],field:'precautions'}]);assert.equal(result.approvalEffect,'none');
 assert.deepEqual(result.evidence,published);
 for(const [id,old] of Object.entries(main)){if(id!==ids[1])assert.deepEqual(result.evidence[id],old);else{assert.deepEqual(result.evidence[id].observations,old.observations);for(const [k,v] of Object.entries(old.facts))assert.deepEqual(result.evidence[id].facts[k],v);}}
 const repeated=reconcileBatches({...args,main:result.evidence});assert.deepEqual(repeated.blocked,[]);assert.deepEqual(repeated.added,[]);assert.deepEqual(repeated.updated,[]);assert.deepEqual(repeated.evidence,published);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const run=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=run(main),after=run(result.evidence);
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 for(const id of ids){const row=after.find(x=>x.lookupId===id);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);}
 assert.deepEqual({main,published,formulas,approvals},snapshot);
 console.log('NDP_NUMBUZIN_SERIAL '+JSON.stringify({added:result.added,addedFacts:result.addedFacts,targets:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps}))}));
});

test('functional four-state parser and linked research records',async()=>{
 const {createRequire}=await import('node:module');const require=createRequire(import.meta.url);
 const F=require('../../src/utils/qualificationFunctionalReview.js'),records=require('../../src/data/qualificationFunctionalReviewRecords.json');
 const id='lookup:fixture',hash='fixture-hash';
 const run=(label)=>F.classifyFunctional({id,hash,evidence:{lookupId:id,formulaHash:hash,observations:{functionalLabel:label}}});
 for(const [label,status] of [
 ['해당없음','not_applicable'],['해당사항 없음','not_applicable'],['기능성 해당사항 없음','not_applicable'],['기능성 해당 사항 없음','not_applicable'],['기능성 화장품 심사 해당없음 표시','not_applicable'],['기능성 심사/보고 N 표시','not_applicable'],['기능성화장품심사필유무 무','not_applicable'],['기능성 화장품 심사(또는 보고)를 필함 / N','not_applicable'],['기능성 표시 미확인','unknown'],['미백 기능성 미확인','unknown'],['미백 기능성 해당 없음','unknown'],['','unknown'],
 ['공식 상품정보고시: 미백기능성; 객관적 효과 크기 미확인','confirmed'],['미백·주름개선 기능성 표시','confirmed'],['미백·주름개선 기능성 표시; 효과 크기 미확인','confirmed'],['주름개선 및 미백기능성 표시; 효과 수치 미확인','confirmed'],['미백·주름개선·자외선차단 표시','confirmed'],['미백 기능성 표시','confirmed'],['미백·주름개선','confirmed'],['미백 기능성 표시; 정량 효능 결과 아님','confirmed'],['기능성 심사 또는 보고 표시; 세부 기능 및 정량 효능 미확인','confirmed'],['기능성 심사 또는 보고 표시; 공식 분류 주름/탄력. 구체적 기능 및 효과 크기 미확인.','confirmed'],['용기 주름개선 표시 주장, 기능성 보고서 원본 확인 중이라는 제조사 설명. 정식 기능성 증빙과 분리.','confirmed'],['미백 및 주름개선 이중 기능성 표시','confirmed'],['공식 표시: 미백/주름개선 2중 기능성. 효능 크기 및 내약성 실측 아님.','confirmed'],['미백·주름개선 이중 기능성 / 고시 해당 없음','source_conflict'],['미백 기능성; 해당 없음','source_conflict'],['기능성 심사 또는 보고 표시; 해당 사항 없음','source_conflict']
 ])assert.equal(run(label).status,status,label);
 const avca=records['lookup:avca:236'],arg={id:avca.lookupId,hash:avca.formulaHash,reviewRecord:avca};
 assert.equal(F.classifyFunctional(arg).status,'unknown');assert.equal(F.functionalGap(F.classifyFunctional(arg)),'functional_identity_review_pending');
 const reviewed={...avca,status:'reviewed_conflict_signal_only',identityReviewed:true};
 assert.equal(F.classifyFunctional({...arg,reviewRecord:reviewed}).status,'source_conflict');
 for(const x of [{...arg,id:'other'},{...arg,hash:'old'}]){assert.equal(F.classifyFunctional(x).status,'unknown');assert.equal(F.functionalGap(F.classifyFunctional(x)),null);}
 assert.equal(F.functionalGap({status:'confirmed'},{isSun:true}),null);
 assert.equal(F.functionalGap({status:'source_conflict'},{isSun:true}),'functional_source_conflict_review');
 for(const x of ['코직애씨드','바쿠치올','Bakuchiol (100ppm)'])assert.equal(F.additionalActiveReview([x]),true);
 for(const x of ['나이아신아마이드','아데노신','글리세린','코직애씨드유도체'])assert.equal(F.additionalActiveReview([x]),false);
});

test('functional four-state full-catalog baseline comparison and AVCA identity lock',async()=>{
 const {evaluateBatch:baseline}=await import('./evaluate.baseline.fixture.mjs');
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const require=createRequire(import.meta.url);
 const scopeCheck=require('../../src/utils/getAdultFacialScopeIssue.js');
 const functional=require('../../src/utils/qualificationFunctionalReview.js');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [evidenceById,formulas,approvals,base,expansion,retail,sources,records]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/catalogRecommendationApprovals.json'),read('../../src/data/routineLookupProducts.json'),read('../../src/data/routineLookupExpansion.json'),read('../../src/data/retailRoutineLookup.json'),read('../../src/data/listedFormulaSources.json'),read('../../src/data/qualificationFunctionalReviewRecords.json')]);
 const args={listings:qualificationListings(base,expansion,retail,sources),formulas,approvals,evidenceById,scopeCheck},snapshot=structuredClone({...args,scopeCheck:null});
 const before=baseline(args),after=evaluateBatch({...args,allowUnknownTexture:false});
 assert.equal(before.length,Object.keys(formulas).length);assert.equal(after.length,before.length);
 const changes=[];
 for(let i=0;i<before.length;i++){
  const b=before[i],z=after[i],id=b.lookupId;assert.equal(z.lookupId,id);
  const record=records[id],f=formulas[id],review=functional.classifyFunctional({id,hash:fingerprint(f),evidence:evidenceById[id],reviewRecord:record});
  const gap=functional.functionalGap(review,{isSun:f.category==='sunscreen'});
  // The historical baseline required a size even for an otherwise exact identity.
  // The approved daily policy distinguishes a missing size from a conflicting size,
  // but the strict/scored evaluator must still hold and emit no draft.
  const listing=args.listings.products.find(p=>p.id===id);
  const missingOnly=listing&&(!listing.volume||!f.volume)&&listing.id===id&&listing.name===f.name&&
    listing.category===f.category&&listing.officialUrl===f.sourceUrl&&
    /^https:\/\//.test(f.sourceUrl)&&Number.isFinite(Date.parse(f.checkedAt))&&
    Array.isArray(f.ingredients)&&f.ingredients.length&&f.ingredients.every(x=>typeof x==='string'&&x.trim());
  if(missingOnly&&b.status==='hold'&&b.gaps.length===1&&b.gaps[0]==='formula_identity_mismatch'&&!gap&&!functional.additionalActiveReview(f.ingredients)){
    assert.deepEqual(z,{...b,formulaHash:fingerprint(f),gaps:['strict_volume_unverified']},id);
    assert.equal(z.draft,undefined,id);
  } else if(!gap&&!functional.additionalActiveReview(f.ingredients))assert.deepEqual(z,b,id);
  if(b.status==='existing_reviewed'||b.status==='excluded')assert.equal(z.status,b.status,id);
  if(gap&&z.status!=='existing_reviewed'&&z.status!=='excluded'&&z.formulaHash)assert.equal(z.status,'hold',id);
  if(b.status!==z.status||JSON.stringify(b.gaps)!==JSON.stringify(z.gaps))changes.push({id,before:b.status,after:z.status,beforeGaps:b.gaps,afterGaps:z.gaps});
 }
 const id='lookup:avca:236';assert.equal(formulas[id].ingredients.length,31);assert.equal(fingerprint(formulas[id]),records[id].formulaHash);
 assert.equal(after.find(x=>x.lookupId===id).status,'hold');assert.ok(after.find(x=>x.lookupId===id).gaps.includes('functional_identity_review_pending'));
 assert.equal(functional.classifyFunctional({id,hash:records[id].formulaHash,reviewRecord:{...records[id],status:'reviewed_conflict_signal_only',identityReviewed:true}}).status,'source_conflict');
 assert.deepEqual({...args,scopeCheck:null},snapshot);
 const counts=rows=>rows.reduce((a,x)=>(a[x.status]=(a[x.status]??0)+1,a),{});
 console.log('FUNCTIONAL_FULL_COMPARISON '+JSON.stringify({before:counts(before),after:counts(after),changes}));
});


test('VDL and Suiskin independent reviewed facts integrate without approval changes',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {mergeEvidence}=await import('./mergeEvidence.mjs');
 const {qualificationListings:buildListings}=await import('./qualificationListings.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const [published,formulas,approvals,base,expansion,retail,sources,b1,b2]=await Promise.all([
 read('../../src/data/catalogQualificationEvidence.json'),read('../../src/data/verifiedRoutineFormulas.json'),read('../../src/data/catalogRecommendationApprovals.json'),read('../../src/data/routineLookupProducts.json'),read('../../src/data/routineLookupExpansion.json'),read('../../src/data/retailRoutineLookup.json'),read('../../src/data/listedFormulaSources.json'),read('./evidence-batches/20261210-2053-vdl-cleansing-oil.json'),read('./evidence-batches/20261210-2155-suiskin-lotion-role.json')]);
 const ids=['listed:c3e1a5db48d605d22f78a44','listed:cc745f54161376ec7e4d8b8a'];
 const original=structuredClone(published);for(const id of ids)delete original[id];
 const listings=buildListings(base,expansion,retail,sources);
 const snapshot=structuredClone({published,original,formulas,approvals});
 const args={main:original,batches:[b1,b2],formulas,listings,fingerprint};
 const result=mergeEvidence(args);
 assert.deepEqual(result.added,ids);assert.deepEqual(result.updated,[]);assert.equal(result.approvalEffect,'none');
 assert.deepEqual(result.evidence,published);assert.equal(ids.reduce((n,id)=>n+Object.keys(published[id].facts).length,0),5);
 const repeat=mergeEvidence({...args,main:result.evidence});assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.duplicates,ids);assert.deepEqual(repeat.evidence,published);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const evaluateAll=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
 const before=evaluateAll(original),after=evaluateAll(result.evidence);
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 for(const id of ids){const row=after.find(x=>x.lookupId===id);assert.equal(row.status,'hold');assert.equal(row.draft,undefined);}
 assert.deepEqual({published,original,formulas,approvals},snapshot);
 console.log('VDL_SUISKIN_SERIAL '+JSON.stringify({added:result.added,targets:after.filter(x=>ids.includes(x.lookupId)).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps})),approvalEffect:result.approvalEffect}));
});

test('exact LHA caution routes strict candidates to review without treating UV filter esters as LHA',()=>{
 const id='lookup:test:lha', url='https://example.com/product/lha';
 const make=(active)=>{
  const f={name:'Synthetic foam cleanser',category:'cleanser',volume:'250ml',sourceUrl:url,checkedAt:'2026-12-11T00:00:00Z',ingredients:['정제수','글리세린','포타슘코코일글리시네이트',active]};
  const l={id,name:f.name,category:f.category,volume:f.volume,officialUrl:url,brand:'Synthetic'};
  const values={facialUse:'face',useDirections:'Synthetic directions: 물로 헹굽니다.',texture:'medium',tolerabilityReview:'general_use_no_unresolved_signal',role:'cleansing',fitBand:'normal_rinse',rinseComfort:'reviewed_for_normal_rinse'};
  const fs=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,quote:'Synthetic test only',sourceUrl:url,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt:'2026-12-11'}]));
  return {lookupId:id,listing:l,formula:f,evidence:{lookupId:id,formulaHash:fingerprint(f),facts:fs}};
 };
 for(const active of ['카프릴로일살리실릭애씨드(1,000ppm)','카프릴로일살리실산','CAPRYLOYL SALICYLIC ACID']){
  const x=make(active), held=evaluate(x);
  assert.equal(held.status,'hold');assert.ok(held.gaps.includes('ingredient_caution_review'));assert.equal(held.draft,undefined);
 }
 for(const active of ['부틸옥틸살리실레이트','에칠헥실살리실레이트','ETHYLHEXYL SALICYLATE','판테놀']){
  assert.equal(evaluate(make(active)).status,'ready_for_integration');
 }
});

test('actual Sidmool LHA reviewed formula remains held; isolate whole catalog routing delta without modifying data',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const require=createRequire(import.meta.url), functional=require('../../src/utils/qualificationFunctionalReview.js');
 const read=async name=>JSON.parse(await readFile(new URL('../../src/data/'+name+'.json',import.meta.url),'utf8'));
 const [base,expansion,retail,sources,formulas,approvals,evidenceById]=await Promise.all(['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence'].map(read));
 const listings=qualificationListings(base,expansion,retail,sources), scopeCheck=require('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,evidenceById,scopeCheck};
 const snapshot=structuredClone({formulas,approvals,evidenceById});
 const original=functional.additionalActiveReview;
 const exactLHA=/^(?:카프릴로일살리실릭애씨드|카프릴로일살리실산|capryloyl salicylic acid)$/iu;
 const isLHA=s=>exactLHA.test(String(s).normalize('NFKC').trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,''));
 let before;
 try {functional.additionalActiveReview=ingredients=>original(ingredients.filter(x=>!isLHA(x)));before=evaluateBatch(args);}
 finally {functional.additionalActiveReview=original;}
 const after=evaluateBatch(args), id='listed:1ab798e8eac04f618ec91e17';
 assert.ok(formulas[id].ingredients.some(isLHA));
 const item=after.find(x=>x.lookupId===id);assert.equal(item.status,'hold');assert.ok(item.gaps.includes('ingredient_caution_review'));
 const affected=Object.keys(formulas).filter(id=>formulas[id].ingredients.some(isLHA));
 assert.deepEqual(after.filter(x=>!affected.includes(x.lookupId)),before.filter(x=>!affected.includes(x.lookupId)));
 assert.deepEqual({formulas,approvals,evidenceById},snapshot);
 const counts=rows=>rows.reduce((a,x)=>(a[x.status]=(a[x.status]??0)+1,a),{});
 console.log('LHA_CAUTION_COMPARISON '+JSON.stringify({before:counts(before),after:counts(after),affected,changed:after.filter((x,i)=>JSON.stringify(x)!==JSON.stringify(before[i])).map(x=>({id:x.lookupId,status:x.status,gaps:x.gaps}))}));
});

test('new target-limited policy is the only allowed actual whole-catalog routing change',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const read=async n=>JSON.parse(await readFile(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
 const [base,expansion,retail,sources,formulas,approvals,evidenceById,alternateEvidenceById]=await Promise.all(['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(read));
 const listings=qualificationListings(base,expansion,retail,sources),scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck};
 const before=evaluateBatch({...args,allowUnknownTexture:false}),after=evaluateBatch(args),changes=[];
 assert.equal(before.length,after.length);
 for(let i=0;i<after.length;i++){
  const b=before[i],z=after[i];assert.equal(b.lookupId,z.lookupId);
  if(z.draft?.recommendationScope!=='ordinary_target_limited'){assert.deepEqual(z,b,z.lookupId);continue;}
  assert.equal(b.status,'hold');assert.equal(z.status,'ready_for_integration');assert.equal(z.draft.texture,null);assert.equal(z.draft.sensitivitySafe,false);
  assert.ok(['dry','normal','normal_dry'].includes(z.draft.reviewedSkinTarget));
  assert.equal(z.draft.catalogAudit.internalAssessment.measuredTolerability,false);
  assert.ok(!approvals.some(p=>p.lookupId===z.lookupId));
  changes.push({lookupId:z.lookupId,before:b.status,after:z.status,target:z.draft.reviewedSkinTarget});
 }
 console.log('ORDINARY_TARGET_CATALOG_ROUTING '+JSON.stringify({total:after.length,changes,approvalEffect:'none'}));
});

import './recheckLegacyHolds.test.mjs';
import './internalCompositionComparison.test.mjs';

// Compare complete evaluator output; only optional descriptive metadata may differ.
test('cleanser usage opt-in preserves every catalog decision and draft',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const read=async p=>JSON.parse(await readFile(new URL('../../src/data/'+p,import.meta.url),'utf8'));
 const [evidenceById,formulas,approvals,base,expansion,retail,sources]=await Promise.all(['catalogQualificationEvidence.json','verifiedRoutineFormulas.json','catalogRecommendationApprovals.json','routineLookupProducts.json','routineLookupExpansion.json','retailRoutineLookup.json','listedFormulaSources.json'].map(read));
 const args={listings:qualificationListings(base,expansion,retail,sources),formulas,approvals,evidenceById,scopeCheck:createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js')};
 const before=evaluateBatch(args),after=evaluateBatch({...args,includeCleanserUsage:true});
 assert.deepEqual(after.map(({cleanserUsageProfile,...row})=>row),before);
 const profiles=after.filter(x=>x.cleanserUsageProfile);
 assert.ok(profiles.length>0);for(const x of profiles){assert.equal(x.cleanserUsageProfile.formulaHash,x.formulaHash);assert.ok(Object.values(x.cleanserUsageProfile.performance).every(v=>v===null));}
 console.log('CLEANSER_EVALUATION_PARITY '+JSON.stringify({total:before.length,profiles:profiles.length,decisionChanges:0}));
});

test('IOPE 52 integrated evidence: native reconciliation, unchanged safety and repeatability', async () => {
  const {readFile}=await import('node:fs/promises');
  const {createRequire}=await import('node:module');
  const {qualificationListings}=await import('./qualificationListings.mjs');
  const {mergeEvidence}=await import('./mergeEvidence.mjs');
  const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
  const data=n=>read('../../src/data/'+n+'.json');
  const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById,batch]=await Promise.all([
    ...['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data),
    read('./evidence-batches/iope52-20261213-1550.json')
  ]);
  const id='listed:9cb2446bfe2bd8c746918b6e';
  assert.deepEqual(Object.keys(batch),[id]);
  assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
  assert.deepEqual(Object.keys(batch[id].facts).sort(),['facialUse','role','useDirections']);
  assert.ok(!approvals.some(p=>p.lookupId===id));
  const evidenceById=structuredClone(actual);delete evidenceById[id];
  const listings=qualificationListings(base,expansion,retail,sources);
  const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
  const original=structuredClone({formulas,approvals,evidenceById,alternateEvidenceById,batch});
  const args={listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck};
  const before=evaluateBatch(args);
  const integrated=mergeEvidence({main:evidenceById,batches:[batch],formulas,listings,fingerprint});
  assert.equal(integrated.approvalEffect,'none');
  assert.deepEqual(integrated.evidence,actual);
  assert.deepEqual(integrated.added,[id]);
  assert.deepEqual(integrated.updated,[]);
  const repeated=mergeEvidence({main:integrated.evidence,batches:[batch],formulas,listings,fingerprint});
  assert.deepEqual(repeated.evidence,integrated.evidence);
  assert.deepEqual(repeated.duplicates,[id]);
  const after=evaluateBatch({...args,evidenceById:integrated.evidence});
  assert.deepEqual(after.filter(x=>x.lookupId!==id),before.filter(x=>x.lookupId!==id));
  const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);
  assert.equal(b.status,'hold');
  assert.equal(a.status,'hold');
  assert.equal(a.draft,undefined);
  assert.equal(a.estimates.hydrationLevel,null);
  assert.equal(a.estimates.sensitivitySafe,false);
  for(const gap of ['adult_face_use_unconfirmed','usage_unconfirmed','official_basic_role_unconfirmed']){
    assert.ok(b.gaps.includes(gap),gap);
    assert.ok(!a.gaps.includes(gap),gap);
  }
  assert.ok(a.gaps.includes('post_rinse_comfort_unconfirmed'));
  assert.deepEqual({formulas,approvals,evidenceById,alternateEvidenceById,batch},original);
  console.log('IOPE52_ACTUAL_INTEGRATION '+JSON.stringify({id,formulaHash:a.formulaHash,total:after.length,before:b.gaps,after:a.gaps,approvalEffect:'none'}));
});


test('APOTHE seven serial evidence rows: native reconciliation and unchanged safety',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById,b1,b2]=await Promise.all([
   ...['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data),
   read('./evidence-batches/apothe-64-57-56-58-20261213-2350.json'),read('./evidence-batches/apothe-55-44-43-20261214-0050.json')
 ]);
 const ids=Object.keys({...b1,...b2}).sort(), evidenceById=structuredClone(actual);
 assert.equal(ids.length,7);
 assert.equal([b1,b2].flatMap(b=>Object.values(b)).reduce((n,x)=>n+Object.keys(x.facts).length,0),17);
 for(const id of ids){
  const row=b1[id]??b2[id];
  assert.equal(row.formulaHash,fingerprint(formulas[id]));
  assert.ok(!approvals.some(p=>p.lookupId===id));assert.ok(!alternateEvidenceById[id]);
  assert.ok(actual[id]);delete evidenceById[id];
 }
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const original=structuredClone({formulas,approvals,evidenceById,alternateEvidenceById,b1,b2});
 const args={listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck};
 const before=evaluateBatch(args);
 const inputs=[{name:'apothe-64-57-56-58-20261213-2350.json',rows:b1},{name:'apothe-55-44-43-20261214-0050.json',rows:b2}];
 const m=reconcileBatches({main:evidenceById,batches:inputs,formulas,listings});
 assert.equal(m.approvalEffect,'none');assert.deepEqual(m.added,ids);assert.deepEqual(m.updated,[]);assert.deepEqual(m.blocked,[]);
 assert.deepEqual(m.evidence,actual);
 const again=reconcileBatches({main:m.evidence,batches:inputs,formulas,listings});
 assert.deepEqual(again.evidence,m.evidence);assert.deepEqual(again.added,[]);assert.deepEqual(again.updated,[]);
 assert.deepEqual(again.blocked,[]);assert.deepEqual(again.skipped.map(x=>x.id),ids);
 const after=evaluateBatch({...args,evidenceById:m.evidence});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const report=ids.map(id=>{
  const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);
  assert.ok(b&&a);assert.equal(b.status,'hold');assert.equal(a.status,'hold');assert.equal(a.draft,undefined);
  assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);
  return {id,formulaHash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status};
 });
 assert.deepEqual({formulas,approvals,evidenceById,alternateEvidenceById,b1,b2},original);
 console.log('APOTHE_SEVEN_SERIAL '+JSON.stringify({total:after.length,report,approvalEffect:'none'}));
});

test('AMPLE:N two integrated official cleanser rows: reconciliation, idempotence and retained safety holds',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById,batch]=await Promise.all([
  ...['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data),
  read('./evidence-batches/amplen-FCXG060500-FCXG060102-20261214-0850.json')
 ]);
 const ids=Object.keys(batch).sort(), previous=structuredClone(actual);
 for(const id of ids){assert.ok(actual[id]);delete previous[id];}
 assert.deepEqual(ids,['listed:461e3f24c6aace7e913c7704','listed:bd9792273af89cb8a267bd25']);
 for(const id of ids){
  assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
  assert.equal(batch[id].observations.sourceUrl,formulas[id].sourceUrl);
  assert.deepEqual(Object.keys(batch[id].facts).sort(),['facialUse','precautions','role','useDirections']);
  assert.ok(!previous[id]&&!alternateEvidenceById[id]&&!approvals.some(p=>p.lookupId===id));
 }
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,evidenceById:previous,alternateEvidenceById,scopeCheck};
 const original=structuredClone({formulas,approvals,actual,alternateEvidenceById,batch});
 const before=evaluateBatch(args);
 const inputs=[{name:'amplen-FCXG060500-FCXG060102-20261214-0850.json',rows:batch}];
 const m=reconcileBatches({main:previous,batches:inputs,formulas,listings});
 assert.equal(m.approvalEffect,'none');assert.deepEqual(m.added,ids);assert.deepEqual(m.updated,[]);assert.deepEqual(m.blocked,[]);
 assert.deepEqual(m.evidence,actual);
 for(const [id,row] of Object.entries(previous))assert.deepEqual(m.evidence[id],row);
 const again=reconcileBatches({main:m.evidence,batches:inputs,formulas,listings});
 assert.deepEqual(again.evidence,m.evidence);assert.deepEqual(again.added,[]);assert.deepEqual(again.updated,[]);assert.deepEqual(again.blocked,[]);
 assert.deepEqual(again.skipped.map(x=>x.id),ids);
 const after=evaluateBatch({...args,evidenceById:m.evidence});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const report=ids.map(id=>{
  const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);
  assert.ok(b&&a);assert.equal(b.status,'hold');assert.equal(a.status,'hold');assert.equal(a.draft,undefined);
  assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);
  for(const gap of ['adult_face_use_unconfirmed','usage_unconfirmed','official_basic_role_unconfirmed'])assert.ok(!a.gaps.includes(gap),gap);
  return {id,formulaHash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status};
 });
 assert.deepEqual({formulas,approvals,actual,alternateEvidenceById,batch},original);
 console.log('AMPLEN_TWO_SERIAL '+JSON.stringify({total:after.length,report,approvalEffect:'none'}));
});

test('Abib 17 serial integration of independently reviewed descriptive evidence: exact hash, actual reconciliation and unchanged safety',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById,batch]=await Promise.all([
 ...['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data),
 read('./evidence-batches/abib17-20261214-1350.json')]);
 const id='listed:8b53a9afe99832d483f4ee81';
 assert.deepEqual(Object.keys(batch),[id]);
 assert.equal(batch[id].formulaHash,fingerprint(formulas[id]));
 assert.equal(batch[id].observations.sourceUrl,formulas[id].sourceUrl);
 assert.deepEqual(Object.keys(batch[id].facts).sort(),['precautions','role','texture']);
 assert.ok(actual[id]&&!alternateEvidenceById[id]&&!approvals.some(p=>p.lookupId===id));
 const previous=structuredClone(actual);delete previous[id];
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,evidenceById:previous,alternateEvidenceById,scopeCheck};
 const original=structuredClone({formulas,approvals,actual,alternateEvidenceById,batch});
 const before=evaluateBatch(args);
 const inputs=[{name:'abib17-20261214-1350.json',rows:batch}];
 const m=reconcileBatches({main:previous,batches:inputs,formulas,listings});
 assert.equal(m.approvalEffect,'none');assert.deepEqual(m.added,[id]);assert.deepEqual(m.updated,[]);assert.deepEqual(m.blocked,[]);
 assert.deepEqual(m.evidence,actual);
 for(const [k,row] of Object.entries(previous))assert.deepEqual(m.evidence[k],row);
 const repeat=reconcileBatches({main:m.evidence,batches:inputs,formulas,listings});
 assert.deepEqual(repeat.evidence,m.evidence);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.blocked,[]);
 assert.deepEqual(repeat.skipped.map(x=>x.id),[id]);
 const after=evaluateBatch({...args,evidenceById:m.evidence});
 assert.deepEqual(after.filter(x=>x.lookupId!==id),before.filter(x=>x.lookupId!==id));
 const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);
 assert.ok(b&&a);assert.equal(b.status,'hold');assert.equal(a.status,'hold');assert.equal(a.draft,undefined);
 assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);
 for(const gap of ['official_basic_role_unconfirmed','texture_fit_unconfirmed'])assert.ok(!a.gaps.includes(gap),gap);
 for(const gap of ['adult_face_use_unconfirmed','usage_unconfirmed','tolerability_review_incomplete'])assert.ok(a.gaps.includes(gap),gap);
 assert.deepEqual({formulas,approvals,actual,alternateEvidenceById,batch},original);
 console.log('ABIB17_SERIAL '+JSON.stringify({total:after.length,id,formulaHash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status,approvalEffect:'none'}));
});


test('Aromatica five serial evidence rows: actual reconciliation, safety, unchanged prior rows and idempotence',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById,b1,b2]=await Promise.all([
 ...['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data),
 read('./evidence-batches/aromatica-2476-2160-20261214-1450.json'),read('./evidence-batches/aromatica-2148-2371-2801-20261214-1650.json')]);
 const ids=["listed:1d3c23a38861c3767aa97fa2","listed:bd9f7ed77d92959182ad41e3","listed:d46ef7a644b5daeba85056c9","listed:e01d85994a14a6006c5b7496","listed:ecb51e4ffc26504c64fb0b8d"];
 const rows={...b1,...b2};
 assert.deepEqual(Object.keys(rows).sort(),ids);
 assert.equal(Object.values(rows).reduce((n,row)=>n+Object.keys(row.facts).length,0),15);
 for(const id of ids){assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));assert.equal(rows[id].observations.sourceUrl,formulas[id].sourceUrl);assert.ok(actual[id]&&!alternateEvidenceById[id]&&!approvals.some(p=>p.lookupId===id));}
 const previous=structuredClone(actual);for(const id of ids)delete previous[id];
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,evidenceById:previous,alternateEvidenceById,scopeCheck};
 const snapshot=structuredClone({formulas,approvals,actual,alternateEvidenceById,b1,b2});
 const before=evaluateBatch(args);
 const batches=[{name:'aromatica-2476-2160-20261214-1450.json',rows:b1},{name:'aromatica-2148-2371-2801-20261214-1650.json',rows:b2}];
 const m=reconcileBatches({main:previous,batches,formulas,listings});
 assert.deepEqual(m.added,ids);assert.deepEqual(m.updated,[]);assert.deepEqual(m.blocked,[]);assert.equal(m.approvalEffect,'none');
 assert.deepEqual(m.evidence,actual);
 for(const [id,row] of Object.entries(previous))assert.deepEqual(m.evidence[id],row);
 const repeat=reconcileBatches({main:m.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.evidence,m.evidence);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.skipped.map(x=>x.id),ids);
 const after=evaluateBatch({...args,evidenceById:m.evidence});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const report=ids.map(id=>{const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);assert.ok(b&&a);assert.equal(b.status,'hold');assert.equal(a.status,'hold');assert.equal(a.draft,undefined);assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);return {id,formulaHash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status};});
 assert.deepEqual({formulas,approvals,actual,alternateEvidenceById,b1,b2},snapshot);
 console.log('AROMATICA_FIVE_SERIAL '+JSON.stringify({total:after.length,report,approvalEffect:'none'}));
});

test('Arencia and Goodal three serial evidence rows: actual reconciliation, idempotence and retained safety',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const names=["arencia116-20261214-2150.json","goodal-5420-5421-20261215-0150.json"];
 const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById,...rows]=await Promise.all([
 ...['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data),
 ...names.map(n=>read('./evidence-batches/'+n))]);
 const ids=["listed:35fcfc0b62cb8e65cbabddb5","listed:bedeb0163b123493e0468052","listed:c97c4dc1ac4ece929f92c8b1"];
 const combined=Object.assign({},...rows);
 assert.deepEqual(Object.keys(combined).sort(),ids);
 assert.equal(Object.values(combined).reduce((n,r)=>n+Object.keys(r.facts).length,0),7);
 const previous=structuredClone(actual);
 for(const id of ids){
  assert.equal(combined[id].formulaHash,fingerprint(formulas[id]));
  assert.equal(combined[id].observations.sourceUrl,formulas[id].sourceUrl);
  assert.ok(actual[id]&&!alternateEvidenceById[id]&&!approvals.some(p=>p.lookupId===id));delete previous[id];
 }
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,evidenceById:previous,alternateEvidenceById,scopeCheck};
 const snapshot=structuredClone({formulas,approvals,actual,alternateEvidenceById,rows});
 const before=evaluateBatch(args);
 const batches=names.map((name,i)=>({name,rows:rows[i]}));
 const m=reconcileBatches({main:previous,batches,formulas,listings});
 assert.deepEqual(m.added,ids);assert.deepEqual(m.updated,[]);assert.deepEqual(m.blocked,[]);assert.equal(m.approvalEffect,'none');
 assert.deepEqual(m.evidence,actual);
 for(const [id,row] of Object.entries(previous))assert.deepEqual(m.evidence[id],row);
 const repeat=reconcileBatches({main:m.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.evidence,m.evidence);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.skipped.map(x=>x.id),ids);
 const after=evaluateBatch({...args,evidenceById:m.evidence});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const report=ids.map(id=>{const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);assert.ok(b&&a);assert.equal(b.status,'hold');assert.equal(a.status,'hold');assert.equal(a.draft,undefined);assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);return {id,formulaHash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status};});
 assert.deepEqual({formulas,approvals,actual,alternateEvidenceById,rows},snapshot);
 console.log('ARENCIA_GOODAL_SERIAL '+JSON.stringify({total:after.length,report,approvalEffect:'none'}));
});

test('Goodal three reviewed partial rows: serial integration, real evaluator and historical main batch audit',async()=>{
 const {readFile,readdir}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const name='goodal-5156-7478-7178-20261215-0550.json';
 const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById,rows]=await Promise.all([
 ...['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data),read('./evidence-batches/'+name)]);
 const ids=["listed:664a5bbeb3648aa85508aa91","listed:c411faa51d37bcf1e5e2e388","listed:dc8b8ff0f503b0788e269dd7"];
 assert.deepEqual(Object.keys(rows).sort(),ids);
 assert.equal(Object.values(rows).reduce((n,r)=>n+Object.keys(r.facts).length,0),7);
 const previous=structuredClone(actual);
 for(const id of ids){
  assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));
  assert.equal(rows[id].observations.sourceUrl,formulas[id].sourceUrl);
  assert.ok(actual[id]&&!alternateEvidenceById[id]&&!approvals.some(p=>p.lookupId===id));delete previous[id];
 }
 // Do not replay or silently overwrite any historical main batch for these IDs.
 const existingNames=(await readdir(new URL('./evidence-batches/',import.meta.url))).filter(n=>n.endsWith('.json')&&n!==name);
 for(const n of existingNames){const prior=await read('./evidence-batches/'+n);for(const id of ids)assert.ok(!Object.hasOwn(prior,id), 'Previously recorded ID '+id+' in '+n);}
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,evidenceById:previous,alternateEvidenceById,scopeCheck};
 const snapshot=structuredClone({formulas,approvals,actual,alternateEvidenceById,rows});
 const before=evaluateBatch(args);
 const batches=[{name,rows}];
 const m=reconcileBatches({main:previous,batches,formulas,listings});
 assert.deepEqual(m.added,ids);assert.deepEqual(m.updated,[]);assert.deepEqual(m.blocked,[]);assert.equal(m.approvalEffect,'none');
 assert.deepEqual(m.evidence,actual);
 for(const [id,row] of Object.entries(previous))assert.deepEqual(m.evidence[id],row);
 const repeat=reconcileBatches({main:m.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.evidence,m.evidence);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.blocked,[]);assert.deepEqual(repeat.skipped.map(x=>x.id),ids);
 const after=evaluateBatch({...args,evidenceById:m.evidence});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const report=ids.map(id=>{const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);assert.ok(b&&a);assert.equal(b.status,'hold');assert.equal(a.status,'hold');assert.equal(a.draft,undefined);assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);return {id,formulaHash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status};});
 assert.deepEqual({formulas,approvals,actual,alternateEvidenceById,rows},snapshot);
 console.log('GOODAL_THREE_SERIAL '+JSON.stringify({total:after.length,historicalMainBatches:existingNames.length,report,approvalEffect:'none'}));
});

test('Seven reviewed December 16 rows: strict serial reconciliation and current catalog evaluation',async()=>{
 const {readFile,readdir}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const names=["graymelin-420-500ml-20261216-0950.json","ofbase-194-20261216-1050.json","ofbase-pdrn189-190-191-20261216-0850.json","wonderbath-513-20261216-1654.json"];
 const ids=["listed:26bbc76190c4d1528ae121e2","listed:63be833e17959ba29bbae9f6","listed:894049aca7f92501fffa9e10","listed:8be9553eae671211f1d98a43","listed:c1e54cca762389abef5fe1e7","listed:cd405caeca03cffbd67fe2ce","listed:cdfaf03b370b882f0d92413b"];
 const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById]=await Promise.all(
 ['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(data));
 const batches=await Promise.all(names.map(async name=>({name,rows:await read('./evidence-batches/'+name)})));
 const rows=Object.assign({},...batches.map(b=>b.rows));
 assert.deepEqual(Object.keys(rows).sort(),ids);
 assert.equal(Object.values(rows).reduce((n,r)=>n+Object.keys(r.facts).length,0),13);
 const previous=structuredClone(actual);
 for(const id of ids){
  assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));
  assert.equal(rows[id].observations.sourceUrl,formulas[id].sourceUrl);
  assert.ok(actual[id]&&!alternateEvidenceById[id]&&!approvals.some(p=>p.lookupId===id));
  delete previous[id];
 }
 const existingNames=(await readdir(new URL('./evidence-batches/',import.meta.url))).filter(n=>n.endsWith('.json')&&!names.includes(n));
 for(const name of existingNames){const prior=await read('./evidence-batches/'+name);for(const id of ids)assert.ok(!Object.hasOwn(prior,id),'Previously recorded ID '+id+' in '+name);}
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,alternateEvidenceById,scopeCheck};
 const snapshot=structuredClone({formulas,approvals,actual,alternateEvidenceById,rows});
 const before=evaluateBatch({...args,evidenceById:previous});
 const merged=reconcileBatches({main:previous,batches,formulas,listings});
 assert.deepEqual(merged.added,ids);assert.deepEqual(merged.updated,[]);assert.deepEqual(merged.blocked,[]);assert.equal(merged.approvalEffect,'none');
 assert.deepEqual(merged.evidence,actual);
 for(const [id,row] of Object.entries(previous))assert.deepEqual(merged.evidence[id],row);
 const repeat=reconcileBatches({main:merged.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.evidence,merged.evidence);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.blocked,[]);
 const after=evaluateBatch({...args,evidenceById:merged.evidence});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const report=ids.map(id=>{const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);assert.ok(b&&a);assert.equal(b.status,'hold');assert.equal(a.status,'hold');assert.equal(a.draft,undefined);assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);return {id,category:formulas[id].category,formulaHash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status};});
 assert.deepEqual({formulas,approvals,actual,alternateEvidenceById,rows},snapshot);
 console.log('DEC16_SEVEN_SERIAL '+JSON.stringify({total:after.length,historicalMainBatches:existingNames.length,report,approvalEffect:'none'}));
});

test('Eight reviewed December 17 rows: strict serial reconciliation and current catalog evaluation',async()=>{
 const {readFile,readdir}=await import('node:fs/promises');
 const {createRequire}=await import('node:module');
 const {qualificationListings}=await import('./qualificationListings.mjs');
 const {reconcileBatches}=await import('./reconcileBatches.mjs');
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
 const data=n=>read('../../src/data/'+n+'.json');
 const names=["yuripibu67-obge904-543-20261217-1150.json","yuripibu85-119-uiq834-20261217-1252.json","wellage1785-1789-20261217-0013.json"];
 const ids=["listed:3e939419099ca5435bc38420","listed:4f26dfd3b33ba8b64c3a4f07","listed:6f51763e793703577259a336","listed:7665f0a43ad06779f3766393","listed:77ea9bfb9f41f9efec8b17a0","listed:ca5b02576eb692158cf96d56","listed:d21eb8d8b6b46cc9deaffa0c","listed:e03084c1667ab31b2b32d5b6"];
 const [base,expansion,retail,sources,formulas,approvals,actual,alternateEvidenceById,registry]=await Promise.all(
  ['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence','basicCareRecommendationApprovals'].map(data));
 const batches=await Promise.all(names.map(async name=>({name,rows:await read('./evidence-batches/'+name)})));
 const rows=Object.assign({},...batches.map(b=>b.rows));
 assert.deepEqual(Object.keys(rows).sort(),ids);
 assert.equal(Object.values(rows).reduce((n,r)=>n+Object.keys(r.facts).length,0),22);
 const previous=structuredClone(actual);
 for(const id of ids){
  assert.equal(rows[id].formulaHash,fingerprint(formulas[id]));
  assert.equal(rows[id].observations.sourceUrl,formulas[id].sourceUrl);
  assert.ok(actual[id]&&!alternateEvidenceById[id]&&!approvals.some(p=>p.lookupId===id));
  // Historical evidence integration does not create strict approvals.
  // Five records in the separately authorized Dec 21 cohort may now be basic only.
  const basicMatches=registry.records.filter(p=>p.lookupId===id||p.id===id);
  if(basicMatches.length){
   const expectedScopes={
    'listed:6f51763e793703577259a336':'general_adult_dry_basic_moisturizing_only',
    'listed:3e939419099ca5435bc38420':'general_adult_daily_formula_moisturizing',
    'listed:77ea9bfb9f41f9efec8b17a0':'general_adult_daily_formula_rinse_off',
    'listed:ca5b02576eb692158cf96d56':'general_adult_daily_formula_toner',
    'listed:d21eb8d8b6b46cc9deaffa0c':'general_adult_daily_formula_serum'
   };
   assert.ok(Object.hasOwn(expectedScopes,id));
   assert.equal(basicMatches.length,1);
   const record=basicMatches[0],formula=formulas[id];
   assert.equal(record.lookupId,id);
   assert.equal(record.formulaHash,fingerprint(formula));
   assert.equal(record.name,formula.name);
   assert.equal(record.volume,formula.volume);
   assert.equal(record.sourceUrl,formula.sourceUrl);
   assert.equal(record.status,'reviewed_basic');
   assert.equal(record.scope,expectedScopes[id]);
   assert.equal(record.hydrationLevel,null);
   assert.equal(record.texture,null);
   assert.equal(record.tolerability,'unconfirmed');
   assert.equal(record.sensitivitySafe,false);
  }
  delete previous[id];
 }
 const otherNames=(await readdir(new URL('./evidence-batches/',import.meta.url))).filter(n=>n.endsWith('.json')&&!names.includes(n));
 for(const name of otherNames){const prior=await read('./evidence-batches/'+name);for(const id of ids)assert.ok(!Object.hasOwn(prior,id),'Previously recorded ID '+id+' in '+name);}
 const listings=qualificationListings(base,expansion,retail,sources);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const args={listings,formulas,approvals,alternateEvidenceById,scopeCheck};
 const snapshot=structuredClone({formulas,approvals,actual,alternateEvidenceById,registry,rows});
 const before=evaluateBatch({...args,evidenceById:previous});
 const merged=reconcileBatches({main:previous,batches,formulas,listings});
 assert.deepEqual(merged.added,ids);assert.deepEqual(merged.updated,[]);assert.deepEqual(merged.blocked,[]);assert.equal(merged.approvalEffect,'none');
 assert.deepEqual(merged.evidence,actual);
 for(const [id,row] of Object.entries(previous))assert.deepEqual(merged.evidence[id],row);
 const repeat=reconcileBatches({main:merged.evidence,batches,formulas,listings});
 assert.deepEqual(repeat.evidence,merged.evidence);assert.deepEqual(repeat.added,[]);assert.deepEqual(repeat.updated,[]);assert.deepEqual(repeat.blocked,[]);
 const after=evaluateBatch({...args,evidenceById:merged.evidence});
 assert.deepEqual(after.filter(x=>!ids.includes(x.lookupId)),before.filter(x=>!ids.includes(x.lookupId)));
 const report=ids.map(id=>{const b=before.find(x=>x.lookupId===id),a=after.find(x=>x.lookupId===id);assert.ok(b&&a);assert.equal(b.status,'hold');if(a.status==='hold'){assert.equal(a.draft,undefined);assert.equal(a.estimates.hydrationLevel,null);assert.equal(a.estimates.sensitivitySafe,false);}return {id,name:formulas[id].name,category:formulas[id].category,formulaHash:a.formulaHash,before:b.gaps,after:a.gaps,status:a.status};});
 assert.deepEqual({formulas,approvals,actual,alternateEvidenceById,registry,rows},snapshot);
 console.log('DEC17_EIGHT_SERIAL '+JSON.stringify({total:after.length,historicalMainBatches:otherNames.length,report,approvalEffect:'none'}));
});

test('all new strict qualification routes respect explicit current conflict and safety flags',()=>{
 const base={...input,evidence};
 assert.equal(evaluate(base).status,'ready_for_integration');
 for(const flagged of [
  {...evidence,unresolvedConflict:true},
  {...evidence,unresolvedVersionConflict:true},
  {...evidence,observations:{unresolvedVersionConflict:true}},
  {...evidence,facts:{...evidence.facts,role:{...facts.role,unresolvedConflict:true}}},
  {...evidence,confirmedSafetyIssue:true},
  {...evidence,observations:{confirmedAdverseReaction:true}},
  {...evidence,observations:{unresolvedSafetySignal:true}},
  {...evidence,observations:{status:'safety_hold'}}
 ]){
  const result=evaluate({...input,evidence:flagged});
  assert.equal(result.status,'hold');
  assert.equal(result.draft,undefined);
  assert.ok(result.gaps.some(x=>['source_conflict_review','explicit_safety_review'].includes(x)));
 }
 // Informational warning alone is not a fabricated confirmed adverse event.
 assert.equal(evaluate({...input,evidence:{...evidence,observations:{cautionSignal:'unmeasured'}}}).status,'ready_for_integration');
});
