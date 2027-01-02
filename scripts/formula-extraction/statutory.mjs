import { attr, cls, descendants, inline, withBreaks } from "./dom.mjs";
import { declarationEvidence } from "../formula-review-safety.mjs";
import { normalizeOfficialOfferVolume } from "../watch-roundlab-catalog.mjs";

// TOUN28 requires the separate body only on the reviewed layouts that have it.
export function toun28ReviewedFields(document, product, standardFields, item) {
  if (!item || product.brand !== "톤28" || product.name !== item.name || product.category !== item.category ||
      product.volume !== item.volume || product.sourceProductId !== item.sku ||
      product.officialUrl !== `https://www.toun28.com/renew/product/${item.sku}`) return null;
  const nodes = [...descendants(document)];
  const txt = inline;
  const label = value => value.replace(/\s/gu, "");
  const ingredientLabel = /^(?:전성분|(?:「화장품법」|화장품법)에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u;
  const nameLabel = /^(?:제품명|상품명)$/u;
  const sizeLabel = /^(?:내용물의)?(?:용량|중량|용량또는중량|용량및중량)$/u;
  const title = `${item.name.replace(/^톤28 /u, "")} ${item.volume}`;
  if (nodes.filter(n => n.nodeName === "h1" && txt(n) === title).length !== 1) return null;
  const panels = nodes.filter(n => attr(n, "id") === "panel_notice");
  if (panels.length !== 1) return null;
  const rows = [...descendants(panels[0])].filter(n => n.nodeName === "tr").flatMap(n => {
    const cells = n.childNodes?.filter(c => ["th", "td"].includes(c.nodeName)) ?? [];
    return cells.length === 2 && cells[0].nodeName === "th" && cells[1].nodeName === "td" ?
      [{ key: label(txt(cells[0])), cell: cells[1] }] : [];
  });
  const exactRow = (pattern, expected) => {
    const matched = rows.filter(r => pattern.test(r.key));
    return matched.length === 1 && txt(matched[0].cell).replace(/\s/gu, "") === expected.replace(/\s/gu, "");
  };
  if (!exactRow(nameLabel, item.declaredName) || !exactRow(sizeLabel, item.declaredVolume) ||
      !exactRow(/^제조국$/u, "한국") ||
      !exactRow(/^(?:제조업자및책임판매업자|화장품제조업자\/화장품책임판매업자)$/u, "(주)톤28")) return null;
  const selected = rows.filter(r => ingredientLabel.test(r.key));
  if (selected.length !== 1) return null;
  const elements = selected[0].cell.childNodes.filter(n => n.tagName);
  const [paragraph, button] = elements;
  if (elements.length !== 2 || paragraph.nodeName !== "p" || attr(paragraph, "class") !== "clamp" ||
      button.nodeName !== "button" || attr(button, "class") !== "ingMore" || txt(button) !== "전체 보기") return null;
  const full = txt(paragraph);
  if (txt(selected[0].cell) !== `${full}전체 보기` && txt(selected[0].cell) !== `${full} 전체 보기`) return null;
  const conflict = () => ({ conflict: true });
  const allowedNames = new Set([item.declaredName, item.name, title]);
  const allowedSizes = new Set([item.declaredVolume, item.volume]);
  // Check all recognized disclosures, not just the reviewed panel.
  for (const [key, values] of standardFields) {
    if (nameLabel.test(key) && [...values].some(v => !allowedNames.has(v))) return null;
    if (sizeLabel.test(key) && [...values].some(v => !allowedSizes.has(v))) return null;
    if (ingredientLabel.test(key) && [...values].some(v => v !== full && v !== `${full} 전체 보기` && v !== `${full}전체 보기`)) return conflict();
  }
  const sections = nodes.filter(n => attr(n, "id") === "panel_detail");
  if (sections.length > 1) return null;
  const detailRows = sections.flatMap(n => [...descendants(n)].filter(c => c.nodeName === "section"))
    .flatMap(n => {
      const h = n.childNodes?.find(c => c.nodeName === "h3"), body = n.childNodes?.filter(c => c.nodeName === "p") ?? [];
      return h ? [{key: label(txt(h)), values: body.map(txt)}] : [];
    });
  const detailDeclarations = detailRows.filter(r => ingredientLabel.test(r.key));
  const detailSizes = detailRows.filter(r => sizeLabel.test(r.key));
  if (item.body && (detailDeclarations.length !== 1 || detailSizes.length !== 1)) return null;
  if (detailDeclarations.some(r => r.values.length !== 1 || r.values[0] !== full)) return conflict();
  if (detailSizes.some(r => r.values.length !== 1 || !allowedSizes.has(r.values[0]))) return null;
  const fields = new Map(standardFields);
  for (const key of fields.keys()) if (nameLabel.test(key) || sizeLabel.test(key) || ingredientLabel.test(key)) fields.delete(key);
  fields.set("제품명", new Set([product.name]));
  fields.set("용량", new Set([product.volume]));
  fields.set("전성분", new Set([full]));
  return { fields };
}

// Reviewed Korean Purito Seoul listings use a shorter legal brand name and
// a bullet in the statutory declaration. Some pages list multiple sizes;
// only the exact independently reviewed retailer ID/size is mapped.
// Never generalize the option/name mapping to other IDs.
export function puritoReviewedFields(document, product, standardFields, item) {
  const url = URL.canParse(product.officialUrl) ? new URL(product.officialUrl) : null;
  if (!url || url.origin !== "https://purito.com" || url.username || url.password || url.hash ||
      url.pathname !== encodeURI(item.path) || url.search !== item.search ||
      product.brand !== "퓨리토 서울" || product.name !== `퓨리토 서울 ${item.name}` ||
      product.category !== item.category || product.volume !== item.volume ||
      product.sourceProductId !== item.sku || product.sourceMarket !== "KR" ||
      product.listingUrl !== item.listingUrl) return null;
  const nodes = [...descendants(document)];
  const hasClass = cls;
  const txt = withBreaks;
  const label = value => value.replace(/\s/gu, "");
  const ingredientLabel = /^(?:전성분|화장품법에따라기재[·ㆍ•]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u;
  const nameLabel = /^(?:제품명|상품명)$/u;
  const sizeLabel = /^(?:내용물의)?(?:용량|중량|용량또는중량|용량및중량)$/u;
  const title = nodes.filter(n => n.nodeName === "h1");
  if (title.length !== 1 || txt(title[0]) !== item.name) return null;
  const tables = nodes.filter(n => n.nodeName === "table" && hasClass(n, "product-single__abstract-data"));
  if (tables.length !== 1) return null;
  const rows = [...descendants(tables[0])].filter(n => n.nodeName === "tr").flatMap(n => {
    const cells = n.childNodes?.filter(c => ["th", "td"].includes(c.nodeName)) ?? [];
    return cells.length === 2 && cells[0].nodeName === "th" && cells[1].nodeName === "td" ?
      [{ key: label(txt(cells[0])), value: txt(cells[1]) }] : [];
  });
  const unique = pattern => {
    const matches = rows.filter(r => pattern.test(r.key));
    return matches.length === 1 ? matches[0].value : null;
  };
  const legalName = `퓨리토 ${item.name}`;
  if (unique(nameLabel) !== legalName || unique(sizeLabel) !== item.declaredVolume ||
      unique(/^제조국$/u) !== "대한민국" ||
      unique(/^화장품책임판매업자및화장품제조업자$/u) !== `하이네이처(주) / ${item.manufacturer}`) return null;
  const declarationRows = rows.filter(r => ingredientLabel.test(r.key));
  if (declarationRows.length > 1) return { conflict: true };
  const full = unique(ingredientLabel);
  if (!full) return null;
  // Cross-check the actual separate ingredient accordion and every recognized
  // statutory declaration. A different declaration remains a hard hold.
  const headings = nodes.filter(n => n.nodeName === "h3" && txt(n) === "Ingredients List");
  if (headings.length > 1) return { conflict: true };
  if (headings.length === 1) {
    const parent = headings[0].parentNode;
    if (parent?.nodeName !== "li" || !hasClass(parent, "product-single__extend-item--ingredient")) return null;
    const body = parent.childNodes?.filter(n => n.nodeName === "p") ?? [];
    if (body.length !== 1) return null;
    if (txt(body[0]) !== full) return { conflict: true };
  }
  for (const [key, vals] of standardFields) {
    if (nameLabel.test(key) && [...vals].some(v => v !== legalName && v !== product.name)) return null;
    if (sizeLabel.test(key) && [...vals].some(v => v !== item.declaredVolume && normalizeOfficialOfferVolume(v) !== item.volume)) return null;
    if (ingredientLabel.test(key) && [...vals].some(v => v !== full)) return { conflict: true };
  }
  const fields = new Map(standardFields);
  for (const key of fields.keys()) if (nameLabel.test(key) || sizeLabel.test(key) || ingredientLabel.test(key)) fields.delete(key);
  fields.set("제품명", new Set([product.name]));
  fields.set("용량", new Set([product.volume]));
  fields.set("전성분", new Set([full]));
  return { fields };
}

// TIRTIR uses a separate ingredient accordion and a legal table.
export function tirtirReviewedFields(document, product, standardFields, rule) {
  if (!rule || product.brand !== "티르티르" || product.name !== rule.name ||
      product.sourceProductId !== rule.sku || product.category !== rule.category ||
      product.volume !== rule.volume || product.officialUrl !== rule.url) return null;
  const exact = (key, value) => standardFields.get(key)?.size === 1 && standardFields.get(key).has(value);
  if (!exact("상품명", rule.sales) || !exact("제품명", rule.name) ||
      !exact("용량및중량", rule.volume) || !exact("제조국", "대한민국") ||
      !exact("책임판매업자및제조자", "(주)티르티르 / " + rule.manufacturer)) return null;
  const nodes = [...descendants(document)];
  const txt = withBreaks;
  const normalizedUrl = new URL(rule.url);
  const canonicals = nodes.filter(n => n.nodeName === "meta" && attr(n, "property") === "og:url");
  const canonical = attr(canonicals[0] ?? {}, "content");
  if (canonicals.length !== 1 || !URL.canParse(canonical)) return null;
  const actualUrl = new URL(canonical);
  if (actualUrl.origin !== "https://tirtir.co.kr" || actualUrl.username || actualUrl.password ||
      actualUrl.search || actualUrl.hash ||
      actualUrl.pathname !== normalizedUrl.pathname.replace(/category\/\d+\/display\/1\/$/u, "")) return null;
  const panels = nodes.filter(n => attr(n, "id") === "info_accordion");
  if (panels.length !== 1) return null;
  const children = panels[0].childNodes?.filter(n => n.nodeName === "div") ?? [];
  const headings = children.filter(n => cls(n, "accordion_title") &&
    [...descendants(n)].some(c => cls(c, "accordion_title_text") && txt(c) === "전성분"));
  if (headings.length > 1) return { conflict: true };
  if (headings.length !== 1) return null;
  const content = children[children.indexOf(headings[0]) + 1];
  if (!content || !cls(content, "accordion_content")) return null;
  const bodies = [...descendants(content)].filter(n => cls(n, "accordion_content_text"));
  if (bodies.length !== 1 || [...descendants(bodies[0])].some(n =>
      ["script", "style", "template", "noscript", "img", "iframe"].includes(n.nodeName))) return null;
  const declaration = txt(bodies[0]);
  const accordionEvidence = declarationEvidence(new Map([["전성분", new Set([declaration])]]));
  if (accordionEvidence.declarationState !== "single") return null;
  const standard = declarationEvidence(standardFields);
  if (standard.declarationState !== "absent" &&
      (standard.declarationState !== "single" || standard.observedIngredientHash !== accordionEvidence.observedIngredientHash))
    return { conflict: true };
  const nameLabel = /^(제품명|상품명)$/u;
  const sizeLabel = /^(내용물의)?(용량|중량|용량또는중량|용량및중량)$/u;
  const ingredientLabel = /^(전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u;
  for (const [key, vals] of standardFields) {
    if (nameLabel.test(key) && [...vals].some(v => v !== rule.name && v !== rule.sales)) return null;
    if (sizeLabel.test(key) && [...vals].some(v => normalizeOfficialOfferVolume(v) !== rule.volume)) return null;
  }
  const fields = new Map([...standardFields].filter(([key]) => !nameLabel.test(key) && !sizeLabel.test(key) && !ingredientLabel.test(key)));
  fields.set("제품명", new Set([product.name]));
  fields.set("용량", new Set([product.volume]));
  fields.set("전성분", new Set([declaration]));
  return { fields };
}
