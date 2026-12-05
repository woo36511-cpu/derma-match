// Planning only. Never alters evidence or recommendation approvals.
const aliases={facialUse:'facialUse',adult_face_use_unconfirmed:'facialUse',useDirections:'useDirections',usage_unconfirmed:'useDirections',texture:'texture',texture_fit_unconfirmed:'texture',tolerabilityReview:'tolerabilityReview',tolerability_review_incomplete:'tolerabilityReview',hydration_and_finish_fit:'fitBand',official_basic_role_unconfirmed:'role',official_uv_role_unconfirmed:'role',official_spf_pa_unconfirmed:'sunProtection',ingredient_caution_review:'riskResolution',post_rinse_comfort_unconfirmed:'rinseComfort',hydration_formula_support:'hydrationFormulaSupport'};
const identityGaps=new Set(['missing_listing_or_formula','formula_identity_mismatch','existing_profile_identity_or_formula_changed']);
function hostOf(url){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u.hostname.toLowerCase().replace(/^(www|m)[.]/,''):null;}catch{return null;}}
export function buildEvidenceQueue(results,listings,{reserved=[],batchSize=8}={}){
 if(!Number.isInteger(batchSize)||batchSize<1||batchSize>50)throw Error('Invalid batch size');
 const byId=new Map();for(const p of listings){if(byId.has(p.id))throw Error('Duplicate listing');byId.set(p.id,p);}
 const seen=new Set(),held=new Set(reserved),groups=new Map(),manual=[],identity=[],deferred=[],gapCounts={};
 for(const row of results){
  if(seen.has(row.lookupId))throw Error('Duplicate evaluation');seen.add(row.lookupId);
  if(row.status!=='hold')continue;
  const gaps=[...new Set(row.gaps??[])].sort(),p=byId.get(row.lookupId);
  for(const g of gaps)gapCounts[g]=(gapCounts[g]??0)+1;
  if(!p||!row.formulaHash||p.officialUrl!==row.facts?.sourceUrl||!hostOf(p.officialUrl)||gaps.some(g=>identityGaps.has(g))){identity.push({lookupId:row.lookupId,gaps});continue;}
  const fields=[...new Set(gaps.map(g=>aliases[g]).filter(Boolean))].sort(),manualGaps=gaps.filter(g=>!aliases[g]);
  const item={lookupId:row.lookupId,formulaHash:row.formulaHash,brand:p.brand,name:p.name,volume:p.volume,category:p.category,sourceUrl:p.officialUrl,fields,manualGaps,workKey:JSON.stringify([row.lookupId,row.formulaHash,fields,manualGaps])};
  if(held.has(item.workKey)){deferred.push(item);continue;}
  if(manualGaps.length||!fields.length){manual.push(item);continue;}
  const key=JSON.stringify([p.brand,hostOf(p.officialUrl)]);
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);
 }
 const batches=[];for(const rows of groups.values()){
  rows.sort((a,b)=>a.fields.length-b.fields.length||a.lookupId.localeCompare(b.lookupId));
  for(let i=0;i<rows.length;i+=batchSize){const items=rows.slice(i,i+batchSize);batches.push({brand:items[0].brand,host:hostOf(items[0].sourceUrl),items});}
 }
 batches.sort((a,b)=>a.items[0].fields.length-b.items[0].fields.length||b.items.length-a.items.length||a.items[0].lookupId.localeCompare(b.items[0].lookupId));
 return {counts:{researchCandidates:batches.reduce((n,b)=>n+b.items.length,0),manual:manual.length,identity:identity.length,deferred:deferred.length,batches:batches.length},gapCounts,batches,manual,identity,deferred,approvalEffect:'none'};
}
export function summarizeCadence(runs,hours=1){
 if(!Number.isFinite(hours)||hours<=0)throw Error('Invalid cadence');
 const scheduled=runs.filter(r=>r.event==='schedule'&&Number.isFinite(Date.parse(r.createdAt))).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
 const gaps=scheduled.slice(1).map((r,i)=>(Date.parse(r.createdAt)-Date.parse(scheduled[i].createdAt))/3600000);
 const completed=scheduled.filter(r=>r.status==='completed');
 return {observedScheduledRuns:scheduled.length,completed:completed.length,failures:completed.filter(r=>r.conclusion==='failure').length,otherNonSuccess:completed.filter(r=>r.conclusion!=='success'&&r.conclusion!=='failure').length,latestCreatedAt:scheduled.at(-1)?.createdAt??null,largestObservedIntervalHours:gaps.length?Math.max(...gaps):null,intervalsOverTwiceExpected:gaps.filter(g=>g>2*hours).length,expectedIntervalHours:hours,actualCronTriggerDelay:'not_measurable_from_creation_times'};
}
