import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { qualificationListings } from './qualificationListings.mjs';
import { buildShadowReport } from './tieredEvidencePilot.mjs';
const read=async name=>JSON.parse(await readFile(new URL('../../src/data/'+name+'.json',import.meta.url),'utf8'));
export const hypotheticalGeneralAdult=Object.freeze({
 adult:true,sensitive:false,irritated:false,barrierCompromised:false,
 activeSkinProblem:false,priorProductReaction:false,knownAllergies:Object.freeze([])
});
export async function loadPilotInputs() {
 const [expansion,formulas,approvals,evidenceById,registry,base]=await Promise.all(
  ['routineLookupExpansion','verifiedRoutineFormulas','catalogRecommendationApprovals',
   'catalogQualificationEvidence','externalReviewPermissions','routineLookupProducts'].map(read));
 let reviewBatchesById={};
 try {reviewBatchesById=await read('externalReviewAggregates');}
 catch(e){if(e.code!=='ENOENT')throw e;}
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 return {listings:qualificationListings(base,expansion),formulas,approvals,evidenceById,scopeCheck,reviewBatchesById,permissions:registry.permissions};
}
export async function runPilot() {
 const inputs=await loadPilotInputs();
 // Only synthetic contexts; no user data or database read. Never writes catalog.
 const general=buildShadowReport({...inputs,context:hypotheticalGeneralAdult});
 const unknown=buildShadowReport(inputs);
 const sensitive=buildShadowReport({...inputs,context:{...hypotheticalGeneralAdult,sensitive:true}});
 return {...general,contextPreview:{hypotheticalGeneralAdult:general.eligibleInternalComparisons,
  unknown:unknown.eligibleInternalComparisons,sensitive:sensitive.eligibleInternalComparisons},
  note:'Read-only research report, not a recommendation or a published approval.'};
}
if(process.argv[1] && new URL('file://'+process.argv[1]).href===import.meta.url) {
 console.log(JSON.stringify(await runPilot(),null,2));
}
