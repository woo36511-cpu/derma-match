/* Read-only comparison of the actual base/head selectors, on the same catalog input.
 * No clinical outcomes or production approval are inferred. */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const Module = require('node:module');
const assert = require('node:assert/strict');
const repo = path.resolve(__dirname, '../..');
const slots = ['cleanser', 'toner', 'serum', 'cream'];
const json = x => JSON.stringify(x);
const sorted = xs => [...xs].sort((a,b) => String(a).localeCompare(String(b)));
const hash = x => crypto.createHash('sha256').update(x).digest('hex');
const equal = (a,b) => json(a) === json(b);
const profiles = [
 ['ordinary', {mainConcern:'none'}],
 ['dry', {mainConcern:'dehydration', careNeeds:{hydrationNeed:9, barrierCareNeed:5}}],
 ['oily', {mainConcern:'oiliness', careNeeds:{lightTextureNeed:9}}],
 ['combination', {mainConcern:'dehydration', observedSkin:{observedOil:'tzone',drynessArea:'cheeks'},careNeeds:{hydrationNeed:8,lightTextureNeed:7}}],
 ['sensitive', {isSensitive:true, careNeeds:{soothingNeed:9}}],
 ['barrier', {isSensitive:true,careNeeds:{barrierCareNeed:9,hydrationNeed:9}}],
 ['irritated', {irritated:['cream']}],
 ['retinoid', {currentFamilies:['retinoid']}],
 ['unknown', {currentFamilies:['unknown']}],
 ['acne', {mainConcern:'inflammatory_acne',troubleScore:3,careNeeds:{inflammationCareNeed:9}}],
];
async function snapshot(root,out,now) {
 const req=Module.createRequire(path.join(root,'package.json'));
 const babel=req('@babel/core'), preset=req.resolve('@babel/preset-env'), original=require.extensions['.js'];
 require.extensions['.js']=(m,f)=>f.startsWith(root+'/src/')
  ?m._compile(babel.transformSync(fs.readFileSync(f,'utf8'),{filename:f,babelrc:false,configFile:false,presets:[preset]}).code,f):original(m,f);
 const {getRankedProductCandidates,buildDynamicRoutine}=req('./src/utils/routineRecommendation');
 const {isProductAllowedForContext,getProductById}=req('./src/utils/productCatalog');
 const {getRecommendationBreakdown}=req('./src/utils/recommendationScoring');
 const {selectReviewedBasicCare}=req('./src/utils/basicCareApprovedOptions');
 const guardPath=path.join(root,'src/utils/routineCombination.js');
 const guard=fs.existsSync(guardPath)?req('./src/utils/routineCombination'):null;
 const files=['verifiedRoutineFormulas.json','basicCareRecommendationApprovals.json','catalogRecommendationApprovals.json'];
 const inputHashes=Object.fromEntries(files.map(f=>[f,hash(fs.readFileSync(path.join(root,'src/data',f)))]));
 const formulaCount=Object.keys(req('./src/data/verifiedRoutineFormulas.json')).length;
 const cases=[], violations=[];
 const fingerprint=async f=>hash(json([f.name,f.category,f.volume,f.sourceUrl,f.ingredients]));
 for(const level of [1,3,5,7,10])for(const [name,profile] of profiles) {
  const context={isSensitive:false,mainConcern:'none',troubleScore:0,basicOnly:true,...profile,level};
  const key=level+':'+name, routine=buildDynamicRoutine(level,context);
  const ranked={}, chosen={}, alternatives={};
  for(const slot of slots) {
   const pool=getRankedProductCandidates(slot,level,context);
   ranked[slot]=pool.map(p=>({id:p.id,score:getRecommendationBreakdown(p,level,{...context,slot}).total}));
   const selected=routine.products[slot];
   chosen[slot]=selected?.id??null;
   const others=Object.entries(routine.products).filter(([s])=>s!==slot).map(([,p])=>p).filter(Boolean);
   if(selected&&(!pool.some(p=>p.id===selected.id)||!isProductAllowedForContext(selected,slot,context)))violations.push({key,slot,kind:'selected_outside_eligible_pool',id:selected.id});
   if(guard&&selected&&guard.getRoutineCombinationRisk(selected,others,context))violations.push({key,slot,kind:'selected_stack',id:selected.id});
   alternatives[slot]=(routine.selectionEvidence[slot]?.alternatives??[]).map(a=>a.productId);
   if(guard)for(const id of alternatives[slot]){
    const p=getProductById(id);
    if(!p||!pool.some(x=>x.id===id)||guard.getRoutineCombinationRisk(p,others,context))violations.push({key,slot,kind:'alternative_stack_or_missing',id});
   }
  }
  const input={safety:{blocked:false},context,routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
  const confirmation={adult:true,dry:level<=4,sensitive:context.isSensitive,activeSkinProblem:context.troubleScore>0,irritated:Boolean(context.irritated?.length),barrierCompromised:name==='barrier',priorProductReaction:false,knownAllergies:[]};
  const basic=(await selectReviewedBasicCare({inputs:input,confirmation,fingerprint,now})).map(p=>({id:p.id,slot:p.slot,formulaHash:p.formulaHash}));
  cases.push({key,ranked,chosen,alternatives,basic});
 }
 fs.writeFileSync(out,json({inputHashes,formulaCount,cases,violations,hasGuard:Boolean(guard)}));
}
async function main(){
 if(process.argv[2]==='--snapshot')return snapshot(path.resolve(process.argv[3]),process.argv[4],Number(process.argv[5]));
 const base=process.argv[2],output=process.argv[3];
 assert.match(base??'',/^[0-9a-f]{40}$/);
 assert.ok(output,'report path required');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'routine-rank-audit-'));
 const baseline=path.join(temp,'base'),beforeFile=path.join(temp,'before.json'),afterFile=path.join(temp,'after.json');
 try{
  cp.execFileSync('git',['worktree','add','--detach',baseline,base],{cwd:repo,stdio:'inherit'});
  fs.symlinkSync(path.join(repo,'node_modules'),path.join(baseline,'node_modules'),'dir');
  const now=String(Date.now());
  for(const [root,file] of [[baseline,beforeFile],[repo,afterFile]])cp.execFileSync(process.execPath,[__filename,'--snapshot',root,file,now],{cwd:root,stdio:'inherit'});
  const before=JSON.parse(fs.readFileSync(beforeFile)),after=JSON.parse(fs.readFileSync(afterFile));
  assert.ok(after.hasGuard,'current routine guard unavailable');
  assert.equal(before.cases.length,after.cases.length);
  assert.ok(after.cases.length>=50);
  assert.ok(after.formulaCount>0);
  const sameInput=equal(before.inputHashes,after.inputHashes);
  const changes=[], membershipChanges=[], basicChanges=[];
  for(let i=0;i<after.cases.length;i++){
   const a=after.cases[i],b=before.cases[i];assert.equal(a.key,b.key);
   for(const slot of slots){
    const ids=x=>x.ranked[slot].map(p=>p.id);
    if(!equal(sorted(ids(a)),sorted(ids(b))))membershipChanges.push({case:a.key,slot,before:ids(b),after:ids(a)});
    if(!equal(a.ranked[slot],b.ranked[slot])||a.chosen[slot]!==b.chosen[slot]||!equal(a.alternatives[slot],b.alternatives[slot]))changes.push({case:a.key,slot,before:b.ranked[slot],after:a.ranked[slot],beforeChosen:b.chosen[slot],afterChosen:a.chosen[slot],beforeAlternatives:b.alternatives[slot],afterAlternatives:a.alternatives[slot]});
   }
   if(!equal(a.basic,b.basic))basicChanges.push({case:a.key,before:b.basic,after:a.basic});
  }
  const basicIdentityChanges=basicChanges.filter(c=>!equal(sorted(c.before.map(json)),sorted(c.after.map(json))));
  const summary={base,head:cp.execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),sameInput,verified:after.formulaCount,scenarios:after.cases.length,changedSlotRankings:changes.length,candidateMembershipChanges:membershipChanges.length,basicRankingChanges:basicChanges.length,basicIdentityChanges:basicIdentityChanges.length,headSafetyViolations:after.violations.length};
  fs.writeFileSync(output,json({summary,before,after,changes,membershipChanges,basicChanges}));
  console.log('ROUTINE_RUNTIME_BEFORE_AFTER',json(summary));
  assert.equal(after.violations.length,0,'inspect head safety violations in report');
  if(sameInput)assert.equal(basicIdentityChanges.length,0,'code-only comparison changed limited basic eligibility or formula identity');
 }finally{
  if(fs.existsSync(baseline))cp.spawnSync('git',['worktree','remove','--force',baseline],{cwd:repo});
  fs.rmSync(temp,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
