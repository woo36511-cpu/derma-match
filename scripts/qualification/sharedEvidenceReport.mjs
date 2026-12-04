import { readFile } from 'node:fs/promises';
import { buildResearchReport,summarizeReviewBatches } from './sharedEvidence.mjs';
const read=async name=>JSON.parse(await readFile(new URL('../../src/data/'+name,import.meta.url),'utf8'));
const [formulas,research,registry]=await Promise.all([read('verifiedRoutineFormulas.json'),read('ingredientResearchEvidence.json'),read('externalReviewPermissions.json')]);
const report=buildResearchReport(formulas,research);
let batches={};try{batches=await read('externalReviewAggregates.json')}catch(e){if(e.code!=='ENOENT')throw e}
const reviews=Object.entries(batches).map(([lookupId,rows])=>formulas[lookupId]?summarizeReviewBatches({formula:formulas[lookupId],lookupId,batches:rows,permissions:registry.permissions}):{lookupId,rejected:[{reason:'formula_missing'}],sources:[]});
console.log(JSON.stringify({research:report,reviewSources:registry.pending,reviewReports:reviews,approvalEffect:'none'},null,2));
