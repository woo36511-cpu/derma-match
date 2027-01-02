const {test}=require('node:test');
const assert=require('node:assert/strict');
const {buildListedBridge}=require('../src/utils/listedFormulaBridge.js');
const sources=require('../src/data/listedFormulaSources.json');
const retail=require('../src/data/retailRoutineLookup.json');
const expansion=require('../src/data/routineLookupExpansion.json');
const base=require('../src/data/routineLookupProducts.json');
const scopeCheck=require('../src/utils/getAdultFacialScopeIssue.js');
const seed=Object.keys(sources).map(id=>retail.find(p=>p.id===id));
const run=(r=seed,l=[],d=[],s=sources,scope=scopeCheck)=>buildListedBridge(r,l,d,s,scope);
test('real retail rows preserve IDs; all rows enter inventory',()=>{
  const r=run(retail,[...expansion.products,...base.products],[...(expansion.discontinued??[]),...(base.discontinued??[])]);
  const expectedIdentityHolds=new Set();
  assert.equal(r.rows.length,retail.length);
  for(const p of seed){
    const row=r.rows.find(x=>x.id===p.id);
    assert.ok(row);
    if(expectedIdentityHolds.has(p.id)){
      assert.equal(row.status,'identity_overlap_needs_review');
      assert.equal(r.ready.some(x=>x.id===p.id),false);
      continue;
    }
    const q=r.ready.find(x=>x.id===p.id);
    assert.ok(q);
    assert.equal(q.listingUrl,p.listingUrl);
    assert.equal(q.officialUrl,sources[p.id].officialUrl);
    assert.equal(q.ingredients,undefined);
  }
});
test('a reviewed single-pad count stays exact without rewriting the listed option',()=>{
  const id='listed:b2edcaa1256d698ed2de1537';
  const p=retail.find(row=>row.id===id), s=sources[id];
  const result=run([p],[],[],{[id]:s});
  assert.deepEqual(result.rows.map(row=>row.status),['ready']);
  assert.equal(result.ready[0].id,id);
  assert.equal(result.ready[0].volume,'10매');
});
test('unmapped merchant and missing size never become ready',()=>{
  const p={...seed[0],id:'listed:aaaaaaaaaaaaaaaaaaaaaaaa',listingUrl:'https://www.coupang.com/vp/products/123'};
  assert.equal(run([p]).rows[0].status,'official_source_needs_review');
  assert.equal(run([{...p,volume:undefined}]).rows[0].status,'exact_volume_needs_review');
});
test('an exact reviewed product may omit size without enabling an inferred offer',()=>{
  const id='listed:cedc9a009b53c9fb125ca0e4', p=retail.find(row=>row.id===id), s=sources[id];
  const result=run([p],[],[],{[id]:s});
  assert.deepEqual(result.rows.map(row=>row.status),['ready']);
  assert.equal(result.ready[0].id,id);
  assert.equal(result.ready[0].volume,undefined);
  assert.equal(result.ready[0].officialUrl,s.officialUrl);
  const changed={...s,sourceProductId:'999'};
  assert.equal(run([p],[],[],{[id]:changed}).rows[0].status,'exact_volume_needs_review');
});
test('changed size and source invalidate mapping',()=>{for(const patch of [{volume:'999ml'},{listingUrl:'https://www.ableshop.kr/product/goods/view-goods?goodsId=OTHER'}])assert.equal(run([{...seed[0],...patch}]).ready.length,0);});
test('scope and discontinued ID/page block review',()=>{const p=seed[0];for(const d of [[{id:p.id}],[{id:'lookup:old:1',officialUrl:p.listingUrl}]])assert.equal(run([p],[],d).rows[0].status,'excluded');assert.equal(run([p],[],[],sources,()=> 'out of scope').ready.length,0);});
test('existing identity overlap held, no overwrite',()=>{const p=seed[0],old={...p,id:'lookup:missha:1',officialUrl:p.listingUrl};assert.equal(run([p],[old]).rows[0].status,'identity_overlap_needs_review');assert.throws(()=>run([p,p]));assert.throws(()=>run([p],[p]));});
test('an explicit reviewed catalog formula alias resolves only the exact source page, category, and volume',()=>{
  const id='listed:fb6b5441dc58f8d59e7654be',p=retail.find(row=>row.id===id),s=sources[id];
  const target=expansion.products.find(row=>row.id===s.formulaLookupId);
  const result=run([p],[target],[],{[id]:s});
  assert.deepEqual(result.rows.map(row=>row.status),['ready']);
  assert.equal(result.ready[0].formulaLookupId,target.id);
  for(const changedTarget of [{...target,volume:'999ml'},{...target,category:'serum'},{...target,officialUrl:'https://example.com/product/1/'}]){
    const held=run([p],[changedTarget],[],{[id]:s});
    assert.notEqual(held.rows[0].status,'ready');
    assert.equal(held.ready.length,0);
  }
});
test('an explicit reviewed listed formula alias reuses only the exact domestic source page, category, and volume',()=>{
  const targetId='listed:99eefd5f35e5bc35eae3180f', id='listed:c5cf5aa908dfd2bf055fafdf';
  const target=retail.find(row=>row.id===targetId), p=retail.find(row=>row.id===id);
  const result=run([target,p],[],[],{[targetId]:sources[targetId],[id]:sources[id]});
  assert.deepEqual(result.rows.map(row=>row.status),['ready','ready']);
  assert.equal(result.ready.find(row=>row.id===id).formulaLookupId,targetId);
  for(const changed of [
    {...sources[id],officialUrl:'https://example.com/product/1/'},
    {...sources[id],volume:'999ml'},
    {...sources[id],category:'toner'},
    {...sources[id],formulaLookupId:id},
  ]){
    const held=run([target,p],[],[],{[targetId]:sources[targetId],[id]:changed});
    assert.notEqual(held.rows.find(row=>row.id===id).status,'ready');
    assert.equal(held.ready.some(row=>row.id===id),false);
  }
});
test('listed formula aliases fail closed when their target is missing, chained, or not exact',()=>{
  const targetId='listed:99eefd5f35e5bc35eae3180f', id='listed:c5cf5aa908dfd2bf055fafdf';
  const target=retail.find(row=>row.id===targetId), p=retail.find(row=>row.id===id);
  for(const targetSource of [
    undefined,
    {...sources[targetId],formulaLookupId:'listed:358a24bbf3af56c08945b869'},
    {...sources[targetId],volume:'999ml'},
  ]){
    const registry={[id]:sources[id]};
    if(targetSource)registry[targetId]=targetSource;
    const held=run([target,p],[],[],registry);
    assert.notEqual(held.rows.find(row=>row.id===id).status,'ready');
    assert.equal(held.ready.some(row=>row.id===id),false);
  }
});
test('reviewed rdrd set and singles reuse only the matching 30ml domestic serum formulas',()=>{
  const ids=[
    'listed:3a01fb4d194fe341814b911a',
    'listed:3ec22e8b5c561a158900d497',
    'listed:ce3d2b51b270840093a00a73',
    'listed:7c529294f229101dc2c763bc',
    'listed:4997ad79e8290b790d5a5968',
  ];
  for(const id of ids){
    const p=retail.find(row=>row.id===id),s=sources[id];
    const target=expansion.products.find(row=>row.id===s.formulaLookupId);
    const result=run([p],[target],[],{[id]:s});
    assert.deepEqual(result.rows.map(row=>row.status),['ready']);
    assert.equal(result.ready[0].formulaLookupId,target.id);
    for(const changedTarget of [{...target,volume:'999ml'},{...target,category:'toner'},{...target,officialUrl:'https://example.com/product/1/'}]){
      const held=run([p],[changedTarget],[],{[id]:s});
      assert.notEqual(held.rows[0].status,'ready');
      assert.equal(held.ready.length,0);
    }
  }
});
test('reviewed rdrd set and singles reuse only the matching 95g domestic toner formulas',()=>{
  const ids=[
    'listed:7143a12f381cf986c0e907ea',
    'listed:67aafabc9abeddc87aef6f8b',
    'listed:925f894938a86966e3bf79c8',
    'listed:5d6efdd8d595de57d0d116ed',
    'listed:c7c2dd1c51eecdca29653f23',
  ];
  for(const id of ids){
    const p=retail.find(row=>row.id===id),s=sources[id];
    const target=expansion.products.find(row=>row.id===s.formulaLookupId);
    const result=run([p],[target],[],{[id]:s});
    assert.deepEqual(result.rows.map(row=>row.status),['ready']);
    assert.equal(result.ready[0].formulaLookupId,target.id);
    for(const changedTarget of [{...target,volume:'999g'},{...target,category:'serum'},{...target,officialUrl:'https://example.com/product/1/'}]){
      const held=run([p],[changedTarget],[],{[id]:s});
      assert.notEqual(held.rows[0].status,'ready');
      assert.equal(held.ready.length,0);
    }
  }
});
test('duplicate and unsafe sources fail closed',()=>{const p=seed[0];assert.equal(run([p],[],[],{...sources,'listed:aaaaaaaaaaaaaaaaaaaaaaaa':sources[p.id]}).ready.length,0);assert.equal(run([p],[],[],{[p.id]:{...sources[p.id],officialUrl:'http://example.com'}}).ready.length,0);});
test('repeat is deterministic without input mutation',()=>{const before=JSON.stringify(seed);assert.deepEqual(run(),run());assert.equal(JSON.stringify(seed),before);});

