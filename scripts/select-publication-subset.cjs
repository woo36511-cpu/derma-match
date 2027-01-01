// Every independent proposal starts on the same immutable checkout. Only the
// exact combination passing all regression checks is left for the slot writer.
const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync, appendFileSync } = require('node:fs');
const { CATALOG, PHOTOS, ALL } = require('./select-publication-lane.cjs');
const files = { photos: PHOTOS, search: CATALOG.slice(0,1), formulas: CATALOG.slice(1) };
const order = [
  ['photos','search','formulas'], ['photos','search'], ['photos','formulas'],
  ['search','formulas'], ['photos'], ['search'], ['formulas']
];
function check(paths, allowed) {
  for (const path of paths) if (!allowed.includes(path)) throw new Error('Outside publication scope: '+path);
}
function selectSubset(available, io) {
  check(io.changed(), []);
  const proposals = new Map();
  let failed = false;
  let searchVariant, additions;
  function reset() {
    check(io.changed(), ALL);
    io.restore(ALL);
    check(io.changed(), []);
  }
  function warn(message) {
    failed = true;
    io.log(message, true);
  }
  for (const lane of Object.keys(files)) {
    if (!available[lane]) {
      warn(lane+' input unavailable');
      continue;
    }
    const variants = lane === 'search' ? ['normal','additions'] : ['normal'];
    for (const variant of variants) {
      reset();
      const ok = io.prepare(lane,variant);
      const paths = io.changed();
      check(paths, files[lane]);
      // Preserve review-only evidence before any rollback, including failed preflight.
      if (lane === 'formulas' && paths.length && io.diagnose) {
        try { io.diagnose(ok); }
        catch (error) { io.log('Formula diagnostic failed: '+error.message, true); }
      }
      if (!ok) {
        warn(lane+' '+variant+' preparation or preflight failed');
        continue;
      }
      if (paths.length) {
        if (lane==='search') searchVariant=variant;
        proposals.set(lane, paths.map(p => [p,io.read(p)]));
        io.log(lane+' '+variant+' proposal ready');
      } else io.log(lane+' has no new changes');
      break;
    }
  }
  reset();
  if (!proposals.size && !failed) return 'no-op';
  for (const lanes of order) {
    if (!lanes.every(lane => proposals.has(lane))) continue;
    const retrySearch = lanes.includes('search') && searchVariant==='normal';
    for (const retry of retrySearch ? [false,true] : [false]) {
      reset();
      if (retry && additions===undefined) {
        // Late failures may reveal aliases not covered by fast preflight.
        const ok=io.prepare('search','additions');
        const paths=io.changed();
        check(paths,files.search);
        additions=ok && paths.length ? paths.map(p=>[p,io.read(p)]) : null;
        if (additions && additions[0][1]===proposals.get('search')[0][1]) additions=null;
        reset();
      }
      if (retry && !additions) continue;
      const proposal = lanes.flatMap(lane => retry && lane==='search' ? additions : proposals.get(lane));
      const assertUnchanged = () => {
        const changed = io.changed();
        check(changed, proposal.map(([p]) => p));
        if (changed.length !== proposal.length || proposal.some(([p,data]) => io.read(p)!==data))
          throw new Error('Proposal changed during validation');
      };
      for (const [path,data] of proposal) io.write(path,data);
      assertUnchanged();
      const valid = io.validate(lanes);
      assertUnchanged();
      if (valid) {
        const excluded = [...proposals.keys()].filter(x => !lanes.includes(x));
        if (excluded.length) warn('Deferred after regression: '+excluded.join(', '));
        return lanes.join('+');
      }
      warn('Regression failed for '+lanes.join('+'));
    }
  }
  reset();
  throw new Error('No validated change; at least one lane failed');
}

const discovery = 'discovery/official-brand-discovery.json';
const formulas = 'formula/official-formula-review.json';
function run(cmd,...args) {
  const env={...process.env,CI:'true'};
  delete env.ROUTINE_BRAND_DIRECTORY;
  if (args[0]==='scripts/publish-brand-search-snapshot.mjs' && env.SEARCH_DIRECTORY)
    env.ROUTINE_BRAND_DIRECTORY=env.SEARCH_DIRECTORY;
  const r = spawnSync(cmd,args,{stdio:'inherit',env});
  return !r.error && r.status === 0;
}
function git(...args) {
  const r = spawnSync('git',args,{encoding:'utf8'});
  if (r.error || r.status !== 0) throw new Error('git '+args[0]+' failed: '+(r.error||r.stderr));
  return r.stdout;
}
function preflight(...paths) {
  return run('npm','test','--','--watchAll=false','--runInBand','--runTestsByPath',...paths);
}
function audit(lanes) {
  return run('node','scripts/audit-product-catalog.cjs','product-catalog-audit.json',
    lanes.includes('search') ? discovery : '', lanes.includes('formulas') ? formulas : '');
}
function prepare(lane,variant) {
  if (lane==='photos') return run('bash','scripts/stage-publication-photos.sh');
  if (lane==='search') {
    return run('node','scripts/publish-brand-search-snapshot.mjs',discovery,CATALOG[0]) &&
      (variant!=='additions' || run('node','scripts/stage-search-additions.mjs')) &&
      audit([lane]) && preflight('src/utils/aromaticaDomesticLookup.test.js',
        'src/utils/graymelinRetailCoverage.test.js','src/utils/catalogExpansion.test.js');
  }
  return run('node','scripts/publish-survey-formulas.mjs',formulas) && audit([lane]) &&
    preflight('src/utils/basicCareQualificationProposal.test.js',
      'src/utils/basicCareApprovedOptions.test.js','src/utils/catalogExpansion.test.js');
}
function log(message,warning=false) {
  console.log((warning?'::warning::':'')+message);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,'- '+message+'\n');
}
if (require.main===module) {
  const result = selectSubset({
    search: process.env.SEARCH_READY==='true',
    formulas: process.env.FORMULAS_READY==='true',
    photos: process.env.PHOTOS_READY==='true'
  },{
    changed:()=>git('diff','--name-only','-z','HEAD','--').split('\0').filter(Boolean),
    restore:paths=>git('restore','--source=HEAD','--staged','--worktree','--',...paths),
    read:path=>readFileSync(path,'utf8'),
    write:(path,data)=>writeFileSync(path,data),
    prepare,log,
    diagnose:ok=>{
      if (!process.env.DIAGNOSTIC_OUTPUT) return;
      if (!run('node','scripts/catalog-publication-diagnostics.cjs',formulas,process.env.DIAGNOSTIC_OUTPUT,String(ok)))
        throw new Error('review-only diagnostic was not written');
    },
    validate:lanes=>{
      if (lanes.some(x=>x!=='photos') && !audit(lanes)) return false;
      if (lanes.length>1 && lanes.includes('photos') &&
          !run('bash','scripts/stage-publication-photos.sh','--check-proposal')) return false;
      return run('bash','scripts/validate-publication.sh');
    }
  });
  log('Validated publication: '+result);
}
module.exports={selectSubset,files};
