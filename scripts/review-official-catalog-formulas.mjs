import { boundedInt, createCrawlGate, createCatalogCheckpoint } from "./catalog-resilience.mjs";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import parse5 from "parse5";
import { ingredientsInfo } from "../src/data/ingredients.js";
import getAdultFacialScopeIssue from "../src/utils/getAdultFacialScopeIssue.js";
import { loadCatalogStores } from "./official-brand-directory.mjs";
import { allowsPublicCatalogPath, stores } from "./sync-official-routine-catalog.mjs";
import { readOfficialFormula, readOfficialProductFields } from "./watch-roundlab-catalog.mjs";

const exec = promisify(execFile);
const normalize = value => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const host = value => value.replace(/^(?:www|m)\./, "");
// Official versions of these pages show different ingredient declarations for the same SKU.
const skinHouseUnresolvedFormulas = new Set(["622", "623", "625"]);

function* descendants(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* descendants(child);
}

function carenologyProductFields(html, product, identity, fields) {
  const sku = /^lookup:carenology:(\d+)$/.exec(product.id)?.[1];
  if (!sku) return null;
  const elements = [...descendants(parse5.parse(html))];
  const attr = (node, key) => node?.attrs?.find(item => item.name === key)?.value;
  const meta = property => attr(elements.find(node =>
    node.nodeName === "meta" && attr(node, "property") === property), "content") ?? "";
  const url = meta("og:url");
  if (!/^https:\/\/(?:www\.)?carenology95\.com\/product\/[^/]+\/\d+\/$/u.test(url) ||
      !url.endsWith(`/${sku}/`)) return null;
  const name = meta("og:title").replace(/^\[(?:NEW(?:\/대용량)?|대용량)\]\s*/iu, "")
    .replace(/\s+-\s+케어놀로지$/u, "");
  const [volume, extraVolume] = [...name.matchAll(/\d+(?:\.\d+)?\s*(?:ml|g)(?![a-z])/giu)];
  if (identity(name) !== identity(product.name) || !volume || extraVolume ||
      volume[0].replace(/\s/gu, "").toLowerCase() !== product.volume?.toLowerCase()) return null;

  const text = node => [...descendants(node)].filter(child => child.nodeName === "#text")
    .map(child => child.value).join("").trim();
  const declarations = elements.filter(node => attr(node, "class")?.split(/\s+/).includes("ingred-wrap"))
    .flatMap(wrapper => (wrapper.childNodes ?? []).filter(node =>
      attr(node, "class")?.split(/\s+/).includes("desc") &&
      node.childNodes?.some(child => child.nodeName === "strong" && text(child) === "전성분")))
    .map(node => text(node).replace(/^전성분\s*/u, "").replace(/(?<!\d),(?=\d+(?:,\d+)+-)/gu, ", "));
  if (declarations.length !== 1 || (fields.has("전성분") &&
      (fields.get("전성분").size !== 1 || !fields.get("전성분").has(declarations[0])))) return null;
  const productFields = new Map(fields);
  productFields.delete("상품명");
  productFields.set("제품명", new Set([name]));
  productFields.set("용량", new Set([volume[0]]));
  productFields.set("전성분", new Set(declarations));
  return productFields;
}