test('Sidmool 77426 connects the domestic 250ml formula without recommendation approval', async () => {
  const id = 'listed:1ab798e8eac04f618ec91e17';
  const listing = retail.find(row => row.id === id);
  const source = sources[id];
  const formulas = require('../src/data/verifiedRoutineFormulas.json');
  const approvals = require('../src/data/catalogRecommendationApprovals.json');
  const qualificationListings = require('../src/utils/qualificationListings.js');
  const { evaluateBatch } = await import('./qualification/evaluate.mjs');
  const bridged = run([listing], [], [], { [id]: source }).ready[0];
  assert.equal(bridged.id, id);
  assert.equal(bridged.listingUrl, listing.listingUrl);
  assert.equal(source.sourceProductId, '77426');
  assert.equal(formulas[id].sourceUrl, bridged.officialUrl);
  assert.equal(formulas[id].volume, '250ml');
  assert.equal(formulas[id].ingredients.length, 16);
  assert.equal(formulas[id].ingredients[8], '카프릴로일살리실릭애씨드(1,000ppm)');
  const listings = qualificationListings(base, expansion, retail, sources);
  const result = evaluateBatch({ listings, formulas, approvals, scopeCheck })
    .find(row => row.lookupId === id);
  assert.ok(result?.formulaHash);
  assert.equal(result.status, 'hold');
  assert.equal(result.gaps.includes('formula_identity_mismatch'), false);
  assert.equal(approvals.some(row => row.lookupId === id), false);
});

