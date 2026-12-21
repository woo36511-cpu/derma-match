import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {qualificationListings} from './qualificationListings.mjs';
import {recheckLegacyHolds} from './recheckLegacyHolds.mjs';
const root=resolve(process.argv[2]??'.'),read=async n=>JSON.parse(await readFile(resolve(root,'src/data/'+n+'.json'),'utf8'));
const [base,expansion,retail,sources,formulas,approvals,evidenceById,alternateEvidenceById]=await Promise.all(['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(read));
const listings=qualificationListings(base,expansion,retail,sources),scopeCheck=createRequire(import.meta.url)(resolve(root,'src/utils/getAdultFacialScopeIssue.js'));
// Native report identifies candidates but cannot pretend to exercise the React runtime.
// The approval CI test performs that additional check, with full ID preservation.
console.log(JSON.stringify(recheckLegacyHolds({listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck,allowDailyMinimum:true}),null,2));
