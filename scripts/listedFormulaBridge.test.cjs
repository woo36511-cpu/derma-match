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
  const expectedIdentityHolds=new Set([
    'listed:689eb65cb531bb63d20c3bdb',
    'listed:246431013004ed71df61826f',
  ]);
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
test('unmapped merchant and missing size never become ready',()=>{
  const p={...seed[0],id:'listed:aaaaaaaaaaaaaaaaaaaaaaaa',listingUrl:'https://www.coupang.com/vp/products/123'};
  assert.equal(run([p]).rows[0].status,'official_source_needs_review');
  assert.equal(run([{...p,volume:undefined}]).rows[0].status,'exact_volume_needs_review');
});
test('changed size and source invalidate mapping',()=>{for(const patch of [{volume:'999ml'},{listingUrl:'https://www.ableshop.kr/product/goods/view-goods?goodsId=OTHER'}])assert.equal(run([{...seed[0],...patch}]).ready.length,0);});
test('scope and discontinued ID/page block review',()=>{const p=seed[0];for(const d of [[{id:p.id}],[{id:'lookup:old:1',officialUrl:p.listingUrl}]])assert.equal(run([p],[],d).rows[0].status,'excluded');assert.equal(run([p],[],[],sources,()=> 'out of scope').ready.length,0);});
test('existing identity overlap held, no overwrite',()=>{const p=seed[0],old={...p,id:'lookup:missha:1',officialUrl:p.listingUrl};assert.equal(run([p],[old]).rows[0].status,'identity_overlap_needs_review');assert.throws(()=>run([p,p]));assert.throws(()=>run([p],[p]));});
test('duplicate and unsafe sources fail closed',()=>{const p=seed[0];assert.equal(run([p],[],[],{...sources,'listed:aaaaaaaaaaaaaaaaaaaaaaaa':sources[p.id]}).ready.length,0);assert.equal(run([p],[],[],{[p.id]:{...sources[p.id],officialUrl:'http://example.com'}}).ready.length,0);});
test('repeat is deterministic without input mutation',()=>{const before=JSON.stringify(seed);assert.deepEqual(run(),run());assert.equal(JSON.stringify(seed),before);});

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