test('Bioturm advanced 200ml keeps the exact domestic disclosure under its existing listed ID', async () => {
  const id = 'listed:8aca351193c771355c6a4d89';
  const listing = retail.find(row => row.id === id);
  const source = sources[id];
  const formulas = require('../src/data/verifiedRoutineFormulas.json');
  const approvals = require('../src/data/catalogRecommendationApprovals.json');
  const qualificationListings = require('../src/utils/qualificationListings.js');
  const { evaluateBatch } = await import('./qualification/evaluate.mjs');
  const bridged = run([listing], [], [], { [id]: source }).ready[0];
  assert.equal(bridged.id, id);
  assert.equal(bridged.volume, '200ml');
  assert.equal(source.sourceProductId, 'A000000207641');
  assert.equal(formulas[id].sourceUrl, bridged.officialUrl);
  assert.equal(formulas[id].ingredients.length, 20);
  assert.equal(formulas[id].ingredients[6], '세티아릴알코올');
  assert.equal(formulas[id].ingredients[8], '스쿠알렌');
  const listings = qualificationListings(base, expansion, retail, sources);
  const result = evaluateBatch({ listings, formulas, approvals, scopeCheck })
    .find(row => row.lookupId === id);
  assert.ok(result?.formulaHash);
  assert.equal(result.status, 'hold');
  assert.equal(result.gaps.includes('formula_identity_mismatch'), false);
  assert.equal(approvals.some(row => row.lookupId === id), false);
});

test('reviewed Cicago domestic formulas keep exact listed IDs without recommendation approval', async () => {
  const { evaluateBatch } = await import('./qualification/evaluate.mjs');
  const qualificationListings = require('../src/utils/qualificationListings.js');
  const formulas = require('../src/data/verifiedRoutineFormulas.json');
  const approvals = require('../src/data/catalogRecommendationApprovals.json');
  const listings = qualificationListings(base, expansion, retail, sources);
  const results = evaluateBatch({ listings, formulas, approvals, scopeCheck });
  const reviewed = [
    { id: 'listed:c81809de35ab23eca71327c7', sku: '2428', category: 'cleanser', volume: '200ml', count: 22, last: '리모넨' },
    { id: 'listed:757653ae4564e2dc27c4796a', sku: '2356', category: 'serum', volume: '30ml', count: 28, last: '시트랄' },
  ];
  for (const expected of reviewed) {
    const listing = retail.find(row => row.id === expected.id);
    const bridged = run([listing], [], [], { [expected.id]: sources[expected.id] }).ready[0];
    const formula = formulas[expected.id];
    const result = results.find(row => row.lookupId === expected.id);
    assert.equal(bridged.id, expected.id);
    assert.equal(bridged.category, expected.category);
    assert.equal(bridged.volume, expected.volume);
    assert.equal(sources[expected.id].sourceProductId, expected.sku);
    assert.equal(formula.sourceUrl, listing.listingUrl);
    assert.equal(formula.volume, expected.volume);
    assert.equal(formula.ingredients.length, expected.count);
    assert.equal(formula.ingredients[0], '정제수');
    assert.equal(formula.ingredients.at(-1), expected.last);
    assert.ok(result?.formulaHash);
    assert.equal(result.status, 'hold');
    assert.equal(result.gaps.includes('missing_listing_or_formula'), false);
    assert.equal(result.gaps.includes('formula_identity_mismatch'), false);
    assert.equal(result.draft, undefined);
    assert.equal(approvals.some(row => row.lookupId === expected.id), false);
  }
});

