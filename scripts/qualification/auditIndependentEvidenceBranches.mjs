// Read-only, full-history evidence audit. Never writes an approval or evidence file.
// Caller must use a full checkout with the read-only remote available.
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
const paths=['scripts/qualification/evidence-batches','scripts/qualification/supplemental-observations','src/data/catalogQualificationEvidence.json','src/data/basicCareAlternateEvidence.json'];
const git=(args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});
const parseAt=(ref,path)=>JSON.parse(git(['show',ref+':'+path]));
const shared=paths[2];
export function auditIndependentEvidenceBranches({base,proposed='HEAD',expectedIds}){
 const before=parseAt(base,shared),after=parseAt(proposed,shared);
 const ids=Object.keys(after).filter(id=>!Object.hasOwn(before,id)).sort();
 if(!isDeepStrictEqual(ids,[...expectedIds].sort())||!ids.length)throw Error('Unexpected proposal additions relative to pinned main');
 const target=new Set(ids),remote=git(['ls-remote','--heads','origin']).trim().split('\n').filter(Boolean).map(line=>{
  const [sha,ref]=line.split('\t');if(!/^[0-9a-f]{40}$/.test(sha)||!ref?.startsWith('refs/heads/'))throw Error('Malformed remote branch snapshot');return {sha,ref};
 });
 if(remote.find(x=>x.ref==='refs/heads/main')?.sha!==base)throw Error('Main moved before historical audit');
 // Scan every current branch tip, including non-qualification branches. Dedup
 // by immutable tree/blob identity, not by file name or the branch title.
 const byCommit=new Map();
 for(const x of remote){if(!byCommit.has(x.sha))byCommit.set(x.sha,[]);byCommit.get(x.sha).push(x.ref);}
 const files=new Map();
 for(const [sha,refs] of byCommit){
  let raw;
  try{raw=git(['ls-tree','-r','-z','--full-tree',sha,'--',...paths]);}
  catch{throw Error('Remote tip not available in full checkout: '+refs.join(',')+' '+sha);}
  for(const entry of raw.split('\0').filter(Boolean)){
   const tab=entry.indexOf('\t'),meta=entry.slice(0,tab).split(' '),path=entry.slice(tab+1);
   if(meta[1]!=='blob'||!path.endsWith('.json'))continue;
   const key=meta[2]+'\0'+path;
   if(!files.has(key))files.set(key,{blob:meta[2],path,refs:new Set()});
   for(const ref of refs)files.get(key).refs.add(ref);
  }
 }
 const cache=new Map(),matches=[],conflicts=[];
 function rows(value,out,seen){
  if(!value||typeof value!=='object'||seen.has(value))return;
  seen.add(value);
  if(typeof value.lookupId==='string'&&target.has(value.lookupId))out.push({id:value.lookupId,row:value});
  for(const [k,v] of Object.entries(value)){
   if(target.has(k)&&v&&typeof v==='object'&&v.lookupId!==k)out.push({id:k,row:v});
   rows(v,out,seen);
  }
 }
 for(const f of files.values()){
  if(!cache.has(f.blob)){
   const raw=git(['cat-file','blob',f.blob]);
   if(!ids.some(id=>raw.includes(id)))cache.set(f.blob,[]);
   else{const found=[];rows(JSON.parse(raw),found,new Set());cache.set(f.blob,found);}
  }
  for(const {id,row} of cache.get(f.blob)){
   const supplemental=f.path.startsWith(paths[1]+'/'),alternate=f.path===paths[3];
   const type=supplemental?'supplemental_observation':alternate?'alternate_record':isDeepStrictEqual(row,after[id])?'exact_existing_copy':'different_formal_record';
   const info={id,path:f.path,blob:f.blob,formulaHash:row.formulaHash??null,type,branchCount:f.refs.size,exampleRefs:[...f.refs].sort().slice(0,3)};
   matches.push(info);
   if(!supplemental&&(alternate||type==='different_formal_record'))conflicts.push(info);
  }
 }
 const report={base,proposed:git(['rev-parse',proposed]).trim(),branchTips:remote.length,uniqueCommits:byCommit.size,distinctPathBlobs:files.size,distinctBlobs:cache.size,ids,matches,conflicts};
 return report;
}
