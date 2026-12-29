const { test } = require('node:test');
const assert = require('node:assert/strict');
const { selectSubset,files } = require('./select-publication-subset.cjs');
const all = {photos:true,search:true,formulas:true};
function fixture() {
  const tree = new Map(), checks=[], preparations=[], logs=[];
  const io = {
    changed:()=>[...tree.keys()],restore:paths=>paths.forEach(p=>tree.delete(p)),
    prepare:(lane,variant)=>{
      assert.equal(tree.size,0);
      preparations.push([lane,variant]);
      for (const p of files[lane]) tree.set(p,lane+'-'+variant);
      return true;
    },
    read:path=>tree.get(path),write:(path,data)=>tree.set(path,data),
    log:line=>logs.push(line),
    validate:lanes=>{
      checks.push(lanes.join('+'));
      assert.deepEqual([...tree.keys()],lanes.flatMap(l=>files[l]));
      return true;
    }
  };
  return {tree,checks,preparations,logs,io};
}
for (let mask=1;mask<=7;mask++) {
  const available=Object.keys(all).filter((_,i)=>mask & (1<<i));
  test('independent inputs: '+available.join('+'),()=>{
    const {io,checks,preparations}=fixture();
    const mode=selectSubset(Object.fromEntries(available.map(x=>[x,true])),io);
    assert.equal(mode,available.join('+'));
    assert.deepEqual(checks,[mode]);
    assert.deepEqual(preparations.map(x=>x[0]),available);
  });
}
for (const broken of Object.keys(all)) {
  test(broken+' partial writes never reach the other proposals',()=>{
    const {io,tree,checks}=fixture();
    const prepare=io.prepare;
    io.prepare=(lane,variant)=>prepare(lane,variant) && lane!==broken;
    const result=selectSubset(all,io);
    assert.deepEqual(checks,[Object.keys(all).filter(l=>l!==broken).join('+')]);
    assert.equal(result,checks[0]);
    for (const path of files[broken]) assert.ok(!tree.has(path));
  });
}
test('search regression retries additions against clean HEAD',()=>{
  const {io,tree}=fixture();
  const prepare=io.prepare;
  io.prepare=(lane,variant)=>prepare(lane,variant) && !(lane==='search' && variant==='normal');
  assert.equal(selectSubset(all,io),'photos+search+formulas');
  assert.equal(tree.get(files.search[0]),'search-additions');
});
test('late formula regression fully validates the remaining pair',()=>{
  const {io,checks,tree}=fixture();
  const validate=io.validate;
  io.validate=lanes=>validate(lanes) && !lanes.includes('formulas');
  assert.equal(selectSubset(all,io),'photos+search');
  assert.deepEqual(checks,['photos+search+formulas','photos+search+formulas','photos+search']);
  assert.equal(tree.get(files.search[0]),'search-normal');
  for (const p of files.formulas) assert.ok(!tree.has(p));
});
test('a photo failure also permits both non-photo lanes',()=>{
  const {io,tree}=fixture();
  io.validate=lanes=>!lanes.includes('photos');
  assert.equal(selectSubset(all,io),'search+formulas');
  assert.deepEqual([...tree.keys()],[...files.search,...files.formulas]);
});
test('all failures leave nothing to commit',()=>{
  const {io,tree}=fixture();
  io.validate=()=>false;
  assert.throws(()=>selectSubset(all,io),/No validated/);
  assert.equal(tree.size,0);
});
test('empty inputs distinguish successful no-op from failed run',()=>{
  const {io,checks}=fixture();
  io.prepare=()=>true;
  assert.equal(selectSubset(all,io),'no-op');
  assert.throws(()=>selectSubset({...all,formulas:false},io),/No validated/);
  assert.deepEqual(checks,[]);
});
test('never accept a dirty base or approval edits',()=>{
  const {io,tree}=fixture();
  tree.set(files.search[0],'drift');
  assert.throws(()=>selectSubset(all,io),/scope/);
  tree.clear();
  io.prepare=()=>{tree.set('src/data/catalogRecommendationApprovals.json','extra');return false;};
  assert.throws(()=>selectSubset(all,io),/scope/);
});
test('validation cannot rewrite even the allowed proposal',()=>{
  const {io,tree}=fixture();
  io.validate=()=>{tree.set(files.photos[0],'unvalidated');return true;};
  assert.throws(()=>selectSubset(all,io),/changed during validation/);
});

test('a late full-suite search failure still allows validated additions',()=>{
  const {io,tree,checks}=fixture();
  const validate=io.validate;
  io.validate=lanes=>validate(lanes) && tree.get(files.search[0])==='search-additions';
  assert.equal(selectSubset(all,io),'photos+search+formulas');
  assert.equal(tree.get(files.search[0]),'search-additions');
  assert.deepEqual(checks,['photos+search+formulas','photos+search+formulas']);
});

test('formula diagnostics capture failed staging before rollback without affecting isolation',()=>{
  const {io,tree}=fixture();
  const original=io.prepare;
  io.prepare=(lane,variant)=>original(lane,variant) && lane!=='formulas';
  const seen=[];
  io.diagnose=ok=>{seen.push(ok); assert.deepEqual([...tree.keys()],files.formulas); throw Error('diagnostic unavailable');};
  assert.equal(selectSubset(all,io),'photos+search');
  assert.deepEqual(seen,[false]);
  for(const p of files.formulas) assert.ok(!tree.has(p));
});
