// Read-only release gate. No photo map writes or deployment.
function assess(rows, photos, records) {
  const byId = new Map(rows.map(p => [String(p.id), p]));
  const seenIds = new Set(), urls = new Set(Object.values(photos)), hashes = new Set();
  const results = [];
  for (const r of records) {
    const id = String(r.id), p = byId.get(id), reasons = [];
    if (seenIds.has(id)) reasons.push("duplicate_record");
    seenIds.add(id);
    if (!p || p.name !== r.name || p.volume !== r.volume) reasons.push("catalog_identity_changed");
    if (photos[id]) reasons.push("existing_photo_preserved");
    if (r.status !== "approved") reasons.push("not_approved");
    if (r.reuseProhibited || r.takedownRequested || /prior_permission|explicit_unauthorized|restricts_off_service|prohibited|takedown/i.test(r.rightsStatus || "")) reasons.push("source_reuse_restricted");
    if (typeof r.image !== "string" || !/^https:\/\/[^/\s]+\/\S+$/.test(r.image)) reasons.push("invalid_image_url");
    if (urls.has(r.image)) reasons.push("duplicate_url");
    if (r.binaryHashVerified !== true || !/^[a-f0-9]{64}$/.test(r.sha256 || "")) reasons.push("binary_unverified");
    if (hashes.has(r.sha256)) reasons.push("duplicate_hash");
    if (r.productionBrowserVerified !== true && r.previewBrowserVerified !== true) reasons.push("browser_unverified");
    if (r.variantVerified !== true || r.singleProductVerified !== true) reasons.push("packaging_unverified");
    if (r.image) urls.add(r.image);
    if (r.sha256) hashes.add(r.sha256);
    results.push({id, ready: reasons.length === 0, reasons});
  }
  // Reject all duplicates, not only the later record.
  for (const field of ["id","image","sha256"]) {
    const counts = new Map();
    for (const r of records) if (r[field]) counts.set(r[field], (counts.get(r[field]) || 0) + 1);
    records.forEach((r,i) => {
      if (r[field] && counts.get(r[field]) > 1) {
        results[i].ready = false;
        if (!results[i].reasons.includes("duplicate_"+field)) results[i].reasons.push("duplicate_"+field);
      }
    });
  }
  return {total: results.length, ready: results.filter(r => r.ready).length, results};
}
module.exports = {assess};
if (require.main === module) {
  const fs = require("node:fs"), path = require("node:path");
  const root = process.argv[2] || process.cwd();
  const read = p => JSON.parse(fs.readFileSync(p,"utf8"));
  const evidence = read(process.argv[3] || path.join(root,"docs/dearsince-photo-audit-state.json"));
  const records = Array.isArray(evidence.records) ? evidence.records : Object.entries(evidence.records || {}).map(([id, record]) => {
    if (!record || String(record.id) !== id) throw new Error("ledger identity mismatch: " + id);
    return record;
  });
  const report = assess(read(path.join(root,"src/data/retailRoutineLookup.json")),read(path.join(root,"src/data/officialProductPhotos.json")),records);
  console.log(JSON.stringify(report,null,2));
  if (report.ready !== report.total || !report.total) process.exitCode = 1;
}
