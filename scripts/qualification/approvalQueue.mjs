const registries=new Set(['src/data/catalogRecommendationApprovals.json','src/data/basicCareRecommendationApprovals.json']);

// Fail closed on potentially truncated GraphQL file or PR lists. Do not
// mistake a research-only branch name for an approval, or miss a renamed PR.
export function approvalRegistryBlockers(prs){
 if(!Array.isArray(prs)||prs.length>=1000)throw Error('Open PR list incomplete');
 const blockers=[];
 for(const pr of prs){
  if(!Number.isInteger(pr.number)||!Array.isArray(pr.files)||pr.files.length>=100||
     pr.files.some(f=>typeof f?.path!=='string'||!f.path))throw Error('PR file list incomplete; review manually');
  if(pr.files.some(f=>registries.has(f.path)))blockers.push(pr.number);
 }
 return blockers;
}

export function buildPriorityQueue(result,formulas,limit=12,knownBlockers={}){
 return ['cleanser','toner','serum','moisturizer'].map(category=>{
  const pending=result.needsEvidence.filter(x=>x.category===category);
  const actionable=pending.filter(x=>!knownBlockers[x.lookupId]);
  const deferred=pending.filter(x=>knownBlockers[x.lookupId]).map(x=>({...x,name:formulas[x.lookupId].name,reason:knownBlockers[x.lookupId]}));
  const byGap=new Map(),missingCounts={};
  for(const x of pending){
   for(const field of x.missing)missingCounts[field]=(missingCounts[field]??0)+1;
  }
  for(const x of actionable){
   const count=x.missing.length,brand=x.lookupId.split(':')[1];
   if(!byGap.has(count))byGap.set(count,new Map());
   const brands=byGap.get(count);
   if(!brands.has(brand))brands.set(brand,[]);
   brands.get(brand).push({...x,name:formulas[x.lookupId].name,sourceUrl:formulas[x.lookupId].sourceUrl});
  }
  const next=[];
  for(const count of [...byGap.keys()].sort((a,b)=>a-b)){
   const queues=[...byGap.get(count).entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,rows])=>rows.sort((a,b)=>a.lookupId.localeCompare(b.lookupId)));
   for(let i=0;queues.some(q=>q.length>i)&&next.length<limit;i++)
    for(const q of queues)if(q[i]&&next.length<limit)next.push(q[i]);
  }
  const blockedReasons={};
  for(const x of result.blocked)if(formulas[x.lookupId]?.category===category)blockedReasons[x.reason]=(blockedReasons[x.reason]??0)+1;
  return {category,pending:pending.length,added:result.added.filter(x=>formulas[x.lookupId].category===category).length,
   actionable:actionable.length,deferredCount:deferred.length,deferred,
   reviewOnly:actionable.filter(x=>x.missing.length===1&&x.missing[0]==='explicit_category_safety_review').length,
   missingCounts,blockedReasons,next};
 });
}
