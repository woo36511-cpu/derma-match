const test=require('node:test');
const assert=require('node:assert/strict');
const {selectLane,CATALOG,PHOTOS,ALL}=require('./select-publication-lane.cjs');
function fixture({initial=[CATALOG[0]],stages=[true,true],checks=[false,true],photo=true,extra=[]}={}) {
  let paths=[...initial]; const calls=[];
  const io={
    changed:()=>paths.slice(),
    stage:()=>{calls.push('stage'); if(photo&&!paths.includes(PHOTOS[0]))paths.push(PHOTOS[0]); paths.push(...extra);return stages.shift();},
    validate:()=>{calls.push('validate');return checks.shift();},
    restore:p=>{calls.push('restore');assert.deepEqual(p,ALL);paths=paths.filter(x=>!p.includes(x));},
    log:()=>{},
  };return {io,calls};
}
test('combined failure restores all candidate files and restages exact photo-only baseline',()=>{
 const f=fixture();assert.equal(selectLane(true,f.io),'photo-only');assert.deepEqual(f.calls,['stage','validate','restore','stage','validate']);assert.deepEqual(f.io.changed(),[PHOTOS[0]]);
});
test('combined success preserves normal catalog and photo publication',()=>{
 const f=fixture({checks:[true]});assert.equal(selectLane(true,f.io),'combined');assert.deepEqual(f.calls,['stage','validate']);assert.deepEqual(f.io.changed(),[CATALOG[0],PHOTOS[0]]);
});
test('partial catalog preparation failure restores before any photo staging',()=>{
 const f=fixture({checks:[true]});assert.equal(selectLane(false,f.io),'photo-only');assert.deepEqual(f.calls,['restore','stage','validate']);assert.deepEqual(f.io.changed(),[PHOTOS[0]]);
});
test('photo-only full validation failure blocks publication',()=>{
 const f=fixture({checks:[false,false]});assert.throws(()=>selectLane(true,f.io),/full regression failed/);
});
test('no photo delta cannot consume a fallback publication slot',()=>{
 const f=fixture({photo:false});assert.throws(()=>selectLane(true,f.io),/No photo changes/);assert.deepEqual(f.calls,['stage','validate','restore','stage']);
});
test('baseline regression failure is not bypassed',()=>{
 const f=fixture({initial:[]});assert.throws(()=>selectLane(true,f.io),/without a separate catalog change/);assert.deepEqual(f.calls,['stage','validate']);
});
test('unexpected changes fail closed even after successful staging',()=>{
 const f=fixture({extra:['src/utils/unsafe.js']});assert.throws(()=>selectLane(true,f.io),/Unexpected tracked changes/);
});
test('isolated staging failure blocks publication',()=>{
 const f=fixture({stages:[true,false]});assert.throws(()=>selectLane(true,f.io),/staging failed/);
});

test('fully prepared and validated empty publication is an explicit no-op',()=>{
 const f=fixture({initial:[],photo:false,checks:[true]});assert.equal(selectLane(true,f.io),'no-op');assert.deepEqual(f.calls,['stage','validate']);assert.deepEqual(f.io.changed(),[]);
});
test('failed combined validation with empty fallback is not a successful no-op',()=>{
 const f=fixture({photo:false});assert.throws(()=>selectLane(true,f.io),/Combined catalog regression failed; No photo changes/);assert.deepEqual(f.calls,['stage','validate','restore','stage']);assert.deepEqual(f.io.changed(),[]);
});
test('failed catalog preparation with empty fallback remains a failure',()=>{
 const f=fixture({initial:[],photo:false});assert.throws(()=>selectLane(false,f.io),/Catalog preparation unavailable or failed; No photo changes/);assert.deepEqual(f.calls,['restore','stage']);assert.deepEqual(f.io.changed(),[]);
});
test('empty failed staging or validation cannot become a no-op',()=>{
 for(const config of [{initial:[],photo:false,stages:[false]},{initial:[],photo:false,checks:[false]}]){
   const f=fixture(config);assert.throws(()=>selectLane(true,f.io),/without a separate catalog change/);
 }
});

