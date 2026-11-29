import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { ingredientsInfo } from "../src/data/ingredients.js";
import { loadCatalogStores } from "./official-brand-directory.mjs";
import { allowsPublicCatalogPath, stores } from "./sync-official-routine-catalog.mjs";
import { readOfficialFormula } from "./watch-roundlab-catalog.mjs";

const exec = promisify(execFile);
const normalize = value => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const host = value => value.replace(/^(?:www|m)\./, "");

const signals = [
  [/^(?:세라마이드(?:엔피|에이피|이오피|엔에스|엔지)?|ceramide(?:np|ap|eop|ns|ng)?)$/, "세라마이드"],
  [/^(?:히알루론산|소듐하이알루로네이트|hyaluronicacid|sodiumhyaluronate)$/, "히알루론산"],
  [/^(?:판테놀|panthenol)$/, "판테놀"],
  [/^(?:나이아신아마이드|niacinamide)$/, "나이아신아마이드"],
  [/^(?:살리실릭애씨드|salicylicacid)$/, "BHA"],
];

export function analyzeOfficialFormula(html, product) {
  const prefixes = [product.brand, product.brandAlias].filter(Boolean).map(normalize)
    .filter(Boolean).sort((a, b) => b.length - a.length);
  const identity = value => {
    const title = product.brand === "바이오더마" ? value.replace(/^\[인보라 PICK!\]\s*/iu, "") : value;
    const name = normalize(title.replace(/\d+(?:\.\d+)?\s*(?:ml|g)(?![a-z])/giu, ""));
    const prefix = prefixes.find(prefix => name.startsWith(prefix));
    return prefix ? name.slice(prefix.length) : name;
  };
  const formula = readOfficialFormula(html, product, identity);
  if (!formula) return { status: "full_formula_or_identity_unconfirmed" };

  const ingredientSignals = formula.ingredients.flatMap(ingredient => {
    const match = signals.find(([pattern]) => pattern.test(normalize(ingredient)));
    if (!match) return [];
    const { target, recommendFor, caution } = ingredientsInfo[match[1]];
    return [{ ingredient, concerns: target, possibleFit: recommendFor, caution }];
  });
  return { status: "formula_analysis_ready_for_review", ...formula, ingredientSignals };
}

