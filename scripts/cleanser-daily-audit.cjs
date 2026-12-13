// Read-only bridge for the existing catalog report. Never changes publication or recommendation gates.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const count=n=>Number.isSafeInteger(n)&&n>=0;
// Runtime product IDs and formula lookup IDs are different units; never add them.
function summarizeRuntimeComparisons(s,u){
  if(s.runtimeReviewedComparisons===undefined)return null; // older snapshots did not measure this
  if(!Array.isArray(s.runtimeReviewedComparisons))throw Error('invalid runtime comparison input');
  const ledger=new Map(u.profiles.map(p=>[p.lookupId,p]));
  const products=new Set(),lookupIds=new Set();
  const applicationKeys=['dryFace','wetFace','rinse','foam','emulsify','cottonPad','maskMode'];
  const performanceKeys=['cleansingPower','moistureRetention','irritationRisk','sebumRemoval','sunscreenRemoval','waterproofRemoval','makeupRemoval','residue','friction','pH'];
  const affirmativeDirections=Object.fromEntries(applicationKeys.map(k=>[k,0]));
  const unknownPerformance=Object.fromEntries(performanceKeys.map(k=>[k,0]));
  const validId=id=>(typeof id==='string'&&id.trim().length>0)||(typeof id==='number'&&Number.isSafeInteger(id));
  for(const p of s.runtimeReviewedComparisons){
    if(!validId(p?.productId)||products.has(String(p.productId)))throw Error('duplicate or invalid runtime product ID');
    const reviewed=ledger.get(p.lookupId);
    if(!reviewed||!(/^[a-f0-9]{64}$/.test(p.formulaHash??''))||reviewed.formulaHash!==p.formulaHash)throw Error('runtime direction formula mismatch');
    if(!applicationKeys.every(k=>[true,null].includes(p.application?.[k])&&p.application[k]===reviewed.application?.[k]))throw Error('runtime direction evidence mismatch');
    // Current profile implementation supports no measured performance. New evidence requires an explicit contract update.
    if(!performanceKeys.every(k=>p.performance?.[k]===null&&reviewed.performance?.[k]===null))throw Error('unsupported runtime performance value');
    products.add(String(p.productId));lookupIds.add(p.lookupId);
    for(const k of applicationKeys)if(p.application[k]===true)affirmativeDirections[k]++;
    for(const k of performanceKeys)if(p.performance[k]===null)unknownPerformance[k]++;
  }
  let rankedScenarioProducts=null,rankedWithReviewedDirections=null;
  if(s.scenarioGroups!==undefined){
    const ids=new Set();
    for(const level of Object.values(s.scenarioGroups)){
      for(const group of Object.values(level)){
        if(!Array.isArray(group)||!group.every(validId))throw Error('invalid ranked cleanser scenario');
        for(const id of group)ids.add(String(id));
      }
    }
    rankedScenarioProducts=ids.size;rankedWithReviewedDirections=[...ids].filter(id=>products.has(id)).length;
  }
  return {basis:'distinct runtime product IDs and exact formula lookup IDs; ranked union of existing basic-care diagnostic scenarios only; not live production approval',runtimeProducts:products.size,distinctFormulaLookupIds:lookupIds.size,rankedScenarioProducts,rankedWithReviewedDirections,affirmativeDirections,unknownPerformance};
}
function summarizeCleanserAudit(s,u){
  if(s?.schemaVersion!==2||!s.rows?.unknown||!Array.isArray(s.unknownQueue)||!Array.isArray(s.excludedBalmEntries)||!Array.isArray(u?.profiles)||!Array.isArray(u.holds))throw Error('missing cleanser audit inputs');
  const basisFields=['nameCandidates','officialReviewed','legacyCategory','conflicts','unconfirmed'];
  const fields=['searchIds','publishedFormulaOrReviewedFlags','engineEvidenceEligible',...basisFields];
  const classificationBasisTotals=Object.fromEntries(basisFields.map(k=>[k,0]));
  for(const [subtype,row] of Object.entries(s.rows)){
    if(!fields.every(k=>count(row[k]))||fields.slice(1).some(k=>row[k]>row.searchIds))throw Error('invalid subtype counters');
    if(basisFields.reduce((n,k)=>n+row[k],0)!==row.searchIds||(subtype==='unknown'?row.nameCandidates+row.officialReviewed+row.legacyCategory!==0:row.conflicts+row.unconfirmed!==0))throw Error('classification basis count mismatch');
    for(const k of basisFields)classificationBasisTotals[k]+=row[k];
  }
  const total=Object.values(s.rows).reduce((n,r)=>n+r.searchIds,0);
  if(total!==s.searchIds||s.rows.unknown.searchIds!==s.unknownQueue.length||new Set(s.unknownQueue.map(p=>p.id)).size!==s.unknownQueue.length||s.excludedBalmCount!==s.excludedBalmEntries.length||s.excluded!==0)throw Error('search totals or scope mismatch');
  if(u.verifiedDirectionProfiles!==u.profiles.length||new Set(u.profiles.map(p=>p.lookupId)).size!==u.profiles.length)throw Error('usage profile count mismatch');
  return {status:'available',reportedAt:s.reportedAt,basis:'canonical runtime search index; not live deployment',searchIds:total,classifiedOrCandidate:total-s.rows.unknown.searchIds,unknown:s.rows.unknown.searchIds,excludedBalms:s.excludedBalmCount,bySubtype:s.rows,classificationBasisTotals,formulaMetric:'published resolver or reviewed flags; not independently verified current hash',recommendationMetric:'engine evidence eligibility; not strict production approval',usageMetric:'separate exact current formula lookup IDs, not additive to search counts',verifiedDirectionProfiles:u.profiles.length,usageHolds:u.holds.length,runtimeComparisons:summarizeRuntimeComparisons(s,u)};
}
function readCleanserAudit(root,run=execFileSync){
  try{
    const load=name=>JSON.parse(run(process.execPath,[path.join(root,'scripts',name)],{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024}));
    return summarizeCleanserAudit(load('report-cleanser-subtypes.cjs'),load('report-cleanser-usage.mjs'));
  }catch(e){return {status:'unavailable',reason:String(e.message).split('\n')[0].slice(0,200),searchIds:null,classifiedOrCandidate:null,unknown:null,excludedBalms:null,bySubtype:null,classificationBasisTotals:null,verifiedDirectionProfiles:null,usageHolds:null,runtimeComparisons:null};}
}
module.exports={summarizeCleanserAudit,readCleanserAudit};