function skinHouseProductFields(html, product, identity, fields) {
  const sku = /^lookup:theskinhouse:(\d+)$/.exec(product.id)?.[1];
  if (!sku || skinHouseUnresolvedFormulas.has(sku)) return null;
  const elements = [...descendants(parse5.parse(html))];
  const attr = (node, name) => node.attrs?.find(value => value.name === name)?.value;
  const meta = property => elements.find(node => node.nodeName === "meta" && attr(node, "property") === property);
  const page = attr(meta("og:url") ?? {}, "content") ?? "";
  if (!/^https:\/\/(?:www\.)?theskinhouse\.co\.kr\/product\/[^/]+\/(\d+)\/$/u.test(page) ||
      !page.endsWith(`/${sku}/`)) return null;
  const title = elements.find(node => node.nodeName === "title")?.childNodes?.[0]?.value ?? "";
  const sameProduct = value => identity(value) === identity(product.name) &&
    [...value.matchAll(/\d+(?:\.\d+)?\s*(?:ml|g)(?![a-z])/giu)].every(([size]) =>
      size.replace(/\s/gu, "").toLowerCase() === product.volume?.toLowerCase());
  const name = [attr(meta("og:title") ?? {}, "content") ?? "", title].map(value =>
    value.replace(/^\[[^\]]+\]\s*/u, "").replace(/\s+[-|]\s+더스킨하우스$/u, "")
  ).find(sameProduct);
  if (!name) return null;

  const detail = elements.find(node => attr(node, "id") === "prdDetail");
  if (!detail) return null;
  const declarations = [...descendants(detail)].filter(node => node.nodeName === "p").map(node =>
    [...descendants(node)].filter(child => child.nodeName === "#text").map(child => child.value).join("").trim()
  ).filter(value => /^\[전성분\]/u.test(value));
  if (declarations.length !== 1) return null;
  const formula = declarations[0].replace(/^\[전성분\]\s*/u, "")
    .replace(/\(내용물\s*\d+(?:\.\d+)?\s*g\s*중\s*['’]?\s*[\d,.]+\s*(?:mg|μg|µg|㎍)\s*['’]?\s*함유\)/gu, "");
  const listedFormula = fields.get("전성분");
  if (listedFormula && (listedFormula.size !== 1 || !listedFormula.has(formula))) return null;
  const productFields = new Map(fields);
  productFields.delete("상품명");
  productFields.set("제품명", new Set([name]));
  productFields.set("전성분", new Set([formula]));
  return productFields;
}

function leadersProductFields(html, product, identity, fields) {
  const sku = /^lookup:leaders:(\d+)$/.exec(product.id)?.[1];
  if (!sku) return null;
  const elements = [...descendants(parse5.parse(html))];
  const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value;
  const metadata = property => elements.filter(node => node.nodeName === "meta" && attr(node, "property") === property)
    .map(node => attr(node, "content") ?? "");
  const [url = "", extraUrl] = metadata("og:url");
  const [pageTitle = "", extraTitle] = metadata("og:title");
  if (extraUrl !== undefined || extraTitle !== undefined) return null;
  if (!/^https:\/\/(?:www\.|m\.)?leaderscosmetics\.com\/product\/[^/]+\/\d+\/$/u.test(url) ||
      !url.endsWith(`/${sku}/`)) return null;

  const canonicalName = value => value.replace(/^\[NEW\]\s*/iu, "")
    .replace(/^리더스(?:코스메틱)?\s+/u, "");
  const title = canonicalName(pageTitle);
  const [volume, extraVolume] = [...title.matchAll(/\d+(?:\.\d+)?\s*(?:ml|g)(?![a-z])/giu)];
  const [declaredName, extraName] = [...(fields.get("제품") ?? [])];
  const text = node => [...descendants(node)].filter(child => child.nodeName === "#text")
    .map(child => child.value).join("").trim();
  const officialVolumes = new Set(elements.filter(node => node.nodeName === "tr").flatMap(row => {
    const cells = row.childNodes.filter(node => ["th", "td"].includes(node.nodeName));
    return cells.slice(0, -1).flatMap((cell, index) =>
      index % 2 === 0 && text(cell) === "용량" ? [text(cells[index + 1]).replace(/\s/gu, "").toLowerCase()] : []);
  }));
  if (!volume || extraVolume || !declaredName || extraName ||
      officialVolumes.size !== 1 || !officialVolumes.has(volume[0].replace(/\s/gu, "").toLowerCase()) ||
      identity(title) !== identity(product.name) ||
      identity(canonicalName(declaredName)) !== identity(product.name)) return null;

  const productFields = new Map(fields);
  productFields.delete("상품명");
  productFields.set("제품명", new Set([title]));
  productFields.set("용량", new Set([volume[0]]));
  return productFields;
}

