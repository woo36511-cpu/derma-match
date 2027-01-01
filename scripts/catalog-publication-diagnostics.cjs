const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {isDeepStrictEqual} = require('node:util');

function summarize(before, after, archive, report) {
  for (const [name, value] of Object.entries({before, after, archive, report})) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid '+name);
  }
  const removed = Object.keys(before).filter(id => !Object.hasOwn(after,id)).sort();
  const added = Object.keys(after).filter(id => !Object.hasOwn(before,id)).sort();
  const changed = Object.keys(before).filter(id => Object.hasOwn(after,id) && !isDeepStrictEqual(before[id],after[id])).sort();
  const recheck = removed.map(id => {
    const entry = archive.products?.[id], hold = entry?.latestRecheck, review = report.products?.[id];
    return {id, reason:hold?.reason ?? null, failureReason:hold?.failureReason ?? review?.failureReason ?? null,
      reviewStatus:review?.status ?? null, declarationState:review?.declarationState ?? null,
      reviewAttemptedAt:review?.attemptedAt ?? null, savedCheckedAt:before[id]?.checkedAt ?? null,
      archived:entry?.eligibility === 'review_only' && entry.currentlyActive === false &&
        Object.values(entry.versions ?? {}).some(v => isDeepStrictEqual(v.previousVerified,before[id]))};
  });
  return {before:Object.keys(before).length,after:Object.keys(after).length,added,changed,recheck};
}
if(require.main === module){
  const [reportPath,outputPath,preflight] = process.argv.slice(2);
  if(!reportPath || !outputPath) throw Error('Expected report and output paths');
  const path = 'src/data/verifiedRoutineFormulas.json';
  const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
  const before = JSON.parse(execFileSync('git',['show','HEAD:'+path],{encoding:'utf8',maxBuffer:64*1024*1024}));
  const result = summarize(before,read(path),read('src/data/formulaRecheckArchive.json'),read(reportPath));
  fs.writeFileSync(outputPath,JSON.stringify({schemaVersion:1,purpose:'review_only_not_recommendation',head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),discoveryRun:process.env.DISCOVERY_RUN || null,formulaRun:process.env.FORMULA_RUN || null,preflightPassed:preflight==='true',...result},null,2)+'\n');
  console.log(JSON.stringify({before:result.before,after:result.after,added:result.added.length,changed:result.changed.length,recheck:result.recheck.length,missingArchive:result.recheck.filter(x=>!x.archived).length}));
}
module.exports={summarize};
