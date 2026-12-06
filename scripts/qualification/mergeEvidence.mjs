import { isDeepStrictEqual as equal } from 'node:util';
import qualificationAvailabilityBlocked from '../../src/utils/qualificationAvailabilityBlocked.js';

const own = (o, k) => Object.hasOwn(o, k);
const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const idPattern = /^lookup:[a-z0-9_-]+:[a-z0-9_-]+$/i;
const factKeys = new Set(['facialUse','useDirections','texture','tolerabilityReview','role','fitBand','riskResolution','rinseComfort','sunProtection']);
const fail = (id, reason) => { throw new Error(id + ': ' + reason); };

// Only additions in the reviewed PR are eligible; inherited records are not replayed.
export function extractAdditions(base, head, expectedIds) {
  if (!object(base) || !object(head) || new Set(expectedIds).size !== expectedIds.length) fail('PR','invalid snapshot or IDs');
  for (const [id, row] of Object.entries(base)) {
    if (!own(head,id) || !equal(row,head[id])) fail(id,'PR modifies or deletes existing evidence');
  }
  const delta = Object.fromEntries(Object.entries(head).filter(([id]) => !own(base,id)));
  if (!equal(Object.keys(delta).sort(), [...expectedIds].sort())) fail('PR','unexpected addition set');
  return delta;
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
  const added = [], duplicates = [];
  for (const batch of batches) {
    if (!object(batch)) fail('batch','not an object');
    for (const [id,e] of Object.entries(batch)) {
      const f = own(formulas,id) ? formulas[id] : undefined;
      const p = index.get(id);
      if (!idPattern.test(id) || !object(e) || e.lookupId !== id) fail(id,'ID mismatch');
      if (!p || !f || excluded.has(id) || qualificationAvailabilityBlocked(p,e) || (p.sourceMarket && p.sourceMarket !== 'KR')) fail(id,'missing or inactive domestic identity');
      if (p.name !== f.name || p.category !== f.category || !p.volume || p.volume !== f.volume || p.officialUrl !== f.sourceUrl || !/^https:\/\//.test(f.sourceUrl) || !Number.isFinite(Date.parse(f.checkedAt)) || !Array.isArray(f.ingredients) || !f.ingredients.length || f.ingredients.some(x=>typeof x !== 'string' || !x.trim())) fail(id,'formula identity mismatch');
      if (!/^[a-f0-9]{64}$/.test(e.formulaHash) || e.formulaHash !== fingerprint(f)) fail(id,'stale or invalid formula hash');
      if (!object(e.facts) || !object(e.observations) || e.observations.sourceUrl !== f.sourceUrl || !Number.isFinite(Date.parse(e.observations.checkedAt))) fail(id,'invalid evidence metadata');
      if (Object.keys(e).some(k=>!['lookupId','formulaHash','facts','observations'].includes(k))) fail(id,'unexpected evidence field');
      for (const [key,x] of Object.entries(e.facts)) {
        if (!factKeys.has(key) || !object(x) || x.sourceUrl !== f.sourceUrl || x.sourceType !== 'official_domestic_product_page' || x.verification !== 'reviewed' || typeof x.quote !== 'string' || !x.quote.trim() || !Number.isFinite(Date.parse(x.checkedAt)) || !own(x,'value')) fail(id,'invalid fact '+key);
      }
      if (merged.has(id)) {
        const old = merged.get(id);
        if (old.formulaHash !== e.formulaHash) fail(id,'existing formula version conflict');
        if (!equal(old,e)) fail(id,'same formula, different evidence: manual review required');
        duplicates.push(id);
      } else {
        merged.set(id,structuredClone(e));
        added.push(id);
      }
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
  return { evidence, added, duplicates:duplicates.sort(), sharedHashes, approvalEffect:'none' };
}