test('reviewed Plantnara domestic formulas keep exact listed IDs without recommendation approval', async () => {
  const { evaluateBatch } = await import('./qualification/evaluate.mjs');
  const qualificationListings = require('../src/utils/qualificationListings.js');
  const formulas = require('../src/data/verifiedRoutineFormulas.json');
  const approvals = require('../src/data/catalogRecommendationApprovals.json');
  const listings = qualificationListings(base, expansion, retail, sources);
  const results = evaluateBatch({ listings, formulas, approvals, scopeCheck });
  const reviewed = [
    { id: 'listed:d58c9e24114dace5a8714ea0', sku: 'A000000216496', category: 'cleanser', volume: '50g', count: 22, first: '옥수수전분', last: '쌀아미노산' },
    { id: 'listed:e2466f5caec94654f89b46ac', sku: 'A000000201011', category: 'moisturizer', volume: '300ml', count: 36, first: '정제수', last: '포타슘하이알루로네이트' },
  ];
  for (const expected of reviewed) {
    const listing = retail.find(row => row.id === expected.id);
    const bridged = run([listing], [], [], { [expected.id]: sources[expected.id] }).ready[0];
    const formula = formulas[expected.id];
    const result = results.find(row => row.lookupId === expected.id);
    assert.equal(bridged.id, expected.id);
    assert.equal(bridged.category, expected.category);
    assert.equal(bridged.volume, expected.volume);
    assert.equal(sources[expected.id].sourceProductId, expected.sku);
    assert.equal(formula.sourceUrl, listing.listingUrl);
    assert.equal(formula.volume, expected.volume);
    assert.equal(formula.ingredients.length, expected.count);
    assert.equal(formula.ingredients[0], expected.first);
    assert.equal(formula.ingredients.at(-1), expected.last);
    assert.ok(result?.formulaHash);
    assert.equal(result.status, 'hold');
    assert.equal(result.gaps.includes('missing_listing_or_formula'), false);
    assert.equal(result.gaps.includes('formula_identity_mismatch'), false);
    assert.equal(result.draft, undefined);
    assert.equal(approvals.some(row => row.lookupId === expected.id), false);
  }
});

test('reviewed SKINFOOD domestic cleanser formulas keep exact listed IDs without recommendation approval', async () => {
  const { evaluateBatch } = await import('./qualification/evaluate.mjs');
  const qualificationListings = require('../src/utils/qualificationListings.js');
  const formulas = require('../src/data/verifiedRoutineFormulas.json');
  const approvals = require('../src/data/catalogRecommendationApprovals.json');
  const listings = qualificationListings(base, expansion, retail, sources);
  const results = evaluateBatch({ listings, formulas, approvals, scopeCheck });
  const reviewed = [
    { id: 'listed:9189b05727a022e0fef622b3', sku: '10323366', volume: '150g', count: 34, first: '정제수', last: '향료' },
    { id: 'listed:6c4537001c2e0ad2917bf8fb', sku: '1463', volume: '150ml', count: 32, first: '정제수', last: '리날룰' },
  ];
  for (const expected of reviewed) {
    const listing = retail.find(row => row.id === expected.id);
    const bridged = run([listing], [], [], { [expected.id]: sources[expected.id] }).ready[0];
    const formula = formulas[expected.id];
    const result = results.find(row => row.lookupId === expected.id);
    assert.equal(bridged.id, expected.id);
    assert.equal(bridged.category, 'cleanser');
    assert.equal(bridged.volume, expected.volume);
    assert.equal(sources[expected.id].sourceProductId, expected.sku);
    assert.equal(formula.sourceUrl, listing.listingUrl);
    assert.equal(formula.volume, expected.volume);
    assert.equal(formula.ingredients.length, expected.count);
    assert.equal(formula.ingredients[0], expected.first);
    assert.equal(formula.ingredients.at(-1), expected.last);
    assert.ok(result?.formulaHash);
    assert.equal(result.status, 'hold');
    assert.equal(result.gaps.includes('missing_listing_or_formula'), false);
    assert.equal(result.gaps.includes('formula_identity_mismatch'), false);
    assert.equal(result.draft, undefined);
    assert.equal(approvals.some(row => row.lookupId === expected.id), false);
  }
});

