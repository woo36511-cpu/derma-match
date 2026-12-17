// Bounded retries after forward main movement, only for the isolated photo lane.
const { spawnSync } = require('node:child_process');
const PHOTO_PATHS = ['src/data/officialProductPhotos.json','src/data/productPhotoSources.json'];
function slotAt(ms) {
  return new Date((Math.floor((ms/1000-4500)/21600)*21600+4500)*1000).toISOString().slice(0,16)+'Z';
}
function assertPhotos(paths) {
  if (!paths.length || paths.some(p=>!PHOTO_PATHS.includes(p))) throw new Error('Retry is restricted to a nonempty photo-only diff');
}
function retryPhotoPublication(slot, io) {
  if (io.slot() !== slot) throw new Error('Publication slot expired');
  assertPhotos(io.initialPaths());
  const base=io.initialBase();
  let fresh=io.fetchMain();
  if (fresh===base || !io.isDescendant(base,fresh)) throw new Error('No safe forward main movement; original push failure remains');
  // Rebuild from the latest main on every attempt; never carry a stale photo delta.
  for (let attempt=1; attempt<=3; attempt++) {
    if (io.used(fresh,slot)) return 'slot_already_used';
    io.checkout(fresh);
    io.install();
    io.pin();
    io.validate();
    assertPhotos(io.changed());
    if (io.slot()!==slot) throw new Error('Publication slot expired during revalidation');
    const checked=io.fetchMain();
    if (io.used(checked,slot)) return 'slot_already_used';
    if (checked!==fresh) {
      if (!io.isDescendant(fresh,checked)) throw new Error('Main history rewritten during revalidation');
      if (attempt===3) throw new Error('Main advanced again during fresh validation; retry exhausted');
      // Only the validated photo files may be dirty. Discard them before moving base.
      io.discard();
      fresh=checked;
      continue;
    }
    if (io.slot()!==slot) throw new Error('Publication slot expired before commit');
    io.commit(slot);
    try {
      io.push(); // ordinary fast-forward only
      return 'retried';
    } catch (error) {
      const advanced=io.fetchMain();
      if (io.used(advanced,slot)) return 'slot_already_used';
      if (advanced===fresh || !io.isDescendant(fresh,advanced) || attempt===3) throw error;
      if (io.slot()!==slot) throw new Error('Publication slot expired after rejected push');
      fresh=advanced;
    }
  }
  throw new Error('Photo publication retry exhausted');
}
function command(cmd,args,options={}) {
  const r=spawnSync(cmd,args,{encoding:'utf8',stdio:options.capture?'pipe':'inherit',env:options.env||process.env});
  if(r.error||r.status!==0) throw new Error(cmd+' '+args[0]+' failed: '+(r.error||r.stderr||r.status));
  return (r.stdout||'').trim();
}
function main() {
  const git=(...args)=>command('git',args,{capture:true});
  const paths=(...args)=>git(...args).split('\0').filter(Boolean);
  const run=(cmd,args,env)=>command(cmd,args,{env});
  const slot=process.env.PUBLICATION_SLOT;
  if(!slot) throw new Error('Missing publication slot');
  const result=retryPhotoPublication(slot,{
    slot:()=>slotAt(Date.now()),
    initialPaths:()=>paths('diff','--name-only','-z','HEAD^','HEAD','--'),
    initialBase:()=>git('rev-parse','HEAD^'),
    fetchMain:()=>{run('git',['fetch','--no-tags','origin','refs/heads/main']);return git('rev-parse','FETCH_HEAD');},
    isDescendant:(a,b)=>{try{git('merge-base','--is-ancestor',a,b);return true;}catch{return false;}},
    used:(sha,s)=>git('log',sha,'--format=%s','--fixed-strings','--grep=Catalog six-hour publication '+s).split('\n').includes('Catalog six-hour publication '+s),
    checkout:sha=>run('git',['checkout','--detach',sha]),
    discard:()=>run('git',['restore','--source=HEAD','--staged','--worktree','--',...PHOTO_PATHS]),
    install:()=>run('npm',['ci']),
    pin:()=>run('bash',['scripts/pin-publication-photo-evidence.sh']),
    validate:()=>run('node',['scripts/select-publication-lane.cjs'],{...process.env,CATALOG_PREPARED:'false'}),
    changed:()=>paths('diff','--name-only','-z','HEAD','--'),
    commit:s=>{run('git',['add','--',...PHOTO_PATHS]);run('git',['commit','-m','Catalog six-hour publication '+s]);},
    push:()=>run('git',['push','origin','HEAD:main']),
  });
  console.log('Photo publication retry: '+result);
}
if(require.main===module) main();
module.exports={retryPhotoPublication,slotAt,PHOTO_PATHS};