async function main(source, output, previousPath) {
  if (!source || !output) throw new Error("Provide a discovery snapshot and output path");
  const read = async path => JSON.parse(await readFile(path, "utf8"));
  const discovery = await read(source);
  if (discovery.market !== "KR" || discovery.provenance !== "official_listing_identity_only" ||
      !Array.isArray(discovery.products)) throw new Error("Unrecognized official listing snapshot");
  const previous = previousPath ? await read(previousPath) : {};
  const existing = await read("src/data/routineLookupExpansion.json");
  const verified = await read("src/data/verifiedRoutineFormulas.json");
  const known = new Map(existing.products.map(product => [product.id, product]));
  const catalogStores = await loadCatalogStores(stores);
  const allowed = new Map();
  const reports = new Map(Object.entries(previous.products ?? {}));
  const discontinued = new Set([...(existing.discontinued ?? []), ...(discovery.discontinued ?? [])].map(row => row.id));
  const catalog = new Map(known);
  for (const product of discovery.products) {
    const prior = known.get(product.id);
    catalog.set(product.id, { ...prior, ...product });
  }
  for (const id of reports.keys()) {
    if (!catalog.has(id)) reports.delete(id);
  }
  const eligible = [...catalog.values()].flatMap(product => {
    if (discontinued.has(product.id)) {
      reports.delete(product.id);
      return [];
    }
    const awaiting = product.sourceMarket && product.sourceMarket !== "KR" ? "domestic_market_unconfirmed"
      : !/^\d+(?:\.\d+)?(?:ml|g)$/i.test(product.volume ?? "") ? "exact_volume_needs_review" : null;
    if (awaiting) {
      reports.set(product.id, { name: product.name, officialUrl: product.officialUrl, volume: product.volume, status: awaiting });
      return [];
    }
    const key = /^lookup:([a-z0-9]+):[a-z0-9-]+$/.exec(product.id)?.[1];
    const store = key && Object.hasOwn(catalogStores, key) && catalogStores[key];
    if (!store || product.brand !== store.brand) {
      reports.set(product.id, { name: product.name, officialUrl: product.officialUrl, volume: product.volume, status: "official_source_needs_review" });
      return [];
    }
    const identity = { name: product.name, officialUrl: product.officialUrl, volume: product.volume };
    let url;
    try { url = new URL(product.officialUrl); } catch { /* Record the invalid source below. */ }
    if (!url || url.protocol !== "https:" || url.port || url.username || url.password || host(url.hostname) !== host(store.domain)) {
      reports.set(product.id, { ...identity, status: "official_source_needs_review" });
      return [];
    }
    const prior = reports.get(product.id);
    if (prior?.name !== identity.name || prior?.volume !== identity.volume || prior?.officialUrl !== identity.officialUrl)
      reports.set(product.id, { ...identity, status: "queued_for_formula_review" });
    return [{ product, url }];
  });
  const byOldest = (a, b) => (reports.get(a.product.id)?.attemptedAt ?? "").localeCompare(reports.get(b.product.id)?.attemptedAt ?? "");
  eligible.sort(byOldest);
  const newlyDiscovered = new Set(discovery.products.filter(product => {
    const old = known.get(product.id);
    return !old || old.name !== product.name || (product.volume && old.volume !== product.volume) ||
      old.officialUrl !== product.officialUrl;
  }).map(product => product.id));
  const needsFirstCheck = ({ product }) => newlyDiscovered.has(product.id) && !reports.get(product.id).attemptedAt;
  const byHost = new Map();
  const batch = [];
  function addToBatch(rows, limit, hostLimit) {
    for (const row of rows) {
      if (batch.length >= limit) break;
      if (batch.includes(row)) continue;
      const key = host(row.url.hostname);
      if (!byHost.has(key)) byHost.set(key, []);
      const group = byHost.get(key);
      if (group.length >= hostLimit) continue;
      group.push(row);
      batch.push(row);
    }
  }
  const pending = eligible.filter(({ product }) => {
    const saved = verified[product.id];
    return known.has(product.id) && !newlyDiscovered.has(product.id) &&
      !(saved && saved.name === product.name && saved.volume === product.volume && saved.sourceUrl === product.officialUrl);
  });
  addToBatch(pending, 48, 6);
  addToBatch(eligible.filter(needsFirstCheck), batch.length + 48, 12);
  addToBatch(pending, 96, 12);
  addToBatch(eligible, 96, 12);
  const checkedAt = new Date().toISOString();
  const readSource = async url => (await exec("curl", ["-fsS", "--proto", "=https", "--max-time", "8", "--max-filesize", "3000000",
    "-A", "DearSinceCatalog/1.0", "--", url], { maxBuffer: 3_000_000 })).stdout;
  async function review({ product, url }) {
    let result = { status: "official_source_unavailable" };
    try {
      if (!allowed.has(url.origin)) allowed.set(url.origin, await readSource(new URL("/robots.txt", url).href).catch(() => ""));
      const robots = allowed.get(url.origin);
      if (/^\s*(?:user-agent|sitemap)\s*:/im.test(robots) && allowsPublicCatalogPath(robots, url.pathname + url.search)) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        result = analyzeOfficialFormula(await readSource(url.href), product);
      }
    } catch { /* Retry unavailable pages on their next turn. */ }
    const lastFormulaHash = reports.get(product.id)?.lastFormulaHash;
    const formulaChanged = Boolean(lastFormulaHash && result.hash && result.hash !== lastFormulaHash);
    reports.set(product.id, { name: product.name, officialUrl: url.href, volume: product.volume, attemptedAt: checkedAt, ...result,
      lastFormulaHash: result.hash ?? lastFormulaHash,
      formulaChanged: formulaChanged || reports.get(product.id)?.formulaChanged === true,
    });
  }
  const queue = [...byHost.values()].filter(group => group.length);
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let group; (group = queue.shift()); ) {
      for (const item of group) await review(item);
    }
  }));
  await writeFile(output, JSON.stringify({ checkedAt, scope: "ingredient_signals_pending_product_fit_review",
    products: Object.fromEntries(reports) }, null, 2) + "\n");
  console.log(`${catalog.size - [...discontinued].filter(id => catalog.has(id)).length} active listings in review scope.`);
  console.log(`${batch.filter(row => pending.includes(row)).length} existing unresolved listings rechecked.`);
  console.log(`${batch.length} official product pages checked; ${batch.filter(({ product }) =>
    reports.get(product.id).status === "formula_analysis_ready_for_review").length} analyses ready for review.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(...process.argv.slice(2));