test('reviewed SKINFOOD emulsion keeps its exact listed ID without recommendation approval', async () => {
  const { evaluateBatch } = await import('./qualification/evaluate.mjs');
  const qualificationListings = require('../src/utils/qualificationListings.js');
  const formulas = require('../src/data/verifiedRoutineFormulas.json');
  const approvals = require('../src/data/catalogRecommendationApprovals.json');
  const listings = qualificationListings(base, expansion, retail, sources);
  const results = evaluateBatch({ listings, formulas, approvals, scopeCheck });
  const reviewed = [
    { id: 'listed:9f1c45cbbe49ffcb62284284', sku: '1531', category: 'moisturizer', volume: '180ml', count: 35, last: '헥실신남알' },
  ];
  for (const expected of reviewed) {
    const listing = retail.find(row => row.id === expected.id);
    const bridged = run([listing], [], [], { [expected.id]: sources[expected.id] }).ready[0];
    const formula = formulas[expected.id];
    const result = results.find(row => row.lookupId === expected.id);
    assert.equal(bridged.id, expected.id);
    assert.equal(bridged.category, expected.category);
    assert.equal(bridged.volume, expected.volume);
    assert.equal(sources[expected.id].sourceProductId, expected.sku);
    assert.equal(formula.sourceUrl, listing.listingUrl);
    assert.equal(formula.volume, expected.volume);
    assert.equal(formula.ingredients.length, expected.count);
    assert.equal(formula.ingredients[0], '정제수');
    assert.equal(formula.ingredients.at(-1), expected.last);
    assert.ok(result?.formulaHash);
    assert.equal(result.status, 'hold');
    assert.equal(result.gaps.includes('missing_listing_or_formula'), false);
    assert.equal(result.gaps.includes('formula_identity_mismatch'), false);
    assert.equal(result.draft, undefined);
    assert.equal(approvals.some(row => row.lookupId === expected.id), false);
  }
});

test('historical variable-length listed IDs remain in the review inventory',()=>{
  for(const length of [20,21,22,24]){
    const id='listed:'+ 'a'.repeat(length), p={...seed[0],id};
    const result=run([p],[],[],{});
    assert.equal(result.rows[0].id,id);
    assert.equal(result.rows[0].status,'official_source_needs_review');
    assert.equal(result.ready.length,0);
  }
  assert.throws(()=>run([{...seed[0],id:'listed:invalid'}]));
});

test('mixed-volume SVR promotion remains held until the selected domestic SKU is explicit',()=>{
  const id='listed:3e37955863a61d04cba4a0c3';
  const result=run(retail,[...expansion.products,...base.products],[...(expansion.discontinued??[]),...(base.discontinued??[])]);
  assert.equal(result.rows.find(row=>row.id===id)?.status,'exact_volume_needs_review');
  assert.equal(result.ready.some(row=>row.id===id),false);
});

// Publication can quarantine precisely these three historical fixtures.
// Assert the live exclusion separately, then replay the original contracts in memory.
const reviewedHolds = new Map([
  ['listed:d84db7c04be7db1a8e42a267', ['identity_fields_mismatch','5a8ce06b589a2b4655783be44f193ceaadb2b8132b5acccc2ae521bd7b6081ea']],
  ['listed:2779877fadfe95df22580931', ['identity_fields_mismatch','a8121500205a27baedfac294db3ef953e1b5b1f61c8f8e95a3ac34e24d9d0515']],
  ['listed:b00adf5ae2a30682015702e6', ['identity_fields_missing_or_unparseable','579cf61ddb52950cf68114847740310f48b9c0c4324eca55ae34a23799b41057']],
]);
function withReviewedFixture(id, live, history, approvals) {
  const [reason, hash] = reviewedHolds.get(id);
  const row = history.products[id];
  assert.equal(approvals.some(p=>p.lookupId===id),false);
  if (Object.hasOwn(live,id)) {
    if (row) assert.equal(row.currentlyActive,true);
    return live;
  }
  assert.equal(history.purpose,'review_only_not_recommendation');
  assert.equal(row?.eligibility,'review_only');
  assert.equal(row.currentlyActive,false);
  const check = row.latestRecheck;
  assert.equal(check.reason,'full_formula_or_identity_unconfirmed');
  assert.equal(check.failureReason,reason);
  assert.equal(check.previousEvidenceHash,hash);
  const saved = row.versions[hash].previousVerified;
  assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(saved)).digest('hex'),hash);
  assert.equal(check.sourceUrl,saved.sourceUrl);
  assert.ok(Date.parse(check.attemptedAt)>Date.parse(saved.checkedAt));
  return {...live,[id]:saved};
}

test('quarantined formulas cannot enter live qualification or lose historical evidence',async()=>{
  const {evaluateBatch}=await import('./qualification/evaluate.mjs');
  const live=require('../src/data/verifiedRoutineFormulas.json');
  const history=require('../src/data/formulaRecheckArchive.json');
  const approvals=require('../src/data/catalogRecommendationApprovals.json');
  const listings=require('../src/utils/qualificationListings.js')(base,expansion,retail,sources);
  const results=evaluateBatch({listings,formulas:live,approvals,scopeCheck});
  for(const id of reviewedHolds.keys()){
    assert.ok(listings.products.some(p=>p.id===id));
    const active=Object.hasOwn(live,id);
    const fixture=withReviewedFixture(id,live,history,approvals);
    assert.equal(results.some(r=>r.lookupId===id),active);
    assert.equal(Object.hasOwn(live,id),active);
    assert.ok(fixture[id]);
    const missing={...live};
    delete missing[id];
    assert.throws(()=>withReviewedFixture(id,missing,{...history,products:{}},approvals));
    assert.throws(()=>withReviewedFixture(id,missing,history,[{lookupId:id}]));
    if(!active){
      const changed=structuredClone(history);
      const row=changed.products[id];
      row.versions[row.latestRecheck.previousEvidenceHash].previousVerified.ingredients.pop();
      assert.throws(()=>withReviewedFixture(id,missing,changed,approvals));
    }
  }
});

