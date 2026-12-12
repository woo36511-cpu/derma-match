import { evaluateBatch,fingerprint } from './evaluate.mjs';
import comparison from '../../src/utils/internalCompositionComparison.js';
import { classifyReviewCandidate } from './reviewCandidateIdentity.mjs';

// Recompute from the source inputs, never trust a previously exported draft.
// occupiedProducts must include the complete runtime catalog, including the
// separately reviewed sunscreen; approval IDs are reserved even when held.
export function proposeApprovals({listings,formulas,approvals,evidenceById={},alternateEvidenceById={},scopeCheck,occupiedProducts,eligibleCheck,basicRecords=[],allowUnknownTexture=true}) {
  if(typeof scopeCheck!=='function'||typeof eligibleCheck!=='function'||!Array.isArray(occupiedProducts))
    throw new Error('Runtime scope, eligibility and occupied catalog are required');
  const used=new Set(occupiedProducts.map(p=>String(p.id)));
  if(used.size!==occupiedProducts.length) throw new Error('Existing runtime ID collision');
  const approvalIds=new Set();
  const prior=new Set(approvals.map(p=>p.lookupId));
  for(const p of approvals){
    if(!Number.isSafeInteger(p.id)||p.id<1||approvalIds.has(p.id))throw new Error('Invalid approval ID');
    approvalIds.add(p.id);used.add(String(p.id));
  }
  let next=Math.max(0,...[...used].filter(s=>/^\d+$/.test(s)).map(Number))+1;
  const normalize=x=>String(x??'').normalize('NFKC').replace(/\s+/g,'').toLowerCase();
  const identity=p=>[normalize(p.brand),normalize(p.name),normalize(p.volume)].join('|');
  const identities=new Set([...occupiedProducts,...approvals].map(identity));
  const aliases=new Set([...occupiedProducts,...approvals].flatMap(p=>[p.id,p.lookupId,...(p.legacyLookupIds??[])].filter(x=>typeof x==='string')));
  const added=[],blocked=[],reviewQueue=[],deferred=[];
  const listingsById=new Map(listings.products.map(p=>[p.id,p]));
  const evaluations=evaluateBatch({listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck,allowUnknownTexture});
  for(const row of evaluations){
    if(row.status==='excluded'||row.status==='existing_reviewed')continue;
    const related=classifyReviewCandidate({lookupId:row.lookupId,formula:formulas[row.lookupId],listing:listingsById.get(row.lookupId),occupiedProducts:[...occupiedProducts,...added],approvals,basicRecords,formulas});
    if(related){deferred.push({lookupId:row.lookupId,...related});if(row.status==='ready_for_integration')blocked.push({lookupId:row.lookupId,reason:related.reason});continue;}
    if(row.status!=='ready_for_integration'){if(row.status==='hold')reviewQueue.push({lookupId:row.lookupId,category:formulas[row.lookupId]?.category,gaps:row.gaps});continue;}
    const d=row.draft;
    if(prior.has(row.lookupId)||aliases.has(row.lookupId)||identities.has(identity(d))){
      blocked.push({lookupId:row.lookupId,reason:'duplicate_or_existing_profile'});continue;
    }
    if(!Number.isSafeInteger(next))throw new Error('ID space exhausted');
    const profile={id:next,...d};
    if(!eligibleCheck(profile)){blocked.push({lookupId:row.lookupId,reason:'runtime_eligibility_rejected'});continue;}
    added.push(profile);used.add(String(next));next++;
    identities.add(identity(d));aliases.add(row.lookupId);
  }
  const internalComparison=comparison.buildInternalComparison({listings,formulas,scopeCheck,excludedIds:evaluations.filter(x=>x.status==='excluded').map(x=>x.lookupId)});
  const ready=evaluations.filter(x=>x.status==='ready_for_integration').map(x=>({lookupId:x.lookupId,formulaHash:x.formulaHash,approvalProposed:added.some(p=>p.lookupId===x.lookupId),blockReason:blocked.find(p=>p.lookupId===x.lookupId)?.reason??null}));
  const compositionResearchQueue=reviewQueue.map(x=>({lookupId:x.lookupId,formulaHash:fingerprint(formulas[x.lookupId]),category:x.category,gaps:x.gaps,composition:internalComparison.rows[x.lookupId]?.relative??null,grade:'C',approvalEffect:'none'}));
  return {added,blocked,approvals:[...approvals,...added],reviewQueue,deferred,internalComparison:{version:internalComparison.version,summary:internalComparison.summary,ready,compositionResearchQueue,approvalEffect:'none'}};
}
