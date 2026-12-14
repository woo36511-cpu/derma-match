import officialAliases from '../../src/utils/reviewedOfficialSourceAlias.js';
import { isDeepStrictEqual as equal } from 'node:util';
import qualificationAvailabilityBlocked from '../../src/utils/qualificationAvailabilityBlocked.js';
import isReviewedInternalFit from '../../src/utils/reviewedInternalFit.js';
import { validHolisticFact } from './holisticReview.mjs';

const own = (o, k) => Object.hasOwn(o, k);
const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const idPattern = /^lookup:[a-z0-9_-]+:[a-z0-9_-]+$/i;
// Same exact syntax as buildListedBridge; all domestic identity/hash guards remain.
const listedIdPattern = /^listed:[a-f0-9]{20,24}$/;
const factKeys = new Set(['facialUse','useDirections','texture','tolerabilityReview','role','fitBand','riskResolution','rinseComfort','sunProtection','skinTarget','routineFormat','precautions']);
const fail = (id, reason) => { throw new Error(id + ': ' + reason); };

// Only additions in the reviewed PR are eligible; inherited records are not replayed.
export function extractAdditions(base, head, expectedIds, expectedAmendments = {}) {
  if (!object(base) || !object(head) || new Set(expectedIds).size !== expectedIds.length) fail('PR','invalid snapshot or IDs');
  if (!object(expectedAmendments)) fail('PR','invalid amendment manifest');
  const amendments = {};
  for (const [id, row] of Object.entries(base)) {
    if (!own(head,id)) fail(id,'PR modifies or deletes existing evidence');
    if (equal(row,head[id])) continue;
    const next=head[id];
    if (!object(next)||!object(row.facts)||!object(next.facts)) fail(id,'PR modifies existing evidence');
    const {facts:oldFacts,...oldMeta}=row,{facts:newFacts,...newMeta}=next;
    if (!equal(oldMeta,newMeta)||Object.entries(oldFacts).some(([k,v])=>!own(newFacts,k)||!equal(v,newFacts[k]))) fail(id,'PR modifies or deletes existing evidence');
    const fields=Object.keys(newFacts).filter(k=>!own(oldFacts,k)).sort();
    if (!own(expectedAmendments,id)||!Array.isArray(expectedAmendments[id])||!equal(fields,[...expectedAmendments[id]].sort())||!fields.length) fail(id,'unexpected amendment field set');
    amendments[id]=next;
  }
  if (!equal(Object.keys(amendments).sort(),Object.keys(expectedAmendments).sort())) fail('PR','unexpected amendment ID set');
  const delta = Object.fromEntries(Object.entries(head).filter(([id]) => !own(base,id)));
  if (!equal(Object.keys(delta).sort(), [...expectedIds].sort())) fail('PR','unexpected addition set');
  return {...delta,...amendments};
}

