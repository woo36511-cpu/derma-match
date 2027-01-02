import { attr, cls, descendants, inline, withBreaks } from "./dom.mjs";
import { declarationEvidence } from "../formula-review-safety.mjs";

const nameLabel = /^(제품명|상품명)$/u;
const sizeLabel = /^(내용물의)?(용량|중량|용량또는중량|용량및중량)$/u;
const ingredientLabel = /^(전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u;
const values = (fields, label) => [...new Set([...fields].filter(([k]) => label.test(k)).flatMap(([,v]) => [...v]))];
const exactly = (fields, key, value) => fields.get(key)?.size === 1 && fields.get(key).has(value);
const skuOf = url => {
  if (!URL.canParse(url)) return null;
  const u = new URL(url);
  return u.protocol === "https:" && !u.username && !u.password && !u.port && !u.search && !u.hash
    ? /^\/product\/[^/]+\/(\d+)(?:\/category\/\d+\/display\/1)?\/$/u.exec(u.pathname)?.[1] : null;
};
const nonContent = new Set(["script", "style", "template", "noscript", "img", "iframe"]);

// Only explicitly matched sale-label/identity pairs qualify. The declaration
// always comes from the live statutory table/panel; changed ingredients are not
// normalized away, and every observed declaration still participates in safety.
export function reviewedOfficialOfferFields(document, product, standardFields, rule) {
  const brand = rule.adapter === "phymongsheOffer" ? "피몽쉐" : "웰라쥬";
  const domain = rule.adapter === "phymongsheOffer" ? "phymongshe.co.kr" : "wellage.co.kr";
  if (product.brand !== brand || product.name !== rule.name || product.sourceProductId !== rule.sku ||
      product.category !== rule.category || product.volume !== rule.volume ||
      product.officialUrl !== rule.url || skuOf(product.officialUrl) !== rule.sku) return null;
  const nodes = [...descendants(document)];
  const canonicalCandidates = nodes.filter(n => n.nodeName === "meta" && attr(n,"property") === "og:url")
    .map(n => attr(n,"content"))
    .filter(url => !(rule.adapter === "wellageOffer" && url === "http://www.wellage.co.kr"));
  if (canonicalCandidates.length !== 1 || skuOf(canonicalCandidates[0]) !== rule.sku ||
      new URL(canonicalCandidates[0]).hostname !== domain) return null;
  if (!exactly(standardFields,"상품명",rule.offer) || !exactly(standardFields,"제품명",rule.legal) ||
      !exactly(standardFields,"제조국","한국") || !exactly(standardFields,rule.adapter === "wellageOffer" ? "책임판매업자" : "화장품책임판매업자",rule.seller) ||
      values(standardFields,nameLabel).some(v => v !== rule.offer && v !== rule.legal) ||
      values(standardFields,sizeLabel).length !== 1 || values(standardFields,sizeLabel)[0] !== rule.volume) return null;
  const standard = declarationEvidence(standardFields);
  if (standard.declarationState === "conflicting") return { conflict:true };
  let declaration;
  if (rule.adapter === "phymongsheOffer") {
    if (standard.declarationState !== "single") return null;
    declaration = values(standardFields,ingredientLabel)[0];
  } else {
    // Wellage uses two desktop/mobile statutory blocks outside the standard
    // table. Inspect both; never treat the generic marketing description as
    // sufficient ingredients or silently drop a conflicting statutory panel.
    const panels = nodes.filter(n => n.nodeName === "div" && cls(n,"prod_info_wrap"))
      .filter(n => n.childNodes.some(x => x.tagName === "h1" && inline(x) === "전성분"));
    if (!panels.length || panels.length > 2) return null;
    const declarations = [];
    for (const panel of panels) {
      const elements = panel.childNodes.filter(n=>n.tagName);
      if (elements.length !== 2 || elements[0].tagName !== "h1" || inline(elements[0]) !== "전성분" ||
          !(elements[1].tagName === "p" || (elements[1].tagName === "div" && cls(elements[1],"prod_ingredient"))) ||
          [...descendants(elements[1])].some(n => nonContent.has(n.nodeName))) return null;
      declarations.push(withBreaks(elements[1]));
    }
    // If marketing or standard declarations are present, they cannot disagree
    // with the statutory panels. Never accept an old hash after a real change.
    if (standard.declarationState !== "absent") declarations.push(...values(standardFields,ingredientLabel));
    const descriptions = standardFields.get("상품간략설명") ?? [];
    if (descriptions.size) declarations.push(...descriptions);
    const evidence = declarations.map(v=>declarationEvidence(new Map([["전성분",new Set([v])]])));
    if (evidence.some(e=>e.declarationState !== "single")) return null;
    if (new Set(evidence.map(e=>e.observedIngredientHash)).size !== 1) return { conflict:true };
    declaration=declarations[0];
  }
  const out = new Map([...standardFields].filter(([key]) => !nameLabel.test(key) && !sizeLabel.test(key) && !ingredientLabel.test(key)));
  out.set("제품명",new Set([product.name]));
  out.set("용량",new Set([product.volume]));
  out.set("전성분",new Set([declaration]));
  return { fields:out };
}
