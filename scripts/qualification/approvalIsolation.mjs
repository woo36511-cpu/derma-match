import {approvalRegistryBlockers} from './approvalQueue.mjs';

export const registryPaths=Object.freeze({
 strict:'src/data/catalogRecommendationApprovals.json',
 basic:'src/data/basicCareRecommendationApprovals.json',
});
const normalized=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,''):'';
const keyed=x=>Array.isArray(x)?x:x?.records;
function indexRows(rows){
 if(!Array.isArray(rows))throw Error('Approval snapshot not a registry');
 const out=new Map();
 for(const row of rows){
  if(typeof row?.lookupId!=='string'||!row.lookupId||out.has(row.lookupId))throw Error('Registry identity incomplete or duplicated');
  out.set(row.lookupId,row);
 }
 return out;
}
export function changedRegistryRows(before,after){
 const a=indexRows(keyed(before)),b=indexRows(keyed(after)),out=[];
 for(const id of new Set([...a.keys(),...b.keys()])){
  if(JSON.stringify(a.get(id))===JSON.stringify(b.get(id)))continue;
  if(a.has(id))out.push({side:'before',row:a.get(id)});
  if(b.has(id))out.push({side:'after',row:b.get(id)});
 }
 return out;
}
export function changedIdentityRows(before,after){
 if(!before||!after||Array.isArray(before)||Array.isArray(after)||typeof before!=='object'||typeof after!=='object')throw Error('Identity snapshot incomplete');
 const out=[];
 for(const lookupId of new Set([...Object.keys(before),...Object.keys(after)])){
  if(JSON.stringify(before[lookupId])===JSON.stringify(after[lookupId]))continue;
  if(Object.hasOwn(before,lookupId))out.push({side:'before',row:{...before[lookupId],lookupId}});
  if(Object.hasOwn(after,lookupId))out.push({side:'after',row:{...after[lookupId],lookupId}});
 }
 return out;
}
// Equal ingredient sequences are only a conservative collision signal, never
// proof that two concentrations, variants, or prescriptions are equivalent.
function identityKeys(row,formula){
 if(typeof row?.lookupId!=='string'||!row.lookupId)throw Error('Missing lookup identity');
 const keys=new Set(['id:'+row.lookupId]);
 for(const hash of [row.formulaHash,formula?.formulaHash])if(typeof hash==='string'&&hash)keys.add('hash:'+hash);
 for(const value of [row.name,formula?.name])if(normalized(value))keys.add('name:'+normalized(value));
 for(const value of [row.sourceUrl,formula?.sourceUrl])if(normalized(value))keys.add('url:'+normalized(value));
 const ingredients=row.fullIngredients??row.ingredients??formula?.ingredients;
 if(Array.isArray(ingredients)&&ingredients.length&&ingredients.every(x=>normalized(x)))keys.add('ingredients:'+JSON.stringify(ingredients.map(normalized)));
 return keys;
}
export function isolateApprovalCandidates(prs,{target,added,formulas,readOpposite,stageWhenBlocked=false}){
 if(!Object.hasOwn(registryPaths,target)||!Array.isArray(added)||!formulas||typeof readOpposite!=='function')throw Error('Approval isolation inputs incomplete');
 // Reuse the established incomplete-list checks; same-file serialization remains.
 const registryPRs=new Set(approvalRegistryBlockers(prs));
 const same=prs.filter(p=>registryPRs.has(p.number)&&p.files.some(f=>f.path===registryPaths[target])).map(p=>p.number);
 if(same.length&&!stageWhenBlocked)return {blockers:same,eligible:[],excluded:[]};
 const other=target==='basic'?'strict':'basic',opposite=prs.filter(p=>registryPRs.has(p.number)&&p.files.some(f=>f.path===registryPaths[other]));
 // Same-ledger writes remain serialized. For a review-only snapshot, also
 // inspect their actual changed identities rather than discarding all candidates.
 const sources=[...opposite.map(pr=>({pr,kind:other})),...prs.filter(pr=>same.includes(pr.number)).map(pr=>({pr,kind:target}))];
 const conflicts=sources.map(({pr,kind})=>{
  const changed=readOpposite(pr,kind);
  if(!Array.isArray(changed))throw Error('Opposite registry identity snapshot incomplete: '+pr.number);
  const keys=new Set();
  for(const entry of changed){
   const identity=identityKeys(entry.row,entry.formula);
   if(identity.size===1)throw Error('Unresolved opposite registry identity: '+pr.number);
   for(const k of identity)keys.add(k);
  }
  return {number:pr.number,keys};
 });
 const eligible=[],excluded=[];
 for(const row of added){
  const formula=formulas[row.lookupId];
  if(!formula||!Array.isArray(formula.ingredients)||!formula.ingredients.length)throw Error('Candidate formula missing: '+row.lookupId);
  const keys=identityKeys(row,formula);
  const matching=conflicts.filter(c=>[...keys].some(k=>c.keys.has(k))).map(c=>c.number);
  if(matching.length)excluded.push({lookupId:row.lookupId,prs:matching});
  else eligible.push(row);
 }
 if(same.length)return {blockers:same,eligible:[],excluded,staged:eligible};
 return {blockers:[],eligible,excluded};
}
