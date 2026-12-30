// A recommendation profile may leave the active catalog on formula recheck.
// Keep its saved numeric key only for an unambiguous, still-listed domestic SKU.
// Never copy the profile's ingredients, product claims or experience identity.
export function heldRoutineIds(entries, approvals, formulas, isExcluded) {
  const byKey = new Map();
  const occupied = new Set();
  for (const entry of entries) {
    if (Number.isSafeInteger(entry.id)) occupied.add(entry.id);
    else byKey.set(entry.id, byKey.has(entry.id) ? null : entry);
  }
  const retained = new Map();
  for (const record of approvals) {
    const { id, lookupId } = record;
    if (!Number.isSafeInteger(id) || id < 1 || occupied.has(id) ||
        !/^lookup:[a-z0-9]+:[a-z0-9-]+$/.test(lookupId) ||
        Object.hasOwn(formulas, lookupId) ||
        approvals.filter(other => other.id === id || other.lookupId === lookupId).length !== 1) continue;
    const p = byKey.get(lookupId);
    if (!p || !p.listingOnly || p.formulaVerified !== false || p.formulaLookupId || p.experienceLookupId ||
        (p.sourceMarket && p.sourceMarket !== "KR") || isExcluded(p) ||
        !p.name || p.name !== record.name || !p.brand || p.brand !== record.brand ||
        !p.volume || p.volume !== record.volume ||
        p.category !== (record.category === "cream" ? "moisturizer" : record.category) ||
        !p.officialUrl?.startsWith("https://") || p.officialUrl !== record.link) continue;
    retained.set(lookupId, id);
  }
  return retained;
}