test('reviewed VT listed formulas enter qualification under stable listed IDs without recommendation approval',async()=>{
  const {evaluateBatch}=await import('./qualification/evaluate.mjs');
  const qualificationListings=require('../src/utils/qualificationListings.js');
  const approvals=require('../src/data/catalogRecommendationApprovals.json');
  const formulas=withReviewedFixture('listed:d84db7c04be7db1a8e42a267',require('../src/data/verifiedRoutineFormulas.json'),
    require('../src/data/formulaRecheckArchive.json'),approvals);
  const listings=qualificationListings(base,expansion,retail,sources);
  const ids=[
    'listed:d84db7c04be7db1a8e42a267',
    'listed:f1d7dc2f05c6e31fb83f0080',
    'listed:fb6b5441dc58f8d59e7654be',
    'listed:9b218edd9dd18b87c656084e',
    'listed:cae67a67a71e6af10da626bb',
  ];
  const results=evaluateBatch({listings,formulas,approvals,scopeCheck});
  for(const id of ids){
    const row=results.find(candidate=>candidate.lookupId===id);
    assert.ok(row?.formulaHash);
    assert.equal(row.status,'hold');
    assert.equal(row.gaps.includes('missing_listing_or_formula'),false);
    assert.equal(row.gaps.includes('formula_identity_mismatch'),false);
    assert.equal(row.draft,undefined);
    assert.equal(approvals.some(candidate=>candidate.lookupId===id),false);
  }
});

test('current VT and GASH domestic formulas enter qualification without recommendation approval',async()=>{
  const {evaluateBatch}=await import('./qualification/evaluate.mjs');
  const qualificationListings=require('../src/utils/qualificationListings.js');
  const approvals=require('../src/data/catalogRecommendationApprovals.json');
  const formulas=withReviewedFixture('listed:2779877fadfe95df22580931',require('../src/data/verifiedRoutineFormulas.json'),
    require('../src/data/formulaRecheckArchive.json'),approvals);
  const listings=qualificationListings(base,expansion,retail,sources);
  const expected=new Map([
    ['listed:2779877fadfe95df22580931',{volume:'15ml',count:53,first:'정제수',last:'포타슘하이알루로네이트'}],
    ['listed:c9d362e014700a38e8060556',{volume:'210ml',count:41,first:'정제수',last:'폴리글루타믹애씨드'}],
  ]);
  const results=evaluateBatch({listings,formulas,approvals,scopeCheck});
  for(const [id,contract] of expected){
    const retailRow=retail.find(candidate=>candidate.id===id);
    const source=sources[id];
    const formula=formulas[id];
    const bridgeRow=run([retailRow],[],[],{[id]:source}).ready[0];
    const result=results.find(candidate=>candidate.lookupId===id);
    assert.equal(bridgeRow.id,id);
    assert.equal(bridgeRow.volume,contract.volume);
    assert.equal(formula.volume,contract.volume);
    assert.equal(formula.ingredients.length,contract.count);
    assert.equal(formula.ingredients[0],contract.first);
    assert.equal(formula.ingredients.at(-1),contract.last);
    assert.ok(result?.formulaHash);
    assert.equal(result.status,'hold');
    assert.equal(result.gaps.includes('missing_listing_or_formula'),false);
    assert.equal(result.gaps.includes('formula_identity_mismatch'),false);
    assert.equal(result.draft,undefined);
    assert.equal(approvals.some(candidate=>candidate.lookupId===id),false);
  }
});

