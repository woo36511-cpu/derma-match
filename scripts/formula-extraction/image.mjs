import { descendants, normalize } from "./dom.mjs";
import { exactSaved } from "../formula-review-safety.mjs";

export function blancNatureImage(document, product, saved, result, fields, rule) {
  if (rule?.adapter !== "blancNature" || product.brand !== "블랑네이처" ||
      product.volume !== rule.volume || result.failureReason !== "identity_fields_mismatch" ||
      result.declarationState !== "absent" || !exactSaved(product, saved)) return null;
  const officialUrl = value => {
    if (!URL.canParse(value)) return null;
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && !url.hash && !url.search &&
      ["www.blancnature.co.kr", "blancnature.co.kr"].includes(url.hostname) ? url : null;
  };
  const page = officialUrl(product.officialUrl);
  const matchesSku = url => url && /^\/product\/[^/]+\/(\d+)\/$/u.exec(url.pathname)?.[1] === rule.sku;
  if (!matchesSku(page)) return null;
  const rendered = officialUrl(saved.officialIngredientImage?.url);
  const original = officialUrl(saved.evidenceUrl);
  const artwork = url => url && /^\/web\/upload\/NNEditor\/\d{8}\/[a-f0-9]+\.(?:webp|jpe?g)$/iu.test(url.pathname);
  if (!artwork(rendered) || !artwork(original) || !/^[a-f0-9]{64}$/u.test(saved.officialIngredientImage?.sha256 ?? ""))
    return null;

  const nodes = [...descendants(document)];
  const attr = (node, name) => node.attrs?.find(value => value.name === name)?.value;
  const meta = property => nodes.filter(node => node.nodeName === "meta" && attr(node, "property") === property)
    .map(node => attr(node, "content"));
  const [canonical, extraCanonical] = meta("og:url");
  const [title, extraTitle] = meta("og:title").filter(value => value !== "블랑네이처");
  const [detail, extraDetail] = nodes.filter(node => attr(node, "id") === "prdDetail");
  if (!matchesSku(officialUrl(canonical)) || extraCanonical !== undefined || extraTitle !== undefined ||
      title !== rule.title ||
      !detail || extraDetail) return null;

  const displayedSizes = [...fields].filter(([label]) => /용량|중량|내용량/u.test(label));
  const goodSize = displayedSizes.every(([, values]) => [...values].every(value => normalize(value) === rule.volume));
  if (fields.get("상품명")?.size !== 1 || !fields.get("상품명").has(title) ||
      (fields.has("제품명") && (fields.get("제품명").size !== 1 || !fields.get("제품명").has(title))) ||
      !goodSize || [...fields.keys()].some(label => /전성분|모든성분/u.test(label))) return null;

  // The matched detail links the same reviewed JPEG as the original of its displayed WebP.
  const linked = [...descendants(detail)].some(node => node.nodeName === "img" &&
    officialUrl(attr(node, "data-origin-src"))?.pathname === original.pathname &&
    officialUrl(attr(node, "ec-data-src") ?? attr(node, "src"))?.pathname === rendered.pathname);
  return linked ? new URL(rendered.pathname, page).href : null;
}
