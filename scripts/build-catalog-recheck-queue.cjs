const { createHash } = require("node:crypto");

const categories = ["cleanser", "toner", "serum", "cream", "sunscreen"];
const categoryFor = value => {
  if (value === "moisturizer") return "cream";
  if (/cleanser$|^cleansing_/u.test(value ?? "")) return "cleanser";
  return value;
};
const normalizeVolume = value => String(value ?? "").trim().toLowerCase().replace(/\s+/g, "");
const dateOnly = value => /^\d{4}-\d{2}-\d{2}/.test(value ?? "") ? value.slice(0, 10) : null;
const statuses = ["passed", "hold", "discontinued", "unavailable"];
const formulaHash = ingredients => ingredients?.length
  ? createHash("sha256").update(JSON.stringify(ingredients)).digest("hex") : null;

function buildCatalogRecheckQueue({ recommendations, approvals, fallbacks, listings, formulas, reviews, discontinued, ledger, pageIdentity }) {
  const groups = new Set();
  const aliases = new Map();
  const bySku = new Map();
  const byListingId = new Map(listings.map(row => [row.id, row]));
  const byReviewId = new Map();
  for (const record of ledger) {
    for (const id of [record.id, ...(record.lookupIds ?? [])]) {
      const key = String(id);
      if (!byReviewId.has(key)) byReviewId.set(key, []);
      byReviewId.get(key).push(record);
    }
  }

  function add(product, kind) {
    if (product.usageArea === "body_only" || (product.sourceMarket && product.sourceMarket !== "KR")) return;
    const category = categoryFor(product.category);
    if (!categories.includes(category)) return;
    const linked = product.legacyLookupIds ?? (product.lookupId ? [product.lookupId] : []);
    const ids = [product.id, ...linked].map(String);
    const volume = normalizeVolume(product.volume);
    const officialUrl = product.officialUrl ?? product.evidence?.sources?.find(source =>
      source.sourceType === "official_domestic_product_page")?.url ?? product.source;
    const sku = officialUrl && volume ? pageIdentity(officialUrl) : null;
    const identity = sku && `${sku}:${volume}:${category}`;
    const aliasKeys = ids.map(id => `${id}:${volume}:${category}`);
    const row = aliasKeys.map(key => aliases.get(key)).find(Boolean) ?? bySku.get(identity) ?? {
      id: product.id, name: product.name, brand: product.brand, category, volume: volume || null,
      lookupIds: [], recommendationIds: [], sources: new Map(), formulaVersions: new Set(),
      activeRecommendation: false, officialChange: false, linkedSizeChange: false, officialDiscontinued: false, domesticAvailabilityUnconfirmed: false,
    };
    groups.add(row);
    for (const key of aliasKeys) aliases.set(key, row);
    if (identity) bySku.set(identity, row);
    if (kind === "listing") row.lookupIds.push(String(product.id));
    else row.recommendationIds.push(product.id);
    row.lookupIds.push(...linked.map(String));
    row.activeRecommendation ||= kind === "active";
    const current = reviews[product.id];
    const saved = formulas[product.id];
    const sameListing = (name, size, url) => kind === "listing" && name === product.name &&
      normalizeVolume(size) === volume && url === officialUrl;
    const currentVersion = current?.status === "formula_analysis_ready_for_review" &&
      sameListing(current.name, current.volume, current.officialUrl);
    const savedVersion = saved && sameListing(saved.name, saved.volume, saved.sourceUrl);
    const ingredients = currentVersion ? current.ingredients : savedVersion ? saved.ingredients
      : (product.evidence?.domesticFormulaVerified || product.lookupId || product.catalogAudit?.status === "recheck_hold") && product.fullIngredients;
    if (ingredients?.length) row.formulaVersions.add(formulaHash(ingredients));
    if (currentVersion && current.formulaChanged) row.officialChange = true;
    const linkedSizeChange = linked.some(id => {
      const listing = byListingId.get(id);
      return listing?.volume && volume && normalizeVolume(listing.volume) !== volume;
    });
    row.linkedSizeChange ||= linkedSizeChange;
    const checkedAt = dateOnly(kind === "listing" ? current?.attemptedAt ?? saved?.checkedAt : product.evidence?.lastVerifiedAt);
    const access = kind === "listing" && current?.status === "official_source_unavailable" ? current.status : null;
    if (officialUrl) {
      const prior = row.sources.get(officialUrl);
      if (!prior || (checkedAt ?? "") > (prior.checkedAt ?? "") || access) row.sources.set(officialUrl, { url: officialUrl, checkedAt, access });
    }
    if ((kind === "listing" && discontinued.has(product.id)) ||
        linked.some(id => discontinued.has(id)) || product.availabilityReason === "official_domestic_discontinued") row.officialDiscontinued = true;
    if (product.availabilityReason?.endsWith("domestic_current_distribution_not_verified")) row.domesticAvailabilityUnconfirmed = true;
  }

  for (const product of listings) add(product, "listing");
  const activeIds = new Set(recommendations.map(product => product.id));
  for (const product of recommendations) add(product, product.recommendationEligible ? "active" : "historical");
  for (const product of fallbacks) add(product, product.recommendationEligible ? "active" : "historical");
  for (const approval of approvals) if (!activeIds.has(approval.id)) add({ ...approval, source: approval.link }, "historical");

  const lookupIds = group => [...new Set(group.lookupIds)];
  const entries = [...groups].map(({ sources, formulaVersions, ...group }) => {
    const lookup = lookupIds(group);
    const recommendationIds = [...new Set(group.recommendationIds)];
    const sourceRows = [...sources.values()];
    const versions = [...formulaVersions].sort();
    const formulaSha256 = versions.length === 1 ? versions[0] : null;
    const versionConflict = versions.length > 1;
    const version = { volume: group.volume, formulaSha256, knownFormulaHashes: versions };
    const statusRecords = [...new Set([group.id, ...lookup, ...recommendationIds].flatMap(id => byReviewId.get(String(id)) ?? []))];
    const record = statusRecords.filter(item => {
      if (!statuses.includes(item.result) || normalizeVolume(item.version?.volume) !== group.volume) return false;
      if (item.result === "passed" && (group.officialDiscontinued || group.linkedSizeChange)) return false;
      if (versionConflict) return item.result !== "passed" &&
        JSON.stringify([...(item.version?.knownFormulaHashes ?? [])].sort()) === JSON.stringify(versions);
      return (item.version?.formulaSha256 ?? null) === formulaSha256 && (item.result !== "passed" || formulaSha256);
    }).sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))[0] ?? null;
    const result = record?.result ?? "pending";
    const signal = group.officialDiscontinued ? "official_discontinued" :
      group.officialChange || group.linkedSizeChange || versionConflict || statusRecords.length && !record ? "official_version_needs_review" :
      group.domesticAvailabilityUnconfirmed ? "domestic_availability_needs_review" : null;
    const recentSourceDate = sourceRows.map(item => item.checkedAt).filter(Boolean).sort().at(-1) ?? null;
    return { ...group, lookupIds: lookup, recommendationIds, version, sources: sourceRows,
      lastSourceCheck: recentSourceDate, result, signal, recheck: record };
  });
  const pending = entries.filter(row => row.result === "pending" || row.result === "hold" || row.result === "unavailable");
  const ordered = [];
  for (const priority of ["signal", "recommendation", "search"]) {
    const samePriority = pending.filter(row => priority === (row.signal ? "signal" : row.activeRecommendation ? "recommendation" : "search"));
    const byCategory = categories.map(category => samePriority.filter(row => row.category === category).sort((a, b) =>
      Number(a.result !== "pending") - Number(b.result !== "pending") ||
      (a.lastSourceCheck ?? "").localeCompare(b.lastSourceCheck ?? "") || String(a.id).localeCompare(String(b.id), "en", { numeric: true })));
    const maxLength = Math.max(...byCategory.map(rows => rows.length));
    for (let i = 0; i < maxLength; i++) for (const rows of byCategory) if (rows[i]) ordered.push(rows[i]);
  }
  const counts = Object.fromEntries(["pending", ...statuses].map(result => [result, entries.filter(row => row.result === result).length]));
  return {
    scope: "already_collected_domestic_facial_five_categories",
    counts: { ...counts, remaining: pending.length, activeRecommendation: entries.filter(row => row.activeRecommendation).length,
      withSourceAccessIssue: entries.filter(row => row.sources.some(source => source.access)).length },
    products: [...ordered, ...entries.filter(row => row.result === "passed" || row.result === "discontinued")],
  };
}

module.exports = { buildCatalogRecheckQueue, formulaHash };
