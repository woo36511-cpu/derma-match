import publishedFormulas from "../data/verifiedRoutineFormulas.json";

const hosts = { 아누아: "anua.kr", 마녀공장: "www.manyo.co.kr" };
const types = ["cleanser", "toner", "serum", "moisturizer"];

// A reviewed Korean label may include an explicitly declared former ingredient name.
// Preserve the exact source text and hash; never allow arbitrary colon-delimited text or
// this annotation in unreviewed live API input.
function isIngredientDeclaration(value, fromCatalog) {
  if (typeof value !== "string" || (value.length < 2 && value !== "금") || value.length >= 100) return false;
  if (/^[*\p{L}\p{N}/+()\-,. %·]+$/u.test(value)) return true;
  return fromCatalog && /^[\p{L}\p{N}/+\-,. %·]+\(구명칭:[\p{L}\p{N}/+\-,. %·]+\)$/u.test(value);
}

export function supportsOfficialFormula(product) {
  return Boolean(product?.name && types.includes(product.category) && Object.keys(hosts).some(brand => product.name.startsWith(brand)));
}

export function readOfficialFormula(evidence, product, now = Date.now()) {
  // A newly discovered official row can retain the listed ID while using the older
  // lookup ID for experience statistics. Select only a published formula whose exact
  // domestic source and size still match instead of letting that alias hide the listed record.
  // Prefer the product's own reviewed formula. A reviewed formula alias is only a
  // fallback for an explicitly bridged listing that has not been published under
  // its stable listed ID yet. Experience aliases remain independent.
  const formulaIds = [...new Set([product?.id, product?.formulaLookupId, product?.experienceLookupId].filter(Boolean))];
  const publishedEntry = formulaIds.map(id => [id, publishedFormulas[id]]).find(([, candidate]) =>
    candidate && candidate.sourceUrl === product?.officialUrl && candidate.volume === product?.volume &&
    (!product?.sourceMarket || product.sourceMarket === "KR")) ?? null;
  const published = publishedEntry?.[1] ?? null;
  const publishedThroughReviewedAlias = Boolean(product?.formulaLookupId && publishedEntry?.[0] === product.formulaLookupId);
  const fromCatalog = Boolean(published);
  const publishedWithoutVolume = Boolean(
    fromCatalog &&
    publishedEntry?.[0] === product?.id &&
    /^listed:[0-9a-f]{24}$/u.test(product.id) &&
    product.listingOnly === true &&
    product.volume == null &&
    published.volume == null &&
    /^\d{1,12}$/u.test(String(product.sourceProductId ?? "")) &&
    published.sourceUrl === product.officialUrl &&
    product.officialUrl === product.listingUrl
  );
  if (fromCatalog) evidence = published;
  if ((!fromCatalog && !supportsOfficialFormula(product)) || typeof evidence?.name !== "string" ||
      (!publishedThroughReviewedAlias && evidence.name.normalize("NFKC") !== product.name.normalize("NFKC")) ||
      evidence.category !== product.category ||
      (!/^\d+(?:\.\d+)?(?:ml|g)$/.test(evidence.volume ?? "") &&
        !(fromCatalog && /^\d+(?:\.\d+)?(?:매|개|ea|pads?)$/iu.test(evidence.volume ?? "")) &&
        !publishedWithoutVolume) ||
      typeof evidence.hydrationSignal !== "boolean" ||
      !Array.isArray(evidence.ingredients) || evidence.ingredients.length < 1 || evidence.ingredients.length > 135 ||
      !evidence.ingredients.every(i => isIngredientDeclaration(i, fromCatalog))) return null;
  const knownSize = typeof product.volume === "string" ? product.volume.trim().match(/^(\d+(?:\.\d+)?)\s*(ml|g)$/i) : null;
  if (knownSize && `${Number(knownSize[1])}${knownSize[2].toLowerCase()}` !== evidence.volume) return null;
  const checked = Date.parse(evidence.checkedAt);
  if (!Number.isFinite(checked) || checked > now + 300_000 || now - checked > (fromCatalog ? 90 : 30) * 86400_000) return null;
  if (fromCatalog) return published;
  const brand = Object.keys(hosts).find(name => product.name.startsWith(name));
  try {
    const url = new URL(evidence.sourceUrl);
    const [path, param] = brand === "아누아" ? ["/product/detail.html", "product_no"] : ["/goods/goods_view.php", "goodsNo"];
    if (url.origin !== `https://${hosts[brand]}` || url.username || url.password || url.hash || url.pathname !== path ||
        url.search !== `?${param}=${url.searchParams.get(param)}` || !/^\d{1,12}$/.test(url.searchParams.get(param) ?? "")) return null;
    return { name: product.name, category: product.category, volume: evidence.volume, checkedAt: evidence.checkedAt,
      sourceUrl: url.href, ingredients: evidence.ingredients, hydrationSignal: product.category !== "cleanser" && evidence.hydrationSignal };
  } catch { return null; }
}

export async function checkOfficialFormula(product, fetcher = typeof fetch === "function" ? fetch : null) {
  const published = readOfficialFormula(null, product);
  if (published) return published;
  if (!supportsOfficialFormula(product) || typeof fetcher !== "function") return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7500);
  try {
    const res = await fetcher("/api/official-cosmetic", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: product.name, category: product.category, volume: product.volume, sourceUrl: product.officialUrl }), signal: controller.signal });
    if (!res.ok) return null;
    const payload = await res.json();
    return payload.status === "confirmed" ? readOfficialFormula(payload.evidence, product) : null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}
