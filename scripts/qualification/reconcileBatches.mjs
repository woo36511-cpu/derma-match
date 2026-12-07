import { readFile } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { fingerprint, evaluateBatch } from './evaluate.mjs';
import { mergeEvidence } from './mergeEvidence.mjs';
import { qualificationListings } from './qualificationListings.mjs';
import { createRequire } from 'node:module';

// Explicit reviewed inputs only. Conflicting IDs are isolated rather than choosing a winner.
export function reconcileBatches({main, batches, formulas, listings, fingerprint: hash = fingerprint}) {
  const groups = new Map();
  for (const {name, rows} of batches) {
    if (!rows || typeof rows !== 'object' || Array.isArray(rows)) throw Error('Invalid batch: '+name);
    for (const [id,row] of Object.entries(rows)) {
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push({name,row});
    }
  }
  const accepted = [], skipped = [], blocked = [];
  for (const id of [...groups.keys()].sort()) {
    const rows = groups.get(id);
    const sources = rows.map(x=>x.name).sort();
    try {
      // Reuse the existing strict validator, including current identity and formula fingerprint.
      const result = mergeEvidence({main:Object.hasOwn(main,id)?{[id]:main[id]}:{},batches:rows.map(x=>({[id]:x.row})),formulas,listings,fingerprint:hash});
      if(result.added.length||result.updated.length) accepted.push({[id]:result.evidence[id]});
      else skipped.push({id,sources,reason:'already identical'});
    } catch(err) {
      blocked.push({id,sources,reason:String(err.message),variants:structuredClone([...rows].sort((a,b)=>a.name.localeCompare(b.name)))});
    }
  }
  const merged = mergeEvidence({main,batches:accepted,formulas,listings,fingerprint:hash});
  return {evidence:merged.evidence,added:merged.added,updated:merged.updated,addedFacts:merged.addedFacts,skipped,blocked,approvalEffect:'none'};
}

async function run() {
  const paths=process.argv.slice(2);
  if (!paths.length || new Set(paths).size!==paths.length || paths.some(p=>!/^scripts\/qualification\/evidence-batches\/[a-zA-Z0-9_-]+\.json$/.test(p))) {
    throw Error('Pass unique explicitly reviewed batch paths under scripts/qualification/evidence-batches/');
  }
  const read=async p=>JSON.parse(await readFile(resolve(p),'utf8'));
  const [main,formulas,expansion,base,approvals]=await Promise.all(['catalogQualificationEvidence','verifiedRoutineFormulas','routineLookupExpansion','routineLookupProducts','catalogRecommendationApprovals'].map(n=>read('src/data/'+n+'.json')));
  const [retail,sources]=await Promise.all([read('src/data/retailRoutineLookup.json'),read('src/data/listedFormulaSources.json')]);
  const listings=qualificationListings(base,expansion,retail,sources);
  const batches=await Promise.all(paths.map(async p=>({name:basename(p),rows:await read(p)})));
  const result=reconcileBatches({main,formulas,listings,batches});
  const scopeCheck=createRequire(import.meta.url)(resolve('src/utils/getAdultFacialScopeIssue.js'));
  const evaluate=evidenceById=>evaluateBatch({listings,formulas,approvals,evidenceById,scopeCheck});
  const before=evaluate(main),after=evaluate(result.evidence),targets=new Set([...result.added,...result.updated]);
  if(!equal(before.filter(r=>!targets.has(r.lookupId)),after.filter(r=>!targets.has(r.lookupId)))) throw Error('Unrelated evaluation changed');
  const evaluation=after.filter(r=>targets.has(r.lookupId)).map(({lookupId,status,gaps})=>({lookupId,status,gaps}));
  if(evaluation.length!==targets.size) throw Error('Missing evaluation');
  const repeat=reconcileBatches({main:result.evidence,formulas,listings,batches});
  if(repeat.added.length||repeat.updated.length||!equal(repeat.evidence,result.evidence)) throw Error('Not idempotent');
  console.log(JSON.stringify({...result,evaluation,mainCount:Object.keys(main).length,proposedCount:Object.keys(result.evidence).length},null,2));
  // A blocked record requires explicit review. Never write catalog or approval data here.
  if(result.blocked.length) process.exitCode=2;
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  run().catch(e=>{console.error(e.message);process.exitCode=1;});
}
