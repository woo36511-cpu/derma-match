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
