import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const categories = new Set(["cleanser", "toner", "serum", "cream", "sunscreen"]);
const reviewStatuses = ["pending", "reviewing", "blocked", "reviewed", "excluded"];
const text = value => typeof value === "string" && value.trim().length > 0;
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const unique = values => [...new Set(values)];
const normalize = value => String(value ?? "").normalize("NFKC").trim().toLowerCase();
const timestamp = value => Date.parse(value ?? "") || 0;
const identity = candidate => JSON.stringify([
  candidate.brand, candidate.name, candidate.category, candidate.volume,
  candidate.formulationVersion, candidate.variant,
].map(normalize));

function discoveryProduct(candidate, path) {
  if (!object(candidate) || !text(candidate.candidateId) || !text(candidate.name) ||
      !Array.isArray(candidate.sources) || candidate.sources.length === 0 ||
      candidate.sources.some(source => !object(source) || !text(source.platform) ||
        !text(source.sourceKey) || !text(source.url)) ||
      (candidate.possibleDuplicateOf != null && (!Array.isArray(candidate.possibleDuplicateOf) ||
        candidate.possibleDuplicateOf.some(value => !text(value))))) {
    throw new Error(`Invalid discovery candidate in ${path}`);
  }
  return {
    id: candidate.candidateId,
    candidateId: candidate.candidateId,
    brand: candidate.brand ?? null,
    name: candidate.name,
    category: candidate.category ?? "unknown",
    volume: candidate.volume ?? null,
    formulationVersion: candidate.formulationVersion ?? null,
    variant: candidate.variant ?? null,
    scopeStatus: candidate.scopeStatus ?? "scope_review",
    discoveryStatus: candidate.discoveryStatus ?? "discovered",
    marketStatus: candidate.marketStatus ?? "unverified",
    sources: candidate.sources.map(source => ({ ...source })),
    sourceKeys: unique(candidate.sources.map(source => source.sourceKey)),
    firstSeenAt: candidate.firstSeenAt ?? null,
    lastSeenAt: candidate.lastSeenAt ?? null,
    possibleDuplicateOf: [...(candidate.possibleDuplicateOf ?? [])],
    discoveryNotes: text(candidate.notes) ? [candidate.notes] : [],
    inputPaths: [path],
    provenance: "product_discovery_identity_only",
    // A completed triage record is not a formula or recommendation approval.
    formulaVerified: false,
    recommendationEligible: false,
  };
}

function candidateAccumulator(row) {
  return {
    row,
    sources: new Map(row.sources.map(source => [JSON.stringify(source), source])),
    sourceKeys: new Set(row.sourceKeys),
    inputPaths: new Set(row.inputPaths),
    possibleDuplicateOf: new Set(row.possibleDuplicateOf),
    discoveryNotes: new Set(row.discoveryNotes),
    marketStatusObservations: new Set([row.marketStatus]),
  };
}

function mergeCandidate(accumulator, next) {
  const previous = accumulator.row;
  for (const source of next.sources) accumulator.sources.set(JSON.stringify(source), source);
  for (const field of ["sourceKeys", "inputPaths", "possibleDuplicateOf", "discoveryNotes"]) {
    for (const value of next[field]) accumulator[field].add(value);
  }
  accumulator.marketStatusObservations.add(next.marketStatus);
  if (next.firstSeenAt && (!previous.firstSeenAt || timestamp(next.firstSeenAt) < timestamp(previous.firstSeenAt))) {
    previous.firstSeenAt = next.firstSeenAt;
  }
  if (next.lastSeenAt && (!previous.lastSeenAt || timestamp(next.lastSeenAt) > timestamp(previous.lastSeenAt))) {
    previous.lastSeenAt = next.lastSeenAt;
  }
  if (next.scopeStatus !== "in_scope") previous.scopeStatus = next.scopeStatus;
}

function finishCandidate(accumulator) {
  const row = accumulator.row;
  row.sources = [...accumulator.sources.values()];
  for (const field of ["sourceKeys", "inputPaths", "possibleDuplicateOf", "discoveryNotes", "marketStatusObservations"]) {
    row[field] = [...accumulator[field]];
  }
  row.marketStatusConflict = row.marketStatusObservations.length > 1;
  if (row.marketStatusConflict) row.marketStatus = "unverified";
  return row;
}