test('current MISSHA Artemisia formula enters qualification while the conflicting Vita C formula stays unverified',async()=>{
  const {evaluateBatch}=await import('./qualification/evaluate.mjs');
  const qualificationListings=require('../src/utils/qualificationListings.js');
  const formulas=require('../src/data/verifiedRoutineFormulas.json');
  const approvals=require('../src/data/catalogRecommendationApprovals.json');
  const listings=qualificationListings(base,expansion,retail,sources);
  const artemisiaId='listed:3e39481d98077e7122a83abb';
  const vitaCId='listed:c8c2b40573c7b5e98b476bfa';
  const retailRow=retail.find(candidate=>candidate.id===artemisiaId);
  const bridgeRow=run([retailRow],[],[],{[artemisiaId]:sources[artemisiaId]}).ready[0];
  const formula=formulas[artemisiaId];
  const result=evaluateBatch({listings,formulas,approvals,scopeCheck})
    .find(candidate=>candidate.lookupId===artemisiaId);
  assert.equal(bridgeRow.id,artemisiaId);
  assert.equal(bridgeRow.volume,'150ml');
  assert.equal(retailRow.sourceProductId,'BO00112432');
  assert.equal(formula.volume,'150ml');
  assert.equal(formula.ingredients.length,40);
  assert.equal(formula.ingredients[0],'정제수');
  assert.equal(formula.ingredients.at(-1),'리날룰');
  assert.ok(result?.formulaHash);
  assert.equal(result.status,'hold');
  assert.equal(result.gaps.includes('missing_listing_or_formula'),false);
  assert.equal(result.gaps.includes('formula_identity_mismatch'),false);
  assert.equal(result.draft,undefined);
  assert.equal(approvals.some(candidate=>candidate.lookupId===artemisiaId),false);
  assert.equal(formulas[vitaCId],undefined);
  assert.equal(retail.find(candidate=>candidate.id===vitaCId)?.sourceProductId,'BO00084427');
  assert.equal(approvals.some(candidate=>candidate.lookupId===vitaCId),false);
});

test('reviewed MISSHA pore foam and hyalron cream keep their cleanser IDs and recommendation holds', async () => {
  const {evaluateBatch}=await import('./qualification/evaluate.mjs');
  const qualificationListings=require('../src/utils/qualificationListings.js');
  const formulas=require('../src/data/verifiedRoutineFormulas.json');
  const approvals=require('../src/data/catalogRecommendationApprovals.json');
  const listings=qualificationListings(base,expansion,retail,sources);
  const results=evaluateBatch({listings,formulas,approvals,scopeCheck});
  const reviewed=[
    {id:'listed:67fdeea95371d0950a408c5f',sku:'BO00113960',volume:'120ml',ingredientCount:52},
    {id:'listed:d69f5a018b3e5df5fa9a1ea4',sku:'BO00081725',volume:'200ml',ingredientCount:37},
  ];
  for (const {id,sku,volume,ingredientCount} of reviewed) {
    const row=retail.find(candidate=>candidate.id===id);
    const [linked]=run([row],[],[],{[id]:sources[id]}).ready;
    const formula=formulas[id];
    const result=results.find(candidate=>candidate.lookupId===id);
    assert.equal(linked.id,id);
    assert.equal(linked.category,'cleanser');
    assert.equal(linked.volume,volume);
    assert.equal(sources[id].sourceProductId,sku);
    assert.equal(formula.sourceUrl,row.listingUrl);
    assert.equal(formula.volume,volume);
    assert.equal(formula.ingredients.length,ingredientCount);
    assert.equal(result.status,'hold');
    assert.equal(result.gaps.includes('formula_identity_mismatch'),false);
    assert.equal(approvals.some(candidate=>candidate.lookupId===id),false);
  }
});

test('reviewed MISSHA formulas keep exact domestic IDs without recommendation approval', async () => {
  const {evaluateBatch}=await import('./qualification/evaluate.mjs');
  const qualificationListings=require('../src/utils/qualificationListings.js');
  const approvals=require('../src/data/catalogRecommendationApprovals.json');
  const formulas=withReviewedFixture('listed:b00adf5ae2a30682015702e6',require('../src/data/verifiedRoutineFormulas.json'),
    require('../src/data/formulaRecheckArchive.json'),approvals);
  const listings=qualificationListings(base,expansion,retail,sources);
  const results=evaluateBatch({listings,formulas,approvals,scopeCheck});
  const reviewed=[
    {id:'listed:b00adf5ae2a30682015702e6',sku:'BO00112031',category:'toner',volume:'200ml',ingredientCount:48,last:'리날룰'},
    {id:'listed:1d11ff4480bee443637721f3',sku:'BO00112473',category:'serum',volume:'50ml',ingredientCount:44,last:'향료'},
    {id:'listed:110beb90b8263bbb27ab4687',sku:'BO00103054',category:'moisturizer',volume:'40ml',ingredientCount:101,last:'시트랄'},
  ];
  for (const {id,sku,category,volume,ingredientCount,last} of reviewed) {
    const row=retail.find(candidate=>candidate.id===id);
    const [linked]=run([row],[],[],{[id]:sources[id]}).ready;
    const formula=formulas[id];
    const result=results.find(candidate=>candidate.lookupId===id);
    assert.equal(linked.id,id);
    assert.equal(linked.category,category);
    assert.equal(linked.volume,volume);
    assert.equal(sources[id].sourceProductId,sku);
    assert.equal(formula.sourceUrl,row.listingUrl);
    assert.equal(formula.volume,volume);
    assert.equal(formula.ingredients.length,ingredientCount);
    assert.equal(formula.ingredients[0],'정제수');
    assert.equal(formula.ingredients.at(-1),last);
    assert.equal(result.status,'hold');
    assert.equal(result.gaps.includes('formula_identity_mismatch'),false);
    assert.equal(result.draft,undefined);
    assert.equal(approvals.some(candidate=>candidate.lookupId===id),false);
  }
});

