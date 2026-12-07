import { qualificationListings } from './qualificationListings.mjs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { isDeepStrictEqual as equal } from 'node:util';
import { resolve } from 'node:path';
import { fingerprint,evaluateBatch } from './evaluate.mjs';
import { extractAdditions,mergeEvidence } from './mergeEvidence.mjs';
// Pinned reviewed PR heads; this utility only previews and never writes to the repository.
const manifest = [[481,"a9c4a18a039737c1441ce036a33975be5976a7d0","f90b019b80b5108a26fd16de60bc522f33977d6a",[1204,1262,1271,1400]],[484,"df5991ce533ab07beccfa4fc93ae4fcc287ea9cb","35d7a967abb715bb0086361a74bfd3c781943569",[1305,1398,1439,1463]],[488,"7c9839924a9fdc30577b2f1fedcb67961c769570","8e9fe4c0554e5f5ae0fa02c8b067531d68a14811",[1237,1437,52,53]],[490,"7c9839924a9fdc30577b2f1fedcb67961c769570","96c0c14765c754a66f71c950d2fbbdca274578a7",[1330,1425,1361,1462]]];
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const root=git('rev-parse','--show-toplevel');
const ref=process.argv[2]??'origin/main';
const snapshot=git('rev-parse','--verify',ref+'^{commit}');
const read=(sha,name)=>JSON.parse(git('show',sha+':src/data/'+name+'.json'));
const main=read(snapshot,'catalogQualificationEvidence');
const formulas=read(snapshot,'verifiedRoutineFormulas');
const listings=qualificationListings(read(snapshot,'routineLookupProducts'),read(snapshot,'routineLookupExpansion'),read(snapshot,'retailRoutineLookup'),read(snapshot,'listedFormulaSources'));
const approvals=read(snapshot,'catalogRecommendationApprovals');
for (const file of ['scripts/qualification/evaluate.mjs','src/utils/getAdultFacialScopeIssue.js']) {
  if (git('hash-object',resolve(root,file))!==git('rev-parse',snapshot+':'+file)) throw Error('Checkout differs from snapshot: '+file);
}
const scopeCheck=createRequire(import.meta.url)(resolve(root,'src/utils/getAdultFacialScopeIssue.js'));
const batches=manifest.map(([pr,base,head,ids])=>extractAdditions(read(base,'catalogQualificationEvidence'),read(head,'catalogQualificationEvidence'),ids.map(n=>'lookup:bioderma:'+n)));
const inputs={main,batches,formulas,listings,fingerprint};
const result=mergeEvidence(inputs);
const again=mergeEvidence({...inputs,main:result.evidence});
if (again.added.length || !equal(again.evidence,result.evidence)) throw Error('Idempotency failure');
const before=evaluateBatch({listings,formulas,approvals,evidenceById:main,scopeCheck});
const after=evaluateBatch({listings,formulas,approvals,evidenceById:result.evidence,scopeCheck});
const targets=new Set(batches.flatMap(Object.keys));
const targetRows=after.filter(r=>targets.has(r.lookupId));
if (targetRows.length!==16 || targetRows.some(r=>r.status!=='hold')) throw Error('Bioderma regression: expected 16 held products');
if (!equal(before.filter(r=>!targets.has(r.lookupId)),after.filter(r=>!targets.has(r.lookupId)))) throw Error('Unrelated evaluation changed');
if (!targetRows.find(r=>r.lookupId==='lookup:bioderma:1463')?.gaps.includes('existing_recheck_hold_requires_explicit_resolution')) throw Error('Existing recheck hold lost');
if (git('rev-parse','--verify',ref+'^{commit}')!==snapshot) throw Error('Main ref moved; retry');
console.log(JSON.stringify({snapshot,mainCount:Object.keys(main).length,mergedCount:Object.keys(result.evidence).length,approvalCount:approvals.length,added:result.added,duplicates:result.duplicates,sharedHashes:result.sharedHashes,approvalEffect:'none',targetRows:targetRows.map(({lookupId,status,gaps})=>({lookupId,status,gaps})),evidence:result.evidence},null,2));