// fingerprint must be the unchanged export from evaluate.mjs in production.
// Pure function: no file writes or approval mutations.
export function mergeEvidence({main,batches,formulas,listings,fingerprint}) {
  if (!object(main) || !object(formulas) || typeof fingerprint !== 'function') fail('input','invalid inputs');
  const index = new Map();
  for (const p of listings.products) {
    if (index.has(p.id)) fail(p.id,'duplicate listing');
    index.set(p.id,p);
  }
  const excluded = new Set((listings.discontinued ?? []).map(p=>p.id));
  const merged = new Map(Object.entries(structuredClone(main)));
  const added = [], updated = [], addedFacts = [], duplicates = [];
  const groups = new Map();
  for (const batch of batches) {
    if (!object(batch)) fail('batch','not an object');
    for (const [id,e] of Object.entries(batch)) {
      if (!groups.has(id)) groups.set(id,[]);
      groups.get(id).push(e);
    }
  }
  function validate(id,e) {
      const f = own(formulas,id) ? formulas[id] : undefined;
      const p = index.get(id);
      if ((!idPattern.test(id) && !listedIdPattern.test(id)) || !object(e) || e.lookupId !== id) fail(id,'ID mismatch');
      if (!p || !f || excluded.has(id) || qualificationAvailabilityBlocked(p,e) || (p.sourceMarket && p.sourceMarket !== 'KR')) fail(id,'missing or inactive domestic identity');
      if (p.name !== f.name || p.category !== f.category || !p.volume || p.volume !== f.volume || p.officialUrl !== f.sourceUrl || !/^https:\/\//.test(f.sourceUrl) || !Number.isFinite(Date.parse(f.checkedAt)) || !Array.isArray(f.ingredients) || !f.ingredients.length || f.ingredients.some(x=>typeof x !== 'string' || !x.trim())) fail(id,'formula identity mismatch');
      if (!/^[a-f0-9]{64}$/.test(e.formulaHash) || e.formulaHash !== fingerprint(f)) fail(id,'stale or invalid formula hash');
      const aliasRow=officialAliases.reviewedOfficialAliasRow({id,formula:f,hash:e.formulaHash,row:e});
      if (!object(e.facts) || !object(e.observations) || (e.observations.sourceUrl !== f.sourceUrl && !aliasRow) || !Number.isFinite(Date.parse(e.observations.checkedAt))) fail(id,'invalid evidence metadata');
      if (Object.keys(e).some(k=>!['lookupId','formulaHash','facts','observations'].includes(k))) fail(id,'unexpected evidence field');
      for (const [key,x] of Object.entries(e.facts)) {
        if (!factKeys.has(key) || !object(x) || (x.sourceUrl !== f.sourceUrl && !aliasRow) || (x.sourceType !== 'official_domestic_product_page' && !(key==='fitBand' && isReviewedInternalFit(x,e.formulaHash))) || x.verification !== 'reviewed' || typeof x.quote !== 'string' || !x.quote.trim() || !Number.isFinite(Date.parse(x.checkedAt)) || !own(x,'value')) fail(id,'invalid fact '+key);
        if(['skinTarget','routineFormat','precautions'].includes(key)&&!validHolisticFact(key,x))fail(id,'invalid holistic fact '+key);
      }
  }
  for (const id of [...groups.keys()].sort()) {
    const rows=groups.get(id),old=merged.get(id);
    for (const row of rows) validate(id,row);
    if (old && old.formulaHash!==rows[0].formulaHash) fail(id,'existing formula version conflict');
    if (old) validate(id,old);
    const seed=old??rows[0];
    for (const row of rows) if (!equal(seed.observations,row.observations)) fail(id,'different evidence metadata: manual review required');
    const combined=structuredClone(seed);
    for (const key of [...new Set(rows.flatMap(r=>Object.keys(r.facts)))].sort()) {
      const values=rows.filter(r=>own(r.facts,key)).map(r=>r.facts[key]);
      const anchor=own(combined.facts,key)?combined.facts[key]:values[0];
      if (values.some(v=>!equal(v.value,anchor.value))) fail(id,'fact_value_conflict:'+key);
      if (values.some(v=>!equal(v,anchor))) fail(id,'same_value_different_provenance:'+key);
      if (!own(combined.facts,key)) combined.facts[key]=structuredClone(anchor);
    }
    validate(id,combined);
    if (!old) {
      combined.facts=Object.fromEntries(Object.keys(combined.facts).sort().map(k=>[k,combined.facts[k]]));
      merged.set(id,combined);added.push(id);
      // Preserve legacy duplicate counts for identical new-row replays in one batch.
      if (rows.length>1 && rows.every(r=>equal(r,rows[0]))) duplicates.push(id);
    } else {
      const fields=Object.keys(combined.facts).filter(k=>!own(old.facts,k)).sort();
      if (fields.length) {
        merged.set(id,combined);updated.push(id);addedFacts.push(...fields.map(field=>({id,field})));
      } else duplicates.push(id);
    }
  }
  const evidence = Object.fromEntries([...Object.keys(main),...added.sort()].map(id=>[id,merged.get(id)]));
  const byHash = new Map();
  for (const [id,e] of Object.entries(evidence)) {
    if (!e?.formulaHash) continue;
    const ids = byHash.get(e.formulaHash) ?? [];
    ids.push(id); byHash.set(e.formulaHash,ids);
  }
  const sharedHashes = [...byHash].filter(([,ids])=>ids.length>1)
    .map(([formulaHash,ids])=>({formulaHash,ids:ids.sort()}))
    .sort((a,b)=>a.formulaHash.localeCompare(b.formulaHash));
  return { evidence, added, updated, addedFacts, duplicates:duplicates.sort(), sharedHashes, approvalEffect:'none' };
}
