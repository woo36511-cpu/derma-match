import { employeeOffer } from './search-audience.mjs';
import bridge from "../src/utils/listedFormulaBridge.js";
import { loadCatalogStores } from "./official-brand-directory.mjs";
import isFragranceProduct from "../src/utils/isFragranceProduct.js";
import getAdultFacialScopeIssue from "../src/utils/getAdultFacialScopeIssue.js";
import { readFile, writeFile } from "node:fs/promises";
import { normalizeOfficialListingTitle, officialCategoryOverride, stores } from "./sync-official-routine-catalog.mjs";

const [source, destination = "src/data/routineLookupExpansion.json", formulaReportPath] = process.argv.slice(2);
const formulaPath = process.env.ROUTINE_EXISTING_FORMULAS || new URL("../src/data/verifiedRoutineFormulas.json", import.meta.url);
if (!source) throw new Error("Expected a discovery snapshot path");
const read = async path => JSON.parse(await readFile(path, "utf8"));
const [fresh, existing, formulaReport, verifiedFormulas] = await Promise.all([
  read(source), read(destination), formulaReportPath ? read(formulaReportPath) : null, read(formulaPath),
]);
if (fresh.market !== "KR" || fresh.provenance !== "official_listing_identity_only" || !Array.isArray(fresh.products))
  throw new Error("Unrecognized official listing snapshot");
if (formulaReport && formulaReport.scope !== "ingredient_signals_pending_product_fit_review")
  throw new Error("Unrecognized formula review report");

const catalogStores = await loadCatalogStores(stores);
const [retail, base, listedSources] = await Promise.all([
  read(new URL("../src/data/retailRoutineLookup.json", import.meta.url)),
  read(new URL("../src/data/routineLookupProducts.json", import.meta.url)),
  read(new URL("../src/data/listedFormulaSources.json", import.meta.url)),
]);
const protectedKeys = bridge.protectedListedDiscoveryKeys(retail,
  [...existing.products, ...base.products],
  [...(existing.discontinued ?? []), ...(base.discontinued ?? [])],
  listedSources, verifiedFormulas, getAdultFacialScopeIssue);
// These registered Graymelin rows carry exact search aliases for saved retail IDs.
const graymelinSearchIdentities = new Set(["lookup:graymelin:136", "lookup:graymelin:541"]);
// The alternate Aromatica hostname is not yet an approved identity binding for this saved retail ID.
const aromaticaListedSerum = retail.find(row =>
  row.id === "listed:a09e67190652c8efab5833b7" &&
  row.listingUrl === "https://aromatica.co/product/detail.html?product_no=2477");
const deferredListedOverlaps = [];
const items = new Map(existing.products.map(item => [item.id, item]));
const host = name => name.replace(/^(?:www|m)\./i, "");
const discontinued = new Map((existing.discontinued ?? []).map(entry => [entry.id, entry]));
for (const entry of fresh.discontinued ?? []) {
  const key = /^lookup:([a-z0-9]+):[a-z0-9-]{1,120}$/.exec(entry?.id)?.[1];
  const store = key && Object.hasOwn(catalogStores, key) && catalogStores[key];
  if (!store) continue;
  let url;
  try { url = new URL(entry.officialUrl); } catch { continue; }
  if (url.protocol !== "https:" || url.port || url.username || url.password || host(url.hostname) !== host(store.domain)) continue;
  if (!discontinued.has(entry.id)) discontinued.set(entry.id, { id: entry.id, officialUrl: url.href });
}
for (const id of discontinued.keys()) items.delete(id);

