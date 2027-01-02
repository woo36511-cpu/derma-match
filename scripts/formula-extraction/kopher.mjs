import { attr, cls, descendants, withBreaks, tableRows } from "./dom.mjs";
import { declarationEvidence } from "../formula-review-safety.mjs";


// A statutory cell with two independently observed size labels.
export function kopherReviewedFields(document, product, standardFields, rule) {
  if (!rule || product.brand !== "코페르" || product.name !== rule.name ||
      product.sourceProductId !== rule.sku || product.category !== rule.category ||
      product.volume !== rule.volume || product.officialUrl !== rule.url) return null;
  const nodes = [...descendants(document)];
  const txt = withBreaks;
  const canonicals = nodes.filter(n => n.nodeName === "meta" && attr(n, "property") === "og:url");
  const canonical = attr(canonicals[0] ?? {}, "content");
  if (canonicals.length !== 1 || !URL.canParse(canonical)) return null;
  const actual = new URL(canonical), expected = new URL(rule.url);
  if (actual.origin !== expected.origin || actual.username || actual.password || actual.search || actual.hash ||
      actual.pathname !== expected.pathname.replace(/category\/\d+\/display\/1\/$/u, "")) return null;
  const cells = nodes.filter(n => n.nodeName === "td" && cls(n, "kp-ing"));
  if (cells.length > 1) return { conflict: true };
  if (cells.length !== 1 || attr(cells[0], "colspan") !== "2" || cells[0].parentNode?.nodeName !== "tr") return null;
  const cell = cells[0];
  const table = cell.parentNode?.parentNode?.parentNode;
  if (table?.nodeName !== "table") return null;
  const elements = cell.childNodes.filter(n => n.tagName);
  if (elements.length !== 2 || elements[0].nodeName !== "h3" || txt(elements[0]) !== "전성분" ||
      elements[1].nodeName !== "p" || [...descendants(elements[1])].some(n =>
      ["script", "style", "template", "noscript", "img", "iframe"].includes(n.nodeName))) return null;
  const nameLabel = /^(제품명|상품명)$/u, sizeLabel = /^(내용물의)?(용량|중량|용량또는중량|용량및중량)$/u;
  const key = s => s.replace(/\s+/gu, "");
  const tablePairs = tableRows(table, txt);
  const legalNames = tablePairs.filter(([k]) => k === "제품명").map(([,v]) => v);
  const legalSizes = tablePairs.filter(([k]) => sizeLabel.test(k)).map(([,v]) => v);
  const sellers = tablePairs.filter(([k]) => k === "화장품책임판매업자").map(([,v]) => key(v));
  if (legalNames.length !== 1 || legalNames[0] !== rule.legal || legalSizes.length !== 1 ||
      !rule.sizes.includes(legalSizes[0]) || sellers.length !== 1 || sellers[0] !== "(주)베스트이노베이션") return null;
  for (const [k, values] of standardFields) {
    if (nameLabel.test(k) && [...values].some(v => v !== rule.name && v !== rule.legal)) return null;
    if (sizeLabel.test(k) && [...values].some(v => !rule.sizes.includes(v))) return null;
  }
  const allowedSizes = new Set(rule.sizes);
  const sizes = [...standardFields].filter(([k]) => sizeLabel.test(k)).flatMap(([,v]) => [...v]);
  if (!rule.sizes.every(v => sizes.includes(v)) || sizes.some(v => !allowedSizes.has(v))) return null;
  const declaration = txt(elements[1]);
  const extracted = declarationEvidence(new Map([["전성분", new Set([declaration])]]));
  const standard = declarationEvidence(standardFields);
  if (extracted.declarationState !== "single") return null;
  if (standard.declarationState !== "absent" &&
      (standard.declarationState !== "single" || standard.observedIngredientHash !== extracted.observedIngredientHash))
    return { conflict: true };
  const ingredientLabel = /^(전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u;
  const fields = new Map([...standardFields].filter(([k]) => !nameLabel.test(k) && !sizeLabel.test(k) && !ingredientLabel.test(k)));
  fields.set("제품명", new Set([product.name]));
  fields.set("용량", new Set([product.volume]));
  fields.set("전성분", new Set([declaration]));
  return { fields };
}
