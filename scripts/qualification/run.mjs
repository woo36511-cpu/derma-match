import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { evaluateBatch,fingerprint,qualificationFactResolver } from './evaluate.mjs';
import { holisticReview } from './holisticReview.mjs';
import functionalRecords from '../../src/utils/qualificationFunctionalReviewRecords.js';
import { buildVolumeVariantReviewGroups } from './volumeVariantReview.mjs';
import comparison from '../../src/utils/internalCompositionComparison.js';
import { qualificationListings } from './qualificationListings.mjs';
import { auditReviewCohorts } from './reviewCohortAudit.mjs';
const root=resolve(process.argv[2]??'.');
const read=async path=>JSON.parse(await readFile(resolve(root,path),'utf8'));
const [expansion,base,formulas,approvals]=await Promise.all(['routineLookupExpansion','routineLookupProducts','verifiedRoutineFormulas','catalogRecommendationApprovals'].map(n=>read(`src/data/${n}.json`)));
const [retail,sources]=await Promise.all([read('src/data/retailRoutineLookup.json'),read('src/data/listedFormulaSources.json')]);
const listings=qualificationListings(base,expansion,retail,sources);
const evidenceById=process.argv[3]?await read(process.argv[3]):{};
const alternateEvidenceById=await read('src/data/basicCareAlternateEvidence.json');
const scopeCheck=createRequire(import.meta.url)(resolve(root,'src/utils/getAdultFacialScopeIssue.js'));
const results=evaluateBatch({listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck});
const counts=results.reduce((a,x)=>(a[x.status]=(a[x.status]??0)+1,a),{});
// Collector worklist: use verified fields only and reuse past observations as
// search hints, not as newly verified facts. Equal per-category priority.
const index=new Map(listings.products.map(x=>[x.id,x]));
const reviewTasks=results.filter(x=>x.status==='hold'&&x.formulaHash&&formulas[x.lookupId]?.category!=='sunscreen'&&!approvals.some(p=>p.lookupId===x.lookupId)).map(x=>{
 const f=formulas[x.lookupId],e=evidenceById[x.lookupId],hash=fingerprint(f),p=index.get(x.lookupId);
 const {get,conflict}=qualificationFactResolver({lookupId:x.lookupId,formula:f,hash,evidence:e,alternate:alternateEvidenceById[x.lookupId]});
 const r=holisticReview({lookupId:x.lookupId,listing:p,formula:f,hash,evidence:e,get,functionalReviewRecord:functionalRecords[x.lookupId]});
 return {lookupId:x.lookupId,name:f.name,category:f.category,sourceUrl:f.sourceUrl,formulaHash:hash,gaps:conflict?[...new Set([...r.gaps,'source_conflict_review'])]:r.gaps,officialEvidenceFields:Object.keys(r.facts??{}),searchHints:Object.fromEntries(['officialTarget','officialSkinType','officialClaim','descriptiveTexture','officialFormat','officialCaution','officialCautionQuote'].filter(k=>typeof e?.observations?.[k]==='string').map(k=>[k,e.observations[k]]))};
});
const holisticQueue=['cleanser','toner','serum','moisturizer'].map(category=>{
 const rows=reviewTasks.filter(x=>x.category===category),deferred=rows.filter(x=>x.gaps.some(g=>['separate_special_use_review','individual_caution_review','source_conflict_review','functional_source_conflict_review','functional_identity_review_pending'].includes(g)));
 const pending=rows.filter(x=>!deferred.includes(x)).sort((a,b)=>a.gaps.length-b.gaps.length||a.lookupId.localeCompare(b.lookupId));
 return {category,pending:pending.length,deferred:deferred.length,next:pending.slice(0,20),deferredReview:deferred};
});
const volumeVariantReview=buildVolumeVariantReviewGroups({listings,formulas,evidenceById,approvals,results});
const internalComparison=comparison.buildInternalComparison({listings,formulas,scopeCheck,excludedIds:results.filter(x=>x.status==='excluded').map(x=>x.lookupId)});
for(const [id,row] of Object.entries(internalComparison.rows))row.formulaHash=fingerprint(formulas[id]);
const reviewCohortAudit=process.argv[4]?auditReviewCohorts({formulas,results,manifest:await read(process.argv[4])}):null;
console.log(JSON.stringify({counts,results,holisticQueue,volumeVariantReview,internalComparison,...(reviewCohortAudit?{reviewCohortAudit}:{})},null,2));