const hydrationIngredients = /^(?:글리세린|글리세롤|부틸렌글라이콜|판테놀|히알루론산|소듐하이알루로네이트|glycerin|butyleneglycol|panthenol|hyaluronicacid|sodiumhyaluronate)$/u;
const emollientIngredients = /^(?:미네랄오일|페트롤라툼|스쿠알란|다이메티콘|mineral oil|petrolatum|squalane|dimethicone)$/iu;
const cautionGroups = [
  ["fragrance", /^(?:향료|향수|향|fragrance|parfum|perfume|리날룰|리모넨|제라니올|시트랄|시트로넬올|linalool|limonene|geraniol|citral|citronellol)$/u],
  ["alcohol", /^(?:변성알코올|에탄올|알코올|alcoholdenat|ethanol|alcohol)$/u],
  ["exfoliating_acid", /^(?:살리실릭애씨드|살리실산|글라이콜릭애씨드|락틱애씨드|살리실산베타인|salicylicacid|glycolicacid|lacticacid)$/u],
  ["retinoid", /^(?:레티놀|레티날|레티닐팔미테이트|retinol|retinal|retinylpalmitate)$/u],
];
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
  const standardFields = readOfficialProductFields(html);
  let fields = standardFields;
  if (product.brand === "더스킨하우스") fields = skinHouseProductFields(html, product, identity, standardFields);
  if (product.brand === "케어놀로지") fields = carenologyProductFields(html, product, identity, standardFields);
  if (product.brand === "리더스코스메틱") fields = leadersProductFields(html, product, identity, standardFields);
  if (!fields) return { status: "full_formula_or_identity_unconfirmed" };
  const formula = readOfficialFormula(html, product, identity, fields);
  if (!formula) return { status: "full_formula_or_identity_unconfirmed" };

  const ingredientSignals = formula.ingredients.flatMap(ingredient => {
    const match = signals.find(([pattern]) => pattern.test(normalize(ingredient)));
    if (!match) return [];
    const { target, recommendFor, caution } = ingredientsInfo[match[1]];
    return [{ ingredient, concerns: target, possibleFit: recommendFor, caution }];
  });
  const valuesFor = pattern => [...fields].filter(([key]) => pattern.test(key))
    .flatMap(([, values]) => [...values]).filter(Boolean);
  const textures = [...new Set(valuesFor(/^(?:제형|제품제형|텍스처)$/u))];
  const humectants = formula.ingredients.filter(ingredient => hydrationIngredients.test(normalize(ingredient)));
  const emollients = formula.ingredients.filter(ingredient => emollientIngredients.test(ingredient.trim()));
  const markers = cautionGroups.flatMap(([group, pattern]) => {
    const ingredients = formula.ingredients.filter(ingredient => pattern.test(normalize(ingredient)));
    return ingredients.length ? [{ group, ingredients }] : [];
  });
  const concentrations = valuesFor(/^(?:유효성분함량|주성분함량|기능성성분함량|활성성분함량)$/u)
    .flatMap(value => value.split(/[,;]\s+/u).map(part => part.trim()))
    .flatMap(part => {
      const match = /^(.*?)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*(%|ppm)$/iu.exec(part);
      if (!match || !match[1].trim() || Number(match[2]) > (match[3] === "%" ? 100 : 1_000_000)) return [];
      const ingredient = formula.ingredients.find(item => normalize(item) === normalize(match[1]));
      return ingredient ? [{ ingredient, value: Number(match[2]), unit: match[3].toLowerCase() }] : [];
    });
  const productFitReview = {
    texture: { status: textures.length === 1 ? "official_description" : "unconfirmed", description: textures.length === 1 ? textures[0] : null },
    hydration: { humectants, emollients, perceivedLevel: "unconfirmed" },
    irritation: { markers, sensitiveSkinFit: "unconfirmed" },
    activeIngredients: { concentrations, concentrationStatus: concentrations.length ? "official_amounts_found" : "unconfirmed" },
  };
  return { status: "formula_analysis_ready_for_review", ...formula, ingredientSignals, productFitReview };
}