const {retryPhotoPublication,slotAt,PHOTO_PATHS}=require('./retry-photo-publication.cjs');
const slot='2026-12-08T19:15Z';
function retryFixture({refs=['new','new'],slots=[slot,slot,slot],paths=[PHOTO_PATHS[0]],changes=[PHOTO_PATHS[1]],used=false,descendant=true,validationFailure=false,pushFailures=0}={}){
  const calls=[];
  return {calls,io:{
    slot:()=>slots.length ? slots.shift() : slot,initialPaths:()=>paths,initialBase:()=> 'old',
    fetchMain:()=>{calls.push('fetch');return refs.shift();},
    isDescendant:()=>descendant,used:()=>used,
    checkout:s=>calls.push('checkout:'+s),discard:()=>calls.push('discard'),install:()=>calls.push('install'),
    pin:()=>calls.push('pin'),validate:()=>{calls.push('validate');if(validationFailure)throw new Error('regression failed');},
    changed:()=>changes,commit:s=>calls.push('commit:'+s),push:()=>{calls.push('push');if(pushFailures-- > 0)throw new Error('push rejected');}
  }};
}
test('photo retry uses latest baseline and full validation, not original diff',()=>{
  const f=retryFixture();assert.equal(retryPhotoPublication(slot,f.io),'retried');
  assert.deepEqual(f.calls,['fetch','checkout:new','install','pin','validate','fetch','commit:'+slot,'push']);
});
test('same main or rewritten main does not retry',()=>{
  for(const cfg of [{refs:['old']},{descendant:false}]){const f=retryFixture(cfg);assert.throws(()=>retryPhotoPublication(slot,f.io),/No safe forward/);assert.deepEqual(f.calls,['fetch']);}
});
test('already consumed slot stops without publishing',()=>{
  const f=retryFixture({used:true});assert.equal(retryPhotoPublication(slot,f.io),'slot_already_used');assert.deepEqual(f.calls,['fetch']);
});
test('concurrent advance discards only staged photos and fully revalidates the new main',()=>{
  const f=retryFixture({refs:['new','newer','newer']});
  assert.equal(retryPhotoPublication(slot,f.io),'retried');
  assert.deepEqual(f.calls,['fetch','checkout:new','install','pin','validate','fetch','discard','checkout:newer','install','pin','validate','fetch','commit:'+slot,'push']);
});
test('repeated concurrent movement is bounded to three fresh validations',()=>{
  const f=retryFixture({refs:['new','newer','third','fourth']});
  assert.throws(()=>retryPhotoPublication(slot,f.io),/retry exhausted/);
  assert.equal(f.calls.filter(x=>x==='validate').length,3);
  assert(!f.calls.includes('push'));
});
test('fast-forward push race revalidates rather than reusing a stale commit',()=>{
  const f=retryFixture({refs:['new','new','newer','newer'],pushFailures:1});
  assert.equal(retryPhotoPublication(slot,f.io),'retried');
  assert.equal(f.calls.filter(x=>x==='validate').length,2);
  assert.equal(f.calls.filter(x=>x==='push').length,2);
});
test('push failure without forward movement fails closed',()=>{
  const f=retryFixture({refs:['new','new','new'],pushFailures:1});
  assert.throws(()=>retryPhotoPublication(slot,f.io),/push rejected/);
  assert.equal(f.calls.filter(x=>x==='validate').length,1);
});
test('history rewrite during validation is rejected',()=>{
  const f=retryFixture({refs:['new','rewritten']});
  f.io.isDescendant=(a,b)=>a==='old';
  assert.throws(()=>retryPhotoPublication(slot,f.io),/history rewritten/);
  assert(!f.calls.includes('push'));
});
test('expired slot before or after validation blocks retry',()=>{
  for(const slots of [['2026-12-09T01:15Z'],[slot,'2026-12-09T01:15Z'],[slot,slot,'2026-12-09T01:15Z']]){
    const f=retryFixture({slots});assert.throws(()=>retryPhotoPublication(slot,f.io),/expired/);assert(!f.calls.includes('push'));
  }
});
test('non-photo change or empty diff cannot enter retry or be committed',()=>{
  for(const cfg of [{paths:[CATALOG[0]]},{paths:[]},{changes:[CATALOG[0]]},{changes:[]}]){const f=retryFixture(cfg);assert.throws(()=>retryPhotoPublication(slot,f.io),/photo-only/);assert(!f.calls.includes('push'));}
});
test('failed fresh validation blocks push',()=>{
  const f=retryFixture({validationFailure:true});assert.throws(()=>retryPhotoPublication(slot,f.io),/regression failed/);assert(!f.calls.includes('push'));
});
test('six hour boundary matches existing UTC guard',()=>{
  assert.equal(slotAt(Date.parse('2026-12-09T01:14:59Z')),slot);
  assert.equal(slotAt(Date.parse('2026-12-09T01:15:00Z')),'2026-12-09T01:15Z');
});
