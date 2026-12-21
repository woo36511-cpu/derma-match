// One publication slot, two isolated candidate lanes. Never bypass full regression.
const { spawnSync } = require('node:child_process');
const CATALOG = ['src/data/routineLookupExpansion.json','src/data/verifiedRoutineFormulas.json','src/data/formulaRecheckArchive.json'];
const PHOTOS = ['src/data/officialProductPhotos.json','src/data/productPhotoSources.json'];
const ALL = [...CATALOG,...PHOTOS];

function assertScope(paths, allowed) {
  if (paths.some(p => !allowed.includes(p))) throw new Error('Unexpected tracked changes: '+paths.filter(p=>!allowed.includes(p)).join(', '));
}

function selectLane(prepared, io) {
  assertScope(io.changed(), ALL);
  let failure = 'Catalog preparation unavailable or failed';
  if (prepared) {
    const catalogChanged = io.changed().some(p => CATALOG.includes(p));
    const staged = io.stage();
    assertScope(io.changed(), ALL);
    if (staged && io.validate()) {
      assertScope(io.changed(), ALL);
      if (!io.changed().length) {
        io.log('No validated catalog or photo delta; publication is a no-op');
        return 'no-op';
      }
      return 'combined';
    }
    failure = staged ? 'Combined catalog regression failed' : 'Combined photo staging failed';
    if (!catalogChanged) throw new Error(failure+' without a separate catalog change; publication blocked');
    io.log(failure+'; retry on unchanged main with photos only');
  } else {
    io.log('Catalog preparation unavailable or failed; try photos only');
  }
  io.restore(ALL);
  if (io.changed().length) throw new Error('Baseline restore incomplete; publication blocked');
  if (!io.stage()) throw new Error('Photo-only staging failed');
  assertScope(io.changed(), PHOTOS);
  if (!io.changed().length) throw new Error(failure+'; No photo changes available for isolated publication; publication blocked');
  if (!io.validate()) throw new Error('Photo-only full regression failed; publication blocked');
  assertScope(io.changed(), PHOTOS);
  if (!io.changed().length) throw new Error('Validated photo change disappeared');
  return 'photo-only';
}
function git(args) {
  const r=spawnSync('git',args,{encoding:'utf8'});
  if(r.error || r.status!==0) throw new Error('git '+args[0]+' failed: '+(r.error||r.stderr));
  return r.stdout;
}
function run(path) {
  const r=spawnSync('bash',['-euo','pipefail',path],{stdio:'inherit',env:process.env});
  if(r.error) throw r.error;
  return r.status===0;
}
if (require.main===module) {
  const mode=selectLane(process.env.CATALOG_PREPARED==='true',{
    changed:()=>git(['diff','--name-only','-z','HEAD','--']).split('\0').filter(Boolean),
    restore:paths=>git(['restore','--source=HEAD','--staged','--worktree','--',...paths]),
    stage:()=>run('scripts/stage-publication-photos.sh'),
    validate:()=>run('scripts/validate-publication.sh'),
    log:console.log,
  });
  console.log('Validated publication lane: '+mode);
}
module.exports={selectLane,CATALOG,PHOTOS,ALL};
