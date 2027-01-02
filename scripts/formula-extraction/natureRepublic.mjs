import { attr, cls, descendants, inline, tableRows } from "./dom.mjs";
import { declarationEvidence } from "../formula-review-safety.mjs";
import { normalizeOfficialOfferVolume } from "../watch-roundlab-catalog.mjs";

// Only the linked popup can replace the exact statutory opener.
export function natureRepublicPopupFields(document, product, standardFields, rule) {
  const { sku, legal: name, volume, category } = rule;
  const official = `https://www.naturerepublic.com/goods/goods/view?no=${sku}`;
  if (product.brand !== "네이처리퍼블릭" || product.sourceProductId !== sku ||
      product.name !== rule.name ||
      product.volume !== volume || product.category !== category || product.officialUrl !== official) return null;
  const nodes = [...descendants(document)];
  const txt = inline;
  const meta = key => nodes.filter(n => n.nodeName === "meta" && attr(n, "property") === key)
    .map(n => attr(n, "content"));
  const titleMatches = value => value === name || (rule.allowNew && value === "[NEW] " + name);
  const urls = meta("og:url"), titles = meta("og:title");
  if (urls.length !== 1 || urls[0] !== official || titles.length !== 1 || !titleMatches(titles[0])) return null;
  const popups = nodes.filter(n => cls(n, "popup-product-compose"));
  const bodies = nodes.filter(n => cls(n, "product-compose"));
  if (popups.length > 1 || bodies.length > 1) return { conflict: true };
  if (popups.length !== 1 || bodies.length !== 1) return null;
  const body = bodies[0], parent = body.parentNode;
  if (!cls(parent, "popup-content") || ![...descendants(popups[0])].includes(body)) return null;
  const bodyTitles = parent.childNodes.filter(n => n.nodeName === "p" && cls(n, "title"));
  const bodyElements = body.childNodes.filter(n => n.tagName);
  if (bodyTitles.length !== 1 || !titleMatches(txt(bodyTitles[0])) || bodyElements.length !== 1 ||
      !["p", "b"].includes(bodyElements[0].nodeName) ||
      [...descendants(body)].some(n => n.tagName && !["div", "p", "b", "span"].includes(n.nodeName))) return null;
  const tables = nodes.filter(n => n.nodeName === "table" && cls(n, "deliverinfo-table"))
    .map(table => tableRows(table, txt)).filter(rows => rows.some(([k]) => k === "전성분"));
  if (tables.length !== 1) return null;
  const rows = tables[0];
  const one = key => rows.filter(([k]) => k === key).map(([,v]) => v);
  const names = one("상품명"), countries = one("제조국"), sellers = one("화장품책임판매업자"), makers = one("화장품제조업자");
  const sizeLabel = /^(?:용량\/사이즈|(?:내용물의)?(?:용량|중량|용량또는중량|용량및중량))$/u;
  const ruleSizes = rows.filter(([k]) => sizeLabel.test(k)).map(([,v]) => v);
  const link = rows.filter(([k]) => k === "전성분").flatMap(([,v,cell]) =>
    [...descendants(cell)].filter(n => n.nodeName === "a" && v === "전성분 상세보기" &&
      attr(n, "onclick") === "NR.openPop('.popup-product-compose')"));
  if (names.length !== 1 || names[0] !== name || countries.length !== 1 || countries[0] !== "한국" ||
      sellers.length !== 1 || sellers[0] !== "네이처리퍼블릭" || makers.length !== 1 ||
      !["코스맥스", "코스맥스(주)"].includes(makers[0]) || ruleSizes.length !== 1 ||
      normalizeOfficialOfferVolume(ruleSizes[0]) !== volume || link.length !== 1) return null;
  const nameLabel = /^(제품명|상품명)$/u;
  const ingredientLabel = /^(전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u;
  for (const [k, values] of standardFields) {
    if (nameLabel.test(k) && [...values].some(v => v !== name && v !== product.name)) return null;
    if (sizeLabel.test(k) && [...values].some(v => normalizeOfficialOfferVolume(v) !== volume)) return null;
  }
  const observedSizes = standardFields.get("용량/사이즈") ?? new Set();
  if (observedSizes.size !== 1 || normalizeOfficialOfferVolume([...observedSizes][0]) !== volume) return null;
  const declaration = txt(bodyElements[0]);
  const actual = declarationEvidence(new Map([["전성분", new Set([declaration])]]));
  if (actual.declarationState !== "single") return null;
  // Only the exact opener label is replaced. Any separate real declaration must agree.
  const competing = new Map([...standardFields].filter(([k]) => ingredientLabel.test(k))
    .map(([k,vals]) => [k, new Set([...vals].filter(v => k !== "전성분" || v !== "전성분 상세보기"))])
    .filter(([,vals]) => vals.size));
  const other = declarationEvidence(competing);
  if (other.declarationState !== "absent" &&
      (other.declarationState !== "single" || other.observedIngredientHash !== actual.observedIngredientHash)) return { conflict: true };
  const fields = new Map([...standardFields].filter(([k]) => !nameLabel.test(k) && !sizeLabel.test(k) && !ingredientLabel.test(k)));
  fields.set("제품명", new Set([product.name]));
  fields.set("용량", new Set([volume]));
  fields.set("전성분", new Set([declaration]));
  return { fields };
}