test('reviewed rdrd listed formulas enter qualification under stable IDs without recommendation approval',async()=>{
  const {evaluateBatch}=await import('./qualification/evaluate.mjs');
  const qualificationListings=require('../src/utils/qualificationListings.js');
  const formulas=require('../src/data/verifiedRoutineFormulas.json');
  const approvals=require('../src/data/catalogRecommendationApprovals.json');
  const listings=qualificationListings(base,expansion,retail,sources);
  const ids=[
    'listed:3a01fb4d194fe341814b911a',
    'listed:3ec22e8b5c561a158900d497',
    'listed:ce3d2b51b270840093a00a73',
    'listed:7c529294f229101dc2c763bc',
    'listed:4997ad79e8290b790d5a5968',
    'listed:7143a12f381cf986c0e907ea',
    'listed:67aafabc9abeddc87aef6f8b',
    'listed:925f894938a86966e3bf79c8',
    'listed:5d6efdd8d595de57d0d116ed',
    'listed:c7c2dd1c51eecdca29653f23',
  ];
  const results=evaluateBatch({listings,formulas,approvals,scopeCheck});
  for(const id of ids){
    const row=results.find(candidate=>candidate.lookupId===id);
    assert.ok(row?.formulaHash);
    assert.equal(row.status,'hold');
    assert.equal(row.gaps.includes('missing_listing_or_formula'),false);
    assert.equal(row.gaps.includes('formula_identity_mismatch'),false);
    assert.equal(row.draft,undefined);
    assert.equal(approvals.some(candidate=>candidate.lookupId===id),false);
  }
});

test('new discovery cannot shadow active listed formula; conflicts and unrelated rows stay distinct',()=>{
 const {protectedListedDiscoveryKeys,shadowsVerifiedListed}=require('../src/utils/listedFormulaBridge.js');
 const id='listed:1ab798e8eac04f618ec91e17';
 const listing=retail.find(p=>p.id===id);
 const formula=require('../src/data/verifiedRoutineFormulas.json')[id];
 const ready=run([listing],[],[],{[id]:sources[id]}).ready[0];
 assert.ok(ready); assert.ok(formula);
 const keys=protectedListedDiscoveryKeys([listing],[],[],{[id]:sources[id]},{[id]:formula},scopeCheck);
 assert.equal(shadowsVerifiedListed({...ready,id:'lookup:sidmool:77426'},keys),true);
 assert.equal(shadowsVerifiedListed({...ready,id:'lookup:sidmool:77426',officialUrl:'https://www.sidmool.com/shop/shopdetail.html?branduid=77426'},keys),true);
 assert.equal(shadowsVerifiedListed({...ready,id:'lookup:sidmool:99999',name:'다른 세안제',officialUrl:'https://www.sidmool.com/shop/shopdetail.html?branduid=99999'},keys),false);
 const invalid=protectedListedDiscoveryKeys([listing],[],[],{[id]:sources[id]},{[id]:{...formula,sourceUrl:'https://example.org/changed'}},scopeCheck);
 assert.equal(shadowsVerifiedListed(ready,invalid),false);
 const discontinued=protectedListedDiscoveryKeys([listing],[],[{id}],{[id]:sources[id]},{[id]:formula},scopeCheck);
 assert.equal(shadowsVerifiedListed(ready,discontinued),false);
});

test('Nature Republic reviewed SKU reaches strict collector only from exact source when retailer SKU is absent',()=>{
  for(const id of ['listed:c5fbfbab9ee2b2819a452f7d','listed:26dcabf5db4dd8d196f5c1a5','listed:362e13595101911d2e2eb6e0']){
    const p=retail.find(row=>row.id===id), s=sources[id];
    const original=structuredClone(p);
    assert.equal(p.sourceProductId,undefined);
    assert.equal(run([p],[],[],{[id]:s}).ready[0].sourceProductId,s.sourceProductId);
    assert.deepEqual(p,original);
    for(const changed of [{...s,sourceProductId:'999'},{...s,identityReference:'https://www.naturerepublic.com/goods/goods/view?no=999'},{...s,sourceProductId:undefined}]){
      assert.equal(run([p],[],[],{[id]:changed}).ready[0].sourceProductId,undefined);
    }
    assert.equal(run([{...p,sourceProductId:'999'}],[],[],{[id]:s}).ready[0].sourceProductId,'999');
    assert.equal(run([{...p,volume:'999ml'}],[],[],{[id]:s}).ready.length,0);
  }
});