export function buildCatalogReviewQueue(inputs, { ledger = { records: [] }, checkedAt } = {}) {
  if (!Array.isArray(inputs) || !object(ledger) || !Array.isArray(ledger.records)) {
    throw new Error("Expected input snapshots and a discovery review ledger with records");
  }
  const official = [];
  const candidates = new Map();
  const inputResults = [];
  let inputCandidateCount = 0;
  for (const input of inputs) {
    if (!object(input) || !text(input.path)) throw new Error("Expected a named input snapshot");
    if (input.status === "missing") {
      inputResults.push({ path: input.path, status: "missing", count: 0 });
      continue;
    }
    const data = input.data;
    if (!object(data)) throw new Error(`Expected a JSON object in ${input.path}`);
    if (data.market === "KR" && data.provenance === "official_listing_identity_only" &&
        Array.isArray(data.products)) {
      for (const { id, brand, name, category, volume, officialUrl } of data.products) {
        official.push({ id, brand, name, category, volume: volume ?? null, officialUrl,
          next: volume ? "match_exact_domestic_product_and_review_full_formula" :
            "confirm_product_size_then_review_full_formula" });
      }
      inputResults.push({ path: input.path, status: "loaded", kind: "official_listing", count: data.products.length });
    } else if (data.version === 1 && Array.isArray(data.candidates) && !Object.hasOwn(data, "products")) {
      for (const candidate of data.candidates) {
        const row = discoveryProduct(candidate, input.path);
        // A sourceKey can identify a sales page with several distinct options.
        const key = JSON.stringify([row.candidateId, identity(row)]);
        if (candidates.has(key)) mergeCandidate(candidates.get(key), row);
        else candidates.set(key, candidateAccumulator(row));
      }
      inputCandidateCount += data.candidates.length;
      inputResults.push({ path: input.path, status: "loaded", kind: "product_discovery", count: data.candidates.length });
    } else {
      throw new Error(`Expected a Korean official listing snapshot or version 1 discovery candidates in ${input.path}`);
    }
  }

  const discoveredRows = [...candidates.values()].map(finishCandidate);
  const byCandidateId = new Map();
  const ownersBySource = new Map();
  for (const row of discoveredRows) {
    if (!byCandidateId.has(row.candidateId)) byCandidateId.set(row.candidateId, []);
    byCandidateId.get(row.candidateId).push(row);
    for (const key of row.sourceKeys) {
      if (!ownersBySource.has(key)) ownersBySource.set(key, new Set());
      ownersBySource.get(key).add(row);
    }
  }
  const recordsByCandidate = new Map();
  const legacyRecordsBySource = new Map();
  for (const record of ledger.records) {
    if (!object(record) || !reviewStatuses.includes(record.status)) continue;
    const index = text(record.candidateId) ? recordsByCandidate : legacyRecordsBySource;
    const keys = text(record.candidateId) ? [record.candidateId] : (record.sourceKeys ?? []);
    if (!Array.isArray(keys)) throw new Error("Expected sourceKeys to be an array in discovery review ledger");
    for (const key of keys) {
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(record);
    }
  }
  for (const row of discoveredRows) {
    row.identityConflict = byCandidateId.get(row.candidateId).length > 1;
    if (row.identityConflict) {
      row.id = `${row.candidateId}#${createHash("sha256").update(identity(row)).digest("hex").slice(0, 12)}`;
    }
    const exact = recordsByCandidate.get(row.candidateId) ?? [];
    // Prefer explicit candidate records; source-only records must be unambiguous across all options.
    const matched = exact.length ? exact : unique(row.sourceKeys.flatMap(key => legacyRecordsBySource.get(key) ?? []))
      .filter(record => record.sourceKeys.length > 0 && record.sourceKeys.every(key =>
        ownersBySource.get(key)?.size === 1 && ownersBySource.get(key).has(row)));
    const matches = (row.identityConflict ? [] : matched).filter(record =>
      (record.volume == null || normalize(record.volume) === normalize(row.volume)) &&
      (record.formulationVersion == null || normalize(record.formulationVersion) === normalize(row.formulationVersion)));
    const record = matches.sort((a, b) => timestamp(b.checkedAt) - timestamp(a.checkedAt))[0];
    row.review = record ? { ...record } : null;
    row.reviewStatus = record?.status ?? "pending";
    row.lookupId = record?.lookupId ?? null;
    row.next = row.identityConflict ? "resolve_candidate_identity_conflict" :
      row.scopeStatus !== "in_scope" || !categories.has(row.category) ? "confirm_adult_facial_scope" :
      record?.nextAction || (row.volume ? "match_exact_domestic_product_and_review_full_formula" :
        "confirm_product_size_then_review_full_formula");
  }

  const compare = (a, b) => Number(!a.volume) - Number(!b.volume) ||
    String(a.brand ?? "").localeCompare(String(b.brand ?? ""), "ko") ||
    a.name.localeCompare(b.name, "ko") || String(a.id).localeCompare(String(b.id));
  const discovered = discoveredRows.sort((a, b) =>
    reviewStatuses.indexOf(a.reviewStatus) - reviewStatuses.indexOf(b.reviewStatus) || compare(a, b));
  const products = [...official.sort(compare), ...discovered];
  return {
    checkedAt: checkedAt ?? (inputs.length === 1 ? inputs[0].data?.checkedAt : null) ?? new Date().toISOString(),
    purpose: "review_triage_not_recommendation",
    products,
    counts: {
      total: products.length,
      officialListings: official.length,
      discoveredCandidates: discovered.length,
      duplicateCandidateRecords: inputCandidateCount - discovered.length,
      ...Object.fromEntries(reviewStatuses.map(status => [status,
        discovered.filter(row => row.reviewStatus === status).length + (status === "pending" ? official.length : 0)])),
      scopeReview: discovered.filter(row => row.scopeStatus !== "in_scope" || !categories.has(row.category)).length,
      identityConflicts: discovered.filter(row => row.identityConflict).length,
    },
    inputs: inputResults,
  };
}

