// Read-only main snapshot. Distinct canonical runtime IDs; no cross-volume inference.
const fs=require('node:fs'),path=require('node:path'),babel=require('@babel/core');
const root=path.resolve(__dirname,'..'),old=require.extensions['.js'];
require.extensions['.js']=(m,f)=>{if(!f.startsWith(path.join(root,'src')+path.sep))return old(m,f);m._compile(babel.transformSync(fs.readFileSync(f,'utf8'),{filename:f,babelrc:false,configFile:false,plugins:[require.resolve('@babel/plugin-transform-modules-commonjs')]}).code,f);};
const {getSearchableCleanserEntries,getExcludedCleanserBalmAuditEntries}=require('../src/utils/routineLookup');
const {products}=require('../src/data/products');
const approvals=require('../src/data/catalogRecommendationApprovals.json');
const {getProductEvidenceStatus}=require('../src/utils/productEvidence');
const {readOfficialFormula}=require('../src/services/officialCosmetics');
const {CLEANSER_SUBTYPES,classifyCleanser}=require('../src/utils/cleanserTaxonomy');
const {getCleanserReviewedComparison}=require('../src/utils/cleanserReviewedComparison');
const {getRankedCleanserGroups}=require('../src/utils/routineRecommendation');
const {selectReviewedBasicCare}=require('../src/utils/basicCareApprovedOptions');
const {slotForBasicCareScope}=require('../src/utils/basicCareSlotPolicy');
const {getRoutineLookupProduct}=require('../src/utils/routineLookup');
const basicRegistry=require('../src/data/basicCareRecommendationApprovals.json');
const {createHash}=require('node:crypto');
require.extensions['.js']=old;
const byId=new Map(products.map(p=>[p.id,p]));
const rows=Object.fromEntries(CLEANSER_SUBTYPES.map(k=>[k,{searchIds:0,publishedFormulaOrReviewedFlags:0,engineEvidenceEligible:0,nameCandidates:0,officialReviewed:0,legacyCategory:0,conflicts:0,unconfirmed:0}]));
const seen=new Set(),unknownQueue=[];let excluded=0;
for(const p of getSearchableCleanserEntries()){
  if(seen.has(p.id))continue;seen.add(p.id);
  const q=byId.get(p.id),c=p.cleanserClassification??classifyCleanser(p);
  if(c.subCategory==='excluded_balm'){excluded++;continue;}
  if(c.subCategory==="unknown")unknownQueue.push({id:p.id,name:p.name,brand:p.brand,volume:p.volume??null,officialUrl:p.officialUrl??null,listingUrl:p.listingUrl??null,classificationBasis:c.classificationBasis});
  const r=rows[c.subCategory];r.searchIds++;const basisField={name_candidate:'nameCandidates',official_format_reviewed:'officialReviewed',legacy_category:'legacyCategory',conflict:'conflicts',unconfirmed:'unconfirmed'}[c.classificationBasis];
  if(!basisField)throw Error('unknown cleanser classification basis');r[basisField]++;
  const e=q&&getProductEvidenceStatus(q);
  if(e?.formulaVerified||readOfficialFormula(null,p))r.publishedFormulaOrReviewedFlags++;
  if(e?.eligible)r.engineEvidenceEligible++;
}
const runtimeReviewedComparisons=products.filter(p=>classifyCleanser(p)&&getProductEvidenceStatus(p).eligible).flatMap(p=>{const comparison=getCleanserReviewedComparison(p,getProductEvidenceStatus(p));return comparison?[{productId:p.id,lookupId:comparison.lookupId,formulaHash:comparison.formulaHash,subCategory:classifyCleanser(p).subCategory,application:comparison.application,stage:comparison.stage,conditionalStage:comparison.conditionalStage,performance:comparison.performance}]:[];});
// Diagnostic only: distinguish missing runtime profiles from existing profiles blocked by the evidence gate.
const runtimeDirectionCandidates=products.flatMap(p=>{
  const lookupIds=[...new Set([p.id,...(p.legacyLookupIds??[])].filter(id=>typeof id==='string'&&/^(?:lookup:|listed:)/.test(id)))];
  if(!lookupIds.length)return [];
  const status=getProductEvidenceStatus(p),classification=classifyCleanser(p);
  return [{productId:p.id,lookupIds,eligible:status.eligible,cleanserInScope:Boolean(classification&&classification.subCategory!=='excluded_balm'),issues:status.issues}];
});
const directionApprovalProfiles=approvals.map(p=>({lookupId:p.lookupId,status:p.catalogAudit?.status??null}));
const scenarioGroups={};
for(let level=1;level<=10;level++){const g=getRankedCleanserGroups(level,{basicOnly:true,mainConcern:'none',isSensitive:false,troubleScore:0});scenarioGroups[level]=Object.fromEntries(Object.entries(g).map(([k,v])=>[k,v.map(p=>p.id)]));}
const excludedBalmEntries=[...new Map(getExcludedCleanserBalmAuditEntries().map(p=>[p.id,p])).values()];
const searchIds=Object.values(rows).reduce((n,r)=>n+r.searchIds,0);
if(unknownQueue.length!==rows.unknown.searchIds||searchIds+excluded!==seen.size)throw Error('search audit count mismatch');
// Exercise the real separate basic-care selector, not an approval-ledger proxy.
async function collectReviewedBasicCare(){
 const records=basicRegistry.records.filter(r=>slotForBasicCareScope(r.scope)==='cleanser');
 const approved=new Map(),now=Date.now();
 const fingerprint=async f=>createHash('sha256').update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest('hex');
 for(let level=1;level<=10;level++){
  const inputs={safety:{blocked:false},context:{level,isSensitive:false,troubleScore:0,mainConcern:'none',requestedSlots:['cleanser']},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
  const confirmation={adult:true,dry:level<=4,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
  const selected=await selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now});
  for(const p of selected){
   const lookupId=p.lookupId??p.id, resolved=getRoutineLookupProduct(lookupId), classification=classifyCleanser(resolved);
   if(p.slot!=='cleanser'||!classification||classification.subCategory==='excluded_balm'||resolved.id!==p.id)throw Error('basic care cleanser scope mismatch');
   const comparison=p.cleanserUsageProfile??null;
   if(comparison&&(comparison.lookupId!==lookupId||comparison.formulaHash!==p.formulaHash))throw Error('basic care direction identity mismatch');
   const row={productId:p.id,lookupId,formulaHash:p.formulaHash,subCategory:classification.subCategory,comparison};
   const key=String(p.id),prior=approved.get(key);
   if(prior){
    const {levels,...identity}=prior;
    if(JSON.stringify(identity)!==JSON.stringify(row))throw Error('basic care scenario identity drift');
    levels.push(level);
   }else approved.set(key,{...row,levels:[level]});
  }
 }
 return [...approved.values()];
}
(async()=>{
 const reviewedBasicCareCandidates=await collectReviewedBasicCare();
 console.log(JSON.stringify({schemaVersion:2,reportedAt:new Date().toISOString(),searchIds,excludedBalmCount:excludedBalmEntries.length,excludedBalmEntries,unknownQueue,basis:'search index canonical IDs, formula flags/resolver (not independently verified current hash), engine evidence gate (not actual production availability)',excluded,rows,scenarioGroups,runtimeComparisonSubtypeVersion:1,runtimeComparisonStageVersion:1,runtimeComparisonConditionalStageVersion:1,runtimeReviewedComparisons,runtimeDirectionCandidates,directionApprovalProfiles,reviewedBasicCareCandidates},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
