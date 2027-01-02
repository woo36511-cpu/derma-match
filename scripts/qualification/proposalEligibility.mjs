import { createHash } from 'node:crypto';

// Product-specific unresolved reviews from #1371, including #1254.
// Never release on a hash change. Remove an entry only after its own review.
export const holds = Object.freeze({
  'listed:04e414bd4bd8cd3eb1e85eb2': '#1254',
  'listed:0f1a9e7a250d849ada080372': '#1254',
  'listed:1aef618752cbac812a68cdea': '#1254',
  'listed:2d1f8c45a44a9aea119fbd23': '#1254',
  'listed:669e0a165326ad49e99ff7e1': '#1254',
  'listed:69452e0d1efa0e8c7ce62cb1': '#1254',
  'listed:d525733d04b3493172fc9b22': '#1254',
  'lookup:zeroid:325': '#1246',
  'listed:14cfa7f7ccc430692b6f411f': '#1276/#1277',
  'listed:ce642fff3f251d21694e96fa': '#1276/#1277',
  'listed:477cf58d2ccb29bbbe7ccf0e': '#1281',
  'listed:e5194f8ade0337eaa5c163dd': '#1281',
  'listed:5b6ec1f79a0bfefcede8c27c': '#1226',
  'listed:1c018ea0abcc29a014de0233': '#1283/#1297',
  'listed:df805afc6b4097e389cdd187': '#1283/#1297',
  // #1432: conflicting domestic SKU 45 disclosures and exfoliating use; exact label recheck required.
  'listed:3ece0d2bd67c03c9c2e2818a': '#1432',
});

export const digest = text => createHash('sha256').update(text).digest('hex');
export const ledgerText = ledger => JSON.stringify(ledger, null, 2) + '\n';

// Only subtract from a successful actual planner result. Keep the source
// artifact intact. Neither a historical branch nor an audit queue adds rows.
export function selectProposal(target, proposal, current, formulas) {
  if (!['basic','strict'].includes(target) || !Array.isArray(proposal?.added)) throw Error('Invalid proposal');
  const basic = target === 'basic';
  const field = basic ? 'registry' : 'approvals';
  const prior = basic ? current.records : current;
  const build = rows => basic ? {...current, records:[...prior,...rows]} : [...prior,...rows];
  if (!Array.isArray(prior) || JSON.stringify(proposal[field]) !== JSON.stringify(build(proposal.added))) {
    throw Error('Non-append proposal');
  }
  const seen = new Set(prior.map(r => r.lookupId));
  const added = [], held = [];
  for (const row of proposal.added) {
    const id = row.lookupId;
    if (typeof id !== 'string' || !id.trim() || seen.has(id)) throw Error('Duplicate or missing identity');
    seen.add(id);
    if (Object.hasOwn(holds,id)) {
      held.push({lookupId:id, reason:holds[id]});
      continue;
    }
    const f = formulas[id];
    const audit = basic ? row : row.catalogAudit;
    if (audit?.status !== (basic ? 'reviewed_basic' : 'reviewed') ||
        !Array.isArray(f?.ingredients) || !f.ingredients.length ||
        audit.formulaHash !== digest(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients]))) {
      throw Error('Missing, held or changed formula: ' + id);
    }
    added.push(row);
  }
  return {held, added, [field]:build(added)};
}