export async function run(argv) {
  const inputs = [];
  const positional = [];
  let output;
  let ledgerPath;
  for (const arg of argv) {
    if (arg.startsWith("--output=")) output = arg.slice("--output=".length);
    else if (arg.startsWith("--input=")) inputs.push({ path: arg.slice("--input=".length), optional: false });
    else if (arg.startsWith("--optional-input=")) inputs.push({ path: arg.slice("--optional-input=".length), optional: true });
    else if (arg.startsWith("--ledger=")) ledgerPath = arg.slice("--ledger=".length);
    else if (arg.startsWith("--")) throw new Error(`Unknown argument: ${arg}`);
    else positional.push(arg);
  }
  if (positional.length) {
    if (output || positional.length < 2) throw new Error("Provide source and output paths, or use named arguments");
    const [source, legacyOutput, ...additional] = positional;
    output = legacyOutput;
    inputs.unshift({ path: source, optional: false });
    inputs.push(...additional.map(path => ({ path, optional: false })));
  }
  if (!text(output) || inputs.length === 0 || inputs.some(input => !text(input.path))) {
    throw new Error("Provide discovery inputs and a queue output path");
  }
  if (inputs.some(input => resolve(input.path) === resolve(output)) ||
      (ledgerPath && resolve(ledgerPath) === resolve(output))) {
    throw new Error("Queue output must not overwrite a discovery input or review ledger");
  }
  const snapshots = [];
  for (const input of inputs) {
    let raw;
    try {
      raw = await readFile(input.path, "utf8");
    } catch (error) {
      if (!input.optional || error.code !== "ENOENT") throw error;
      snapshots.push({ path: input.path, status: "missing" });
      continue;
    }
    snapshots.push({ path: input.path, data: JSON.parse(raw) });
  }
  const ledger = ledgerPath ? JSON.parse(await readFile(ledgerPath, "utf8")) : { records: [] };
  const queue = buildCatalogReviewQueue(snapshots, { ledger });
  await writeFile(output, JSON.stringify(queue, null, 2) + "\n");
  console.log(`${queue.counts.total} products queued for review (${queue.counts.discoveredCandidates} discovery candidates)`);
  return queue;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await run(process.argv.slice(2));
}
