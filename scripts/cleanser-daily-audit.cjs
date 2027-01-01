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
  const stageKeys=['firstCleanse','secondCleanse','standalone'];
  const stageMeasured=s.runtimeComparisonStageVersion!==undefined||s.runtimeReviewedComparisons.some(p=>p.stage!==undefined);
  if(stageMeasured&&s.runtimeComparisonStageVersion!==1)throw Error('unsupported runtime stage version');
  const stageCounts=()=>({firstCleanse:0,secondCleanse:0,standalone:0,unknown:0});
  const byStage=stageMeasured?stageCounts():null;
  const validStage=o=>o&&Object.keys(o).length===stageKeys.length&&stageKeys.every(k=>Object.hasOwn(o,k)&&[true,null].includes(o[k]))&&stageKeys.filter(k=>o[k]===true).length<=1;
  const stageOf=o=>stageKeys.find(k=>o[k]===true)??'unknown';
  const conditionalKeys=['standaloneSunscreenOnly','secondCleanseAfterMakeup'];
  const conditionalMeasured=s.runtimeComparisonConditionalStageVersion!==undefined||s.runtimeReviewedComparisons.some(p=>p.conditionalStage!==undefined);
  if(conditionalMeasured&&s.runtimeComparisonConditionalStageVersion!==1)throw Error('unsupported conditional stage version');
  const conditionalCounts=()=>Object.fromEntries(conditionalKeys.map(k=>[k,0]));
  const byConditionalStage=conditionalMeasured?conditionalCounts():null;
  const validConditional=o=>o&&Object.keys(o).length===conditionalKeys.length&&conditionalKeys.every(k=>Object.hasOwn(o,k)&&[true,null].includes(o[k]));
  const validId=id=>(typeof id==='string'&&id.trim().length>0)||(typeof id==='number'&&Number.isSafeInteger(id));
  for(const p of s.runtimeReviewedComparisons){
    if(!validId(p?.productId)||products.has(String(p.productId)))throw Error('duplicate or invalid runtime product ID');
    const reviewed=ledger.get(p.lookupId);
    if(!reviewed||!(/^[a-f0-9]{64}$/.test(p.formulaHash??''))||reviewed.formulaHash!==p.formulaHash)throw Error('runtime direction formula mismatch');
    if(!applicationKeys.every(k=>[true,null].includes(p.application?.[k])&&p.application[k]===reviewed.application?.[k]))throw Error('runtime direction evidence mismatch');
    // Current profile implementation supports no measured performance. New evidence requires an explicit contract update.
    if(!performanceKeys.every(k=>p.performance?.[k]===null&&reviewed.performance?.[k]===null))throw Error('unsupported runtime performance value');
    if(stageMeasured){
      if(!validStage(p.stage)||!validStage(reviewed.stage)||!stageKeys.every(k=>p.stage[k]===reviewed.stage[k]))throw Error('runtime stage evidence mismatch');
      byStage[stageOf(p.stage)]++;
    }
    if(conditionalMeasured){
      if(!validConditional(p.conditionalStage)||!validConditional(reviewed.conditionalStage)||!conditionalKeys.every(k=>p.conditionalStage[k]===reviewed.conditionalStage[k]))throw Error('runtime conditional stage evidence mismatch');
      for(const k of conditionalKeys)if(p.conditionalStage[k]===true)byConditionalStage[k]++;
    }
    products.add(String(p.productId));lookupIds.add(p.lookupId);
    for(const k of applicationKeys)if(p.application[k]===true)affirmativeDirections[k]++;
    for(const k of performanceKeys)if(p.performance[k]===null)unknownPerformance[k]++;
  }
  // Runtime subtype is an independent diagnostic, never a proxy for performance.
  // Older snapshots lacking subtype tags must not report zero coverage.
  let byRuntimeSubtype=null;
  const tagged=s.runtimeReviewedComparisons.filter(p=>p.subCategory!==undefined);
  if(tagged.length||s.runtimeComparisonSubtypeVersion!==undefined){
    if(s.runtimeComparisonSubtypeVersion!==1||tagged.length!==s.runtimeReviewedComparisons.length)throw Error('incomplete runtime subtype coverage');
    const groups=new Map(Object.keys(s.rows).map(k=>[k,{products:new Set(),formulas:new Set(),directions:0,stage:stageMeasured?stageCounts():null,conditional:conditionalMeasured?conditionalCounts():null}]));
    for(const p of tagged){
      const g=groups.get(p.subCategory);
      if(!g||p.subCategory==='excluded_balm')throw Error('invalid runtime comparison subtype');
      g.products.add(String(p.productId));g.formulas.add(p.lookupId);
      if(applicationKeys.some(k=>p.application[k]===true))g.directions++;
      if(stageMeasured)g.stage[stageOf(p.stage)]++;
      if(conditionalMeasured)for(const k of conditionalKeys)if(p.conditionalStage[k]===true)g.conditional[k]++;
    }
    byRuntimeSubtype=Object.fromEntries([...groups].map(([k,g])=>[k,{runtimeProducts:g.products.size,distinctFormulaLookupIds:g.formulas.size,productsWithAffirmativeDirections:g.directions,...(stageMeasured?{byStage:g.stage}:{}),...(conditionalMeasured?{byConditionalStage:g.conditional}:{})}]));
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
  return {basis:'distinct runtime product IDs and exact formula lookup IDs; ranked union of existing basic-care diagnostic scenarios only; not live production approval',runtimeProducts:products.size,distinctFormulaLookupIds:lookupIds.size,rankedScenarioProducts,rankedWithReviewedDirections,affirmativeDirections,unknownPerformance,byRuntimeSubtype,byStage,byConditionalStage};
}
// Partition exact reviewed ledger IDs, not products. Alias presence is diagnostic only;
// never treat it as permission to join a formula or promote a recommendation.
function summarizeDirectionCoverage(s,u){
  if(s.runtimeDirectionCandidates===undefined&&s.directionApprovalProfiles===undefined)return null;
  if(!Array.isArray(s.runtimeDirectionCandidates)||!Array.isArray(s.directionApprovalProfiles)||!Array.isArray(s.runtimeReviewedComparisons))throw Error('invalid direction coverage input');
  const candidates=new Map(),approvals=new Map(),connected=new Map();
  const validKey=id=>typeof id==='string'&&/^(?:lookup:|listed:)/.test(id);
  for(const p of s.runtimeDirectionCandidates){
    if(!Array.isArray(p.lookupIds)||!p.lookupIds.every(validKey)||typeof p.eligible!=='boolean'||typeof p.cleanserInScope!=='boolean'||!Array.isArray(p.issues))throw Error('invalid runtime direction candidate');
    for(const id of new Set(p.lookupIds)){if(!candidates.has(id))candidates.set(id,[]);candidates.get(id).push(p);}
  }
  for(const a of s.directionApprovalProfiles){
    if(!validKey(a.lookupId)||approvals.has(a.lookupId))throw Error('invalid or duplicate direction approval lookup');
    approvals.set(a.lookupId,a.status);
  }
  for(const p of s.runtimeReviewedComparisons){
    if(!connected.has(p.lookupId))connected.set(p.lookupId,[]);
    connected.get(p.lookupId).push(p.productId);
  }
  const totals={connected:0,no_runtime_or_approval_profile:0,approval_profile_not_materialized:0,runtime_scope_blocked:0,runtime_evidence_gate_blocked:0,runtime_reference_or_direction_mismatch:0};
  const rows=u.profiles.map(({lookupId})=>{
    const all=candidates.get(lookupId)??[],scope=all.filter(p=>p.cleanserInScope),eligible=scope.filter(p=>p.eligible),linked=connected.get(lookupId)??[];
    if(linked.some(id=>!eligible.some(p=>String(p.productId)===String(id))))throw Error('connected direction missing eligible runtime candidate');
    const reason=linked.length?'connected':!all.length?(approvals.has(lookupId)?'approval_profile_not_materialized':'no_runtime_or_approval_profile'):!scope.length?'runtime_scope_blocked':!eligible.length?'runtime_evidence_gate_blocked':'runtime_reference_or_direction_mismatch';
    totals[reason]++;
    return {lookupId,reason,approvalProfileStatus:approvals.get(lookupId)??null,runtimeProductIds:all.map(p=>p.productId),connectedProductIds:linked,gateIssues:[...new Set(scope.flatMap(p=>p.issues))]};
  });
  return {basis:'reviewed formula lookup IDs only; explicit runtime aliases diagnose coverage but do not establish formula identity or approval',totals,rows};
}
// Separate basic-care selector scenarios. A registry row alone is not a runtime candidate.
function summarizeReviewedBasicCare(s,u){
 if(s.reviewedBasicCareCandidates===undefined)return null;
 if(!Array.isArray(s.reviewedBasicCareCandidates))throw Error('invalid reviewed basic care candidates');
 const ids=new Set(),formulas=new Set(),comparisons=[],bySubtype=Object.fromEntries(Object.keys(s.rows).map(k=>[k,{selectedProducts:0,withReviewedDirections:0}]));
 const validId=id=>(typeof id==='string'&&id.trim().length>0)||(typeof id==='number'&&Number.isSafeInteger(id));
 const key=p=>JSON.stringify([p.lookupId,p.formulaHash]);
 const excluded=new Set(s.excludedBalmEntries.map(p=>String(p.id)));
 for(const p of s.reviewedBasicCareCandidates){
  if(!validId(p?.productId)||ids.has(String(p.productId))||excluded.has(String(p.productId))||excluded.has(String(p.lookupId))||typeof p.lookupId!=='string'||!/^(?:lookup:|listed:)/.test(p.lookupId)||!(/^[a-f0-9]{64}$/.test(p.formulaHash??''))||!Object.hasOwn(bySubtype,p.subCategory)||p.subCategory==='excluded_balm'||!Array.isArray(p.levels)||!p.levels.length||new Set(p.levels).size!==p.levels.length||!p.levels.every(n=>Number.isInteger(n)&&n>=1&&n<=10))throw Error('invalid reviewed basic care identity or scope');
  ids.add(String(p.productId));formulas.add(key(p));bySubtype[p.subCategory].selectedProducts++;
  if(p.comparison!==null){
   if(p.comparison?.lookupId!==p.lookupId||p.comparison?.formulaHash!==p.formulaHash)throw Error('basic care comparison identity mismatch');
   comparisons.push({...p.comparison,productId:p.productId,subCategory:p.subCategory});
   bySubtype[p.subCategory].withReviewedDirections++;
  }
 }
 const reviewed=summarizeRuntimeComparisons({rows:s.rows,runtimeReviewedComparisons:comparisons,runtimeComparisonStageVersion:1,runtimeComparisonSubtypeVersion:1,...(s.runtimeComparisonConditionalStageVersion!==undefined?{runtimeComparisonConditionalStageVersion:s.runtimeComparisonConditionalStageVersion}:{})},u);
 const combined=s.runtimeReviewedComparisons===undefined?null:new Set([...s.runtimeReviewedComparisons,...comparisons].map(key)).size;
 return {basis:'real reviewed basic-care selector, synthetic healthy adult levels 1-10, empty routine; separate from strict ranking; not live production or universal eligibility',selectedProducts:ids.size,distinctSelectedFormulaIdentities:formulas.size,withReviewedDirections:reviewed.runtimeProducts,bySubtype,reviewed,combinedDistinctReviewedFormulaIdentities:combined};
}
// Count reviewed exact formula identities across both existing recommendation paths.
// A reviewed direction on an unconnected formula is not an eligible recommendation.
function summarizeLedgerStageCoverage(s,u){
  if(s.runtimeComparisonStageVersion!==1||!Array.isArray(s.runtimeReviewedComparisons)||!Array.isArray(s.reviewedBasicCareCandidates))return null;
  const stages=['firstCleanse','secondCleanse','standalone'];
  const conditional=['standaloneSunscreenOnly','secondCleanseAfterMakeup'];
  const hasConditional=s.runtimeComparisonConditionalStageVersion===1;
  const key=p=>JSON.stringify([p.lookupId,p.formulaHash]);
  const connected=new Set([...s.runtimeReviewedComparisons,...s.reviewedBasicCareCandidates.flatMap(p=>p.comparison?[p.comparison]:[])].map(key));
  const bucket=()=>({formulas:0,byStage:{firstCleanse:0,secondCleanse:0,standalone:0,unknown:0},byConditionalStage:hasConditional?{standaloneSunscreenOnly:0,secondCleanseAfterMakeup:0}:null});
  const result={basis:'reviewed exact formula IDs and hashes; union of strict and reviewed basic-care diagnostic paths only; no new approvals',linked:bucket(),unlinked:bucket()};
  const validFlags=(o,keys)=>o&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)&&[true,null].includes(o[k]));
  const ledger=new Set();
  for(const p of u.profiles){
    if(typeof p.lookupId!=='string'||!p.lookupId||!(/^[a-f0-9]{64}$/.test(p.formulaHash??''))||!validFlags(p.stage,stages)||stages.filter(k=>p.stage[k]===true).length>1)throw Error('invalid reviewed ledger stage evidence');
    if(hasConditional&&(!validFlags(p.conditionalStage,conditional)||(stages.some(k=>p.stage[k]===true)&&conditional.some(k=>p.conditionalStage[k]===true))))throw Error('invalid reviewed ledger conditional evidence');
    const id=key(p);
    ledger.add(id);
    const row=connected.has(id)?result.linked:result.unlinked;
    row.formulas++;
    row.byStage[stages.find(k=>p.stage[k]===true)??'unknown']++;
    if(hasConditional)for(const k of conditional)if(p.conditionalStage[k]===true)row.byConditionalStage[k]++;
  }
  if([...connected].some(id=>!ledger.has(id)))throw Error('linked stage evidence missing ledger identity');
  return result;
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
  // Check the actual queue identities and partition, not just the aggregate length.
  const validQueueId=id=>(typeof id==='string'&&id.trim().length>0)||(typeof id==='number'&&Number.isSafeInteger(id));
  const queueIds=new Set(),balmIds=new Set();
  const queueBasis={unconfirmed:0,conflict:0};
  for(const p of s.unknownQueue){
    if(!validQueueId(p?.id)||queueIds.has(String(p.id)))throw Error('invalid or duplicate unknown queue ID');
    if(!Object.hasOwn(queueBasis,p.classificationBasis))throw Error('invalid unknown queue classification basis');
    queueIds.add(String(p.id));queueBasis[p.classificationBasis]++;
  }
  for(const p of s.excludedBalmEntries){
    if(!validQueueId(p?.id)||balmIds.has(String(p.id))||queueIds.has(String(p.id)))throw Error('invalid, duplicate or overlapping excluded balm ID');
    balmIds.add(String(p.id));
  }
  if(queueBasis.unconfirmed!==s.rows.unknown.unconfirmed||queueBasis.conflict!==s.rows.unknown.conflicts)throw Error('unknown queue classification count mismatch');
  if(u.verifiedDirectionProfiles!==u.profiles.length||new Set(u.profiles.map(p=>p.lookupId)).size!==u.profiles.length)throw Error('usage profile count mismatch');
  return {status:'available',reportedAt:s.reportedAt,basis:'canonical runtime search index; not live deployment',searchIds:total,classifiedOrCandidate:total-s.rows.unknown.searchIds,unknown:s.rows.unknown.searchIds,excludedBalms:s.excludedBalmCount,bySubtype:s.rows,classificationBasisTotals,formulaMetric:'published resolver or reviewed flags; not independently verified current hash',recommendationMetric:'engine evidence eligibility; not strict production approval',usageMetric:'separate exact current formula lookup IDs, not additive to search counts',verifiedDirectionProfiles:u.profiles.length,usageHolds:u.holds.length,runtimeComparisons:summarizeRuntimeComparisons(s,u),directionCoverage:summarizeDirectionCoverage(s,u),reviewedBasicCareComparisons:summarizeReviewedBasicCare(s,u),ledgerStageCoverage:summarizeLedgerStageCoverage(s,u)};
}
function readCleanserAudit(root,run=execFileSync){
  try{
    const load=name=>JSON.parse(run(process.execPath,[path.join(root,'scripts',name)],{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024}));
    return summarizeCleanserAudit(load('report-cleanser-subtypes.cjs'),load('report-cleanser-usage.mjs'));
  }catch(e){return {status:'unavailable',reason:String(e.message).split('\n')[0].slice(0,200),searchIds:null,classifiedOrCandidate:null,unknown:null,excludedBalms:null,bySubtype:null,classificationBasisTotals:null,verifiedDirectionProfiles:null,usageHolds:null,runtimeComparisons:null,directionCoverage:null,reviewedBasicCareComparisons:null,ledgerStageCoverage:null};}
}
module.exports={summarizeCleanserAudit,readCleanserAudit};