// Explicit ingredient-label images only. These are review leads, never verified formulas.
// Do not fetch additional URLs here; the reviewer must check source policy and exact identity first.
export function ingredientImageReviewLeads(html, product) {
  let page;
  try { page = new URL(product.officialUrl); } catch { return []; }
  if (page.protocol !== "https:" || page.username || page.password || page.port) return [];
  const tree = parse5.parse(html);
  const attr=(node,key)=>node?.attrs?.find(a=>a.name===key)?.value;
  const nodeText=node=>[...descendants(node)].filter(n=>n.nodeName==="#text").map(n=>n.value).join("").replace(/\s/gu,"");
  const candidates=new Set();
  for(const row of descendants(tree)){
    if(!["tr","dl"].includes(row.nodeName))continue;
    const tags=row.nodeName==="tr"?["th","td"]:["dt","dd"];
    const cells=(row.childNodes??[]).filter(n=>tags.includes(n.nodeName));
    if(cells.length%2)continue;
    for(let i=0;i<cells.length;i+=2){
      if(!/^(?:전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u.test(nodeText(cells[i])))continue;
      for(const img of descendants(cells[i+1])){
        if(img.nodeName!=="img")continue;
        try{
          const u=new URL(attr(img,"ec-data-src")??attr(img,"data-src")??attr(img,"src"),page);
          if(u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&u.origin===page.origin&&/\.(?:png|jpe?g|webp)$/iu.test(u.pathname))candidates.add(u.href);
        }catch{/* not a reviewable link */}
      }
    }
  }
  return [...candidates].slice(0,10);
}

export async function reviewOfficialFormulaPage(html, product, saved, robots, readImage) {
  const result = analyzeOfficialFormula(html, product);
  const image = saved?.officialIngredientImage;
  if (result.status !== "full_formula_or_identity_unconfirmed" ||
      !/^[a-f0-9]{64}$/u.test(image?.sha256 ?? "") ||
      !saved?.ingredients?.length || saved.name !== product.name ||
      saved.volume !== product.volume || saved.category !== product.category ||
      saved.sourceUrl !== product.officialUrl) return result;

  const page = new URL(product.officialUrl);
  const imageUrl = URL.canParse(image.url) && new URL(image.url);
  if (!imageUrl || imageUrl.origin !== page.origin || imageUrl.protocol !== "https:" ||
      imageUrl.username || imageUrl.password || imageUrl.port || imageUrl.search || imageUrl.hash ||
      !imageUrl.pathname.startsWith("/web/upload/NNEditor/") ||
      !allowsPublicCatalogPath(robots, imageUrl.pathname)) return result;

  // A human verified the official artwork. Keep it only while the product and artwork match.
  const fields = readOfficialProductFields(html);
  if ([...fields.keys()].some(key => /전성분|모든성분/u.test(key))) return result;
  const elements = [...descendants(parse5.parse(html))];
  const attribute = (node, key) => node.attrs?.find(item => item.name === key)?.value;
  const metadata = property => elements.filter(node =>
    node.nodeName === "meta" && attribute(node, "property") === property).map(node => attribute(node, "content"));
  const [canonical, otherCanonical] = metadata("og:url");
  const [title, otherTitle] = metadata("og:title");
  const [details, otherDetails] = elements.filter(node => attribute(node, "id") === "prdDetail");
  const removeBrand = value => {
    const brand = normalize(product.brand);
    const name = normalize(value);
    return name.startsWith(brand) ? name.slice(brand.length) : name;
  };
  const expectedTitle = removeBrand(`${product.name} ${product.volume}`);
  const expectedName = removeBrand(product.name);
  const conflictingIdentity = [...fields].some(([key, values]) => {
    if (/^(?:상품명|제품명|품명)$/u.test(key)) {
      return [...values].some(value => ![expectedTitle, expectedName].includes(removeBrand(value)));
    }
    if (/용량|중량|내용량/u.test(key)) {
      return [...values].some(value => normalize(value) !== normalize(product.volume));
    }
    return false;
  });
  if (!canonical || otherCanonical || !URL.canParse(canonical) || new URL(canonical).href !== page.href ||
      !title || otherTitle || removeBrand(title) !== expectedTitle || conflictingIdentity ||
      !details || otherDetails) return result;
  const linkedImage = [...descendants(details)].some(node => {
    if (node.nodeName !== "img") return false;
    const source = attribute(node, "ec-data-src") ?? attribute(node, "src");
    return source && URL.canParse(source, page) && new URL(source, page).href === imageUrl.href;
  });
  if (!linkedImage) return result;

  let bytes;
  try {
    bytes = await readImage(imageUrl.href);
  } catch {
    return { status: "official_source_unavailable" };
  }
  return createHash("sha256").update(bytes).digest("hex") === image.sha256 ?
    { status: "verified_official_ingredient_image_unchanged" } : result;
}

// Prefer fresh formula work over re-fetching unchanged evidence; reserve capacity for rechecks.
// This changes only ordering, never the official-source or recommendation evidence gates.
export function selectFormulaReviewBatch(eligible, { verified, reports, newlyDiscovered, unfinished, allowed, batchLimit, hostLimit }) {
  const batch = [];
  const byHost = new Map();
  const chosen = new Set();
  const categories = new Set(["cleanser", "toner", "serum", "moisturizer", "sunscreen"]);
  const rows = eligible.filter(({ product }) => categories.has(product.category) &&
    !/클렌징\s*밤|\bcleansing[\s-]*balm\b/iu.test(product.name));
  const savedMatches = product => {
    const saved = verified[product.id];
    return saved?.name === product.name && saved.volume === product.volume &&
      saved.category === product.category && saved.sourceUrl === product.officialUrl &&
      Array.isArray(saved.ingredients) && saved.ingredients.length > 0 &&
      Number.isFinite(Date.parse(saved.checkedAt));
  };
  const reportReady = ({ product, url }) => {
    const report = reports.get(product.id);
    return report?.name === product.name && report.volume === product.volume &&
      report.officialUrl === url.href && report.status === "formula_analysis_ready_for_review" &&
      Array.isArray(report.ingredients) && report.ingredients.length > 0;
  };
  const fresh = rows.filter(row => !savedMatches(row.product) && !reportReady(row));
  const freshIds = new Set(fresh.map(row => row.product.id));
  const rechecks = rows.filter(row => !freshIds.has(row.product.id));
  function add(rows, limit, perHost = hostLimit) {
    for (const row of rows) {
      if (batch.length >= limit) break;
      if (chosen.has(row.product.id) || !allowed(row.url.href)) continue;
      const key = row.url.hostname.toLowerCase().replace(/^(?:www|m)\./, "");
      const group = byHost.get(key) ?? [];
      if (group.length >= perHost) continue;
      group.push(row);
      byHost.set(key, group);
      chosen.add(row.product.id);
      batch.push(row);
    }
  }
  // Resume interrupted work first. Reserve one quarter of remaining slots for rechecks.
  add(rows.filter(row => unfinished.has(row.product.id)), batchLimit);
  const freshLimit = batch.length + Math.ceil((batchLimit - batch.length) * 0.75);
  // Half of fresh capacity initially goes to new listings, then fill from the oldest backlog.
  const newLimit = batch.length + Math.ceil((freshLimit - batch.length) / 2);
  add(fresh.filter(row => newlyDiscovered.has(row.product.id)), newLimit, Math.max(1, Math.floor(hostLimit / 2)));
  add(fresh, freshLimit);
  add(rechecks, batchLimit);
  add(fresh, batchLimit);
  return { batch, byHost, freshIds };
}

async function main(source, output, previousPath) {
  if (!source || !output) throw new Error("Provide a discovery snapshot and output path");
  const read = async path => JSON.parse(await readFile(path, "utf8"));
  const discovery = await read(source);
  if (discovery.market !== "KR" || discovery.provenance !== "official_listing_identity_only" ||
      !Array.isArray(discovery.products)) throw new Error("Unrecognized official listing snapshot");
  const previous = previousPath ? await read(previousPath) : {};
  const gate = createCrawlGate(previous.cooldowns, discovery.cooldowns);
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
    if (discontinued.has(product.id) || getAdultFacialScopeIssue(product)) {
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
  const batchLimit = boundedInt(process.env.FORMULA_BATCH_LIMIT, 192, 768);
  const hostLimit = 12;
  const unfinished = new Set(previous.resume?.remaining ?? []);
  const { batch, byHost, freshIds } = selectFormulaReviewBatch(eligible, {
    verified, reports, newlyDiscovered, unfinished, allowed: gate.allowed, batchLimit, hostLimit,
  });
  const checkedAt = new Date().toISOString();
  const readSource = async (url, encoding = "utf8") => (await gate.request(url, headers => exec("curl", [
    "-fsS", "--proto", "=https", "--max-time", "8", "--max-filesize", "3000000",
    "-A", "DearSinceCatalog/1.0", ...headers, "--", url,
  ], { encoding, maxBuffer: 3_000_000 }))).stdout;
  async function review({ product, url }) {
    let result = { status: "official_source_unavailable" };
    try {
      if (!allowed.has(url.origin)) allowed.set(url.origin, await readSource(new URL("/robots.txt", url).href).catch(() => ""));
      const robots = allowed.get(url.origin);
      if (/^\s*(?:user-agent|sitemap)\s*:/im.test(robots) && allowsPublicCatalogPath(robots, url.pathname + url.search)) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        const html = await readSource(url.href);
        result = await reviewOfficialFormulaPage(html, product, verified[product.id],
          robots, imageUrl => readSource(imageUrl, "buffer"));
        if (result.status === "full_formula_or_identity_unconfirmed") {
          const imageReviewLeads = ingredientImageReviewLeads(html, product).filter(link => allowsPublicCatalogPath(robots, new URL(link).pathname + new URL(link).search));
          if (imageReviewLeads.length) result = { ...result, imageReviewLeads, imageEvidenceStatus: "unverified_manual_review_only" };
        }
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
  const remaining = new Set(batch.map(row => row.product.id));
  const checkpoint = createCatalogCheckpoint(output, "formula");
  const deadline = Date.now() + 20 * 60 * 1000;
  let completed = 0;
  const snapshot = () => ({ checkedAt, scope: "ingredient_signals_pending_product_fit_review",
    products: Object.fromEntries(reports), cooldowns: gate.snapshot(), resume: { remaining: [...remaining] } });
  await Promise.all(Array.from({ length: Math.min(queue.length, boundedInt(process.env.FORMULA_WORKERS, 12, 32)) }, async () => {
    for (let group; (group = queue.shift()); ) {
      for (const item of group) {
        if (process.env.CATALOG_CHECKPOINT_REF && Date.now() >= deadline) return;
        if (!gate.allowed(item.url.href)) continue;
        await review(item);
        remaining.delete(item.product.id);
        if (process.env.CATALOG_CHECKPOINT_REF && ++completed % 10 === 0) await checkpoint(snapshot());
      }
    }
  }));
  await checkpoint(snapshot());
  console.log(`${catalog.size - [...discontinued].filter(id => catalog.has(id)).length} active listings in review scope.`);
  console.log(`${batch.filter(row => freshIds.has(row.product.id) && !remaining.has(row.product.id)).length} fresh or unresolved formula candidates checked.`);
  console.log(`${batch.length - remaining.size} official product pages checked; ${batch.filter(({ product }) => !remaining.has(product.id) &&
    reports.get(product.id).status === "formula_analysis_ready_for_review").length} analyses ready for review.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(...process.argv.slice(2));