for (const candidate of fresh.products) {
  if (discontinued.has(candidate?.id) || employeeOffer(candidate)) continue;
  const match = /^lookup:([a-z0-9]+):([a-z0-9-]{1,120})$/.exec(candidate?.id);
  const store = match && Object.hasOwn(catalogStores, match[1]) && catalogStores[match[1]];
  if (!store || (!store.sourceMarket && !(store.type === "tonymoly" ? /^\d{12,24}$/ : /^\d{1,12}$/).test(match[2])) || candidate.brand !== store.brand || typeof candidate.name !== "string" || !candidate.name.trim() ||
      candidate.name.length > 128 || isFragranceProduct(candidate.name) || !["cleanser", "toner", "serum", "moisturizer", "sunscreen"].includes(candidate.category)) continue;
  if (getAdultFacialScopeIssue(candidate)) continue;
  if (!Object.hasOwn(stores, match[1]) && !existing.brands?.[match[1]]?.officialCatalogUrl &&
      !(fresh.brands?.[match[1]]?.fetchedListings >= 2 && fresh.brands[match[1]].name === store.brand)) continue;
  let url;
  try { url = new URL(candidate.officialUrl); } catch { continue; }
  if (url.protocol !== "https:" || url.port || url.username || url.password || host(url.hostname) !== host(store.domain)) continue;
  const { id, brand } = candidate;
  const name = normalizeOfficialListingTitle(id, candidate.name);
  const category = officialCategoryOverride(id, name) ?? candidate.category;
  const old = items.get(id);
  if (old && graymelinSearchIdentities.has(id) &&
      (name !== old.name || url.href !== old.officialUrl)) continue;
  if (!old && id === "lookup:aromatica:2477" && aromaticaListedSerum &&
      url.href === "https://www.aromatica.co.kr/product/detail.html?product_no=2477" &&
      name === aromaticaListedSerum.name && brand === aromaticaListedSerum.brand &&
      category === aromaticaListedSerum.category && candidate.volume === aromaticaListedSerum.volume) {
    deferredListedOverlaps.push(id);
    continue;
  }

  if (!old && bridge.shadowsVerifiedListed({id,name,brand,category,volume:candidate.volume,officialUrl:url.href}, protectedKeys)) {
    deferredListedOverlaps.push(id);
    continue;
  }
  if (old && (old.brand !== brand || old.category !== category)) continue;
  // A listing-only refresh must not silently invalidate a verified formula's exact identity.
  // A genuine discontinued listing is handled above; a fresh exact formula review can update identity.
  const saved = verifiedFormulas[id];
  const oldVerified = old && saved?.name === old.name && saved.volume === old.volume &&
    saved.category === old.category && saved.sourceUrl === old.officialUrl &&
    Number.isFinite(Date.parse(saved.checkedAt)) && Array.isArray(saved.ingredients) && saved.ingredients.length > 0;
  const nextVolume = candidate.volume === undefined ? old?.volume : candidate.volume;
  // A discovery snapshot cannot repurpose an existing verified ID, even when the
  // newly parsed ingredient order happens to match. Keep the reviewed identity,
  // volume and source URL; publish a separately verified option under its own ID.
  if (oldVerified && (name !== old.name || nextVolume !== old.volume || url.href !== old.officialUrl)) continue;
  if (old?.volume && candidate.volume && old.volume !== candidate.volume) {
    // A listing-only size change can describe an option or bundle. Require a fresh, exact detail review.
    const review = formulaReport?.products?.[id];
    if (!/^\d+(?:\.\d+)?(?:ml|g)$/.test(candidate.volume) ||
        review?.status !== "formula_analysis_ready_for_review" || review.name !== name ||
        review.volume !== candidate.volume || review.officialUrl !== url.href ||
        !Number.isFinite(Date.parse(formulaReport.checkedAt)) || review.attemptedAt !== formulaReport.checkedAt ||
        !Array.isArray(review.ingredients) || !review.ingredients.length) continue;
  }
  // Raw listing images are inputs to visual review only. Keep established
  // search photos intact. Reviewed additions come from officialProductPhotos.
  const image = old?.image;
  items.set(id, { id, name, brand, brandAlias: store.alias, category,
    ...(candidate.volume === undefined ? (old?.volume ? { volume: old.volume } : {}) :
      typeof candidate.volume === "string" && /^\d+(?:\.\d+)?(?:ml|g|매)$/.test(candidate.volume) ? { volume: candidate.volume } : {}),
    ...(old?.aliases && old.name === name && old.volume === nextVolume && old.officialUrl === url.href ? { aliases: old.aliases } : {}),
    officialUrl: url.href, ...(store.sourceMarket && { sourceMarket: store.sourceMarket }), ...(image && { image }) });
}
if (deferredListedOverlaps.length) console.log("Deferred new discovery IDs that shadow protected listed products: "+deferredListedOverlaps.join(", "));
const publishedKeys = new Set([...items.values()].filter(item => !getAdultFacialScopeIssue(item)).map(item => item.id.split(":")[1]));
const newBrands = Object.fromEntries(Object.entries(fresh.brands ?? {}).filter(([key, metadata]) =>
  !Object.hasOwn(stores, key) && Object.hasOwn(catalogStores, key) && publishedKeys.has(key) &&
  metadata?.name === catalogStores[key].brand && metadata.fetchedListings >= 2 &&
  !Object.hasOwn(existing.brands ?? {}, key)).map(([key, metadata]) => {
    const store = catalogStores[key];
    return [key, { ...metadata, alias: store.alias, officialCatalogUrl: `https://${store.domain}${store.paths[0][1]}`,
      ...(store.listOnly && { listOnly: true }),
      ...(store.catalogUrls?.length && { catalogUrls: store.catalogUrls }) }];
  }));
for (const { name } of Object.values(newBrands)) console.log(`New skincare brand published: ${name}`);
const products = [...items.values()].sort((a, b) => a.id.localeCompare(b.id, "en"));
const canonical = item => JSON.stringify(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)));
if (discontinued.size === (existing.discontinued ?? []).length && Object.keys(newBrands).length === 0 && products.length === existing.products.length && products.every((item, i) => canonical(item) === canonical(existing.products[i]))) {
  console.log("Product search listings are unchanged");
} else {
  await writeFile(destination, JSON.stringify({ ...existing, checkedAt: fresh.checkedAt, ...(discontinued.size && { discontinued: [...discontinued.values()] }), brands: { ...existing.brands, ...newBrands }, products }, null, 2) + "\n");
  console.log(`${products.length} listing-only search entries; no recommendation changes`);
}
