import { attr, cls, descendants, normalize, inline } from "./dom.mjs";
import { declarationEvidence } from "../formula-review-safety.mjs";
import { normalizeOfficialOfferVolume } from "../watch-roundlab-catalog.mjs";

export function iopeReviewedListedFields(document, product, standardFields, reviewed) {
  if (!reviewed || product.sourceProductId !== reviewed.sku || product.category !== reviewed.category ||
      product.volume !== reviewed.volume ||
      !new RegExp(`^https://www\\.iope\\.com/product/[^/]+/${reviewed.sku}/category/25/display/1/$`, "u").test(product.officialUrl)) return standardFields;
  const nodes = [...descendants(document)];
  const withClass = cls;
  const text = inline;
  const canonicals = nodes.filter(node => attr(node, "property") === "og:url");
  const canonicalUrl = attr(canonicals[0] ?? {}, "content");
  const codes = nodes.filter(node => node.nodeName === "tr" && attr(node, "rel") === "자체상품코드");
  if (canonicals.length !== 1 ||
      !new RegExp(`^https://(?:www\\.)?iope\\.com/product/[^/]+/${reviewed.sku}/$`, "u").test(canonicalUrl) ||
      codes.length !== 1 || text(codes[0]).replace(/\s/gu, "") !== `자체상품코드${reviewed.code}`) return standardFields;
  const declarations = nodes.filter(node => withClass(node, "ec-base-fold") && withClass(node, "ingredient"))
    .flatMap(node => [...descendants(node)].filter(child => withClass(child, "info")))
    .flatMap(node => node.childNodes.filter(child => child.nodeName === "p").map(text)).filter(Boolean);
  if (!declarations.length) return standardFields;
  const fields = new Map(standardFields);
  fields.set("전성분", new Set([...(standardFields.get("전성분") ?? []), ...declarations]));
  return fields;
}

export function irecipeFields(document, product, fields, rule) {
  if (product.category !== rule.category || product.volume !== rule.volume ||
      product.sourceProductId !== rule.sku || product.officialUrl !== rule.url) return fields;
  const nodes = [...descendants(document)];
  const canonical = nodes.filter(node => node.nodeName === "meta" && attr(node, "property") === "og:url");
  const url = attr(canonical[0] ?? {}, "content");
  if (canonical.length !== 1 || !URL.canParse(url)) return fields;
  const page = new URL(url);
  if (page.origin !== "https://irecipe.com" || /^\/product\/[^/]+\/(\d+)\/$/u.exec(page.pathname)?.[1] !== rule.sku) return fields;
  const text = node => [...descendants(node)].filter(child => child.nodeName === "#text")
    .map(child => child.value).join("").normalize("NFKC").replace(/\s+/gu, " ").trim();
  const candidates = nodes.filter(node => node.nodeName === "div" && attr(node, "class")?.split(/\s+/u).includes("prd_dt_info"));
  if (candidates.length !== 1) return fields;
  const found = new Map();
  for (const node of descendants(candidates[0])) {
    const items = node.childNodes?.filter(child => child.nodeName === "li") ?? [];
    if (node.nodeName === "ul" && items.length === 2 && attr(items[0], "class")?.split(/\s+/u).includes("prd_dt_info_title")) {
      const label = text(items[0]).replace(/\s+/gu, "");
      found.set(label, new Set([...(found.get(label) ?? []), text(items[1])]));
    }
    if (node.nodeName === "details" && normalize(text(node.childNodes.find(child => child.nodeName === "summary") ?? node)) === "전성분") {
      const summaryList = node.childNodes.find(child => child.nodeName === "ul");
      if (summaryList) found.set("전성분요약", new Set([...(found.get("전성분요약") ?? []), text(summaryList)]));
    }
  }
  const exact = (key, value) => found.get(key)?.size === 1 && found.get(key).has(value);
  if (!exact("제조국", "대한민국") || !exact("제품명", rule.legal) ||
      !exact("용량또는중량", rule.volume) || !found.get("전성분")?.size) return fields;
  const combined = new Map(fields);
  const offerNames = fields.get("상품명");
  if (offerNames?.size === 1 && offerNames.has(rule.offer)) {
    combined.delete("상품명"); // The statutory declaration explicitly identifies the 50 g component.
  }
  combined.set("제품명", new Set([...(fields.get("제품명") ?? []), product.name]));
  combined.set("용량또는중량", new Set([...(fields.get("용량또는중량") ?? []), rule.volume]));
  combined.set("전성분", new Set([...(fields.get("전성분") ?? []), ...found.get("전성분"), ...(found.get("전성분요약") ?? [])]));
  return combined;
}

// The Papa Recipe sales title adds pack size and may omit the brand prefix.
export function papaRecipeReviewedFields(product, identity, fields, rule) {
  const { sku } = rule;
  if (product.volume !== rule.volume) return fields;
  const url = URL.canParse(product.officialUrl) ? new URL(product.officialUrl) : null;
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port ||
      !["paparecipe.com", "www.paparecipe.com"].includes(url.hostname) ||
      !/^\/product\/[^/]+\/\d+\/$/u.test(url.pathname) || !url.pathname.endsWith(`/${sku}/`)) return fields;
  const [name, extraName] = fields.get("제품명") ?? [];
  const [title, extraTitle] = fields.get("상품명") ?? [];
  const titleVolumes = [...(title ?? "").matchAll(/\d+(?:\.\d+)?\s*(?:ml|g)(?![a-z])/giu)];
  if (!name || extraName || !title || extraTitle || titleVolumes.length !== 1 ||
      normalizeOfficialOfferVolume(titleVolumes[0][0]) !== product.volume ||
      identity(name) !== identity(product.name) || identity(title) !== identity(product.name)) return fields;
  const reconciled = new Map(fields);
  reconciled.delete("상품명");
  return reconciled;
}

// The latest real Korean collector report contains exact previously reviewed
// SKUs whose sales title and legal product name differ only by the brand prefix.
// Theralogic and UIQ also print the same metric volume with a secondary fl.oz. label.
// Reconcile only these observed representations; other names, packs, metric
// sizes, declaration conflicts and formula changes must retain their guards.
export function reviewedDuplicateIdentityFields(product, fields, identity, rule) {
  if (!rule || product.brand !== rule.brand || product.sourceProductId !== rule.sku ||
      product.category !== rule.category || product.volume !== rule.volume ||
      product.officialUrl !== rule.url || product.name !== (rule.name ?? rule.names[1]) ||
      declarationEvidence(fields).declarationState !== "single") return fields;
  const nameLabel = /^(제품명|상품명)$/u;
  const sizeLabel = /^(내용물의)?(용량|중량|용량또는중량|용량및중량)$/u;
  const values = pattern => [...new Set([...fields].filter(([key]) => pattern.test(key)).flatMap(([, set]) => [...set]))];
  const names = values(nameLabel), sizes = values(sizeLabel);
  const sizeText = s => String(s).normalize("NFKC").toLowerCase().replace(/\s+/gu, "");
  const allowedSizes = new Set(rule.sizes.map(sizeText));
  if (!names.length || !sizes.length ||
      names.some(name => !rule.names.includes(name) || identity(name) !== identity(product.name)) ||
      sizes.some(size => !allowedSizes.has(sizeText(size)))) return fields;
  const reconciled = new Map([...fields].filter(([key]) => !nameLabel.test(key) && !sizeLabel.test(key)));
  reconciled.set("제품명", new Set([product.name]));
  reconciled.set("용량", new Set([product.volume]));
  return reconciled;
}
