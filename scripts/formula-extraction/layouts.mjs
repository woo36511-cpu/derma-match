import { descendants, normalize } from "./dom.mjs";

// Arencia uses labeled divs rather than statutory table rows.
export function arenciaProductFields(document, product, identity, fields) {
  const sku = String(product.sourceProductId ?? "");
  const exactPage = value => {
    if (!/^\d+$/u.test(sku) || !URL.canParse(value)) return false;
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        !["arencia.co.kr", "www.arencia.co.kr"].includes(url.hostname)) return false;
    if (url.pathname === "/product/detail.html") {
      const numbers = url.searchParams.getAll("product_no");
      return numbers.length === 1 && numbers[0] === sku;
    }
    return /^\/product\/[^/]+\/(\d+)\/$/u.exec(url.pathname)?.[1] === sku;
  };
  if (!exactPage(product.officialUrl)) return null;
  const nodes = [...descendants(document)];
  const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value;
  const meta = property => [...new Set(nodes.filter(node => node.nodeName === "meta" && attr(node, "property") === property)
    .map(node => attr(node, "content")).filter(Boolean))];
  const canonical = meta("og:url"), titles = meta("og:title");
  if (canonical.length !== 1 || !exactPage(canonical[0]) || titles.length !== 1 ||
      identity(titles[0].replace(/\s*-\s*아렌시아$/u, "")) !== identity(product.name)) return null;
  const hasClass = (node, name) => attr(node, "class")?.split(/\s+/u).includes(name);
  const text = node => ["style", "script"].includes(node.nodeName) ? "" :
    node.nodeName === "#text" ? node.value : (node.childNodes ?? []).map(text).join("");
  const statutory = new Map();
  const labelsToKeys = new Map([
    ["내용물의용량또는중량", "용량"], ["제조국", "제조국"],
    ["화장품법에따라기재표시하여야하는모든성분", "전성분"], ["전성분", "전성분"],
  ]);
  for (const group of nodes.filter(node => hasClass(node, "product-notify-group"))) {
    const children = group.childNodes ?? [];
    const labels = children.filter(child => hasClass(child, "product-notify-label"));
    if (labels.length !== 1) continue;
    const key = labelsToKeys.get(normalize(text(labels[0])));
    if (!key) continue;
    const values = children.filter(child => hasClass(child, "product-notify-value"));
    if (values.length > 1) return null;
    const inlineValue = children.filter(child => child.nodeName === "p").map(text).join(" ").trim();
    const explicitValue = values.length ? text(values[0]).trim() : "";
    if (inlineValue && explicitValue && inlineValue !== explicitValue) {
      if (key !== "전성분") return null;
      statutory.set(key, new Set([...(statutory.get(key) ?? []), inlineValue, explicitValue]));
      continue;
    }
    const raw = explicitValue || inlineValue;
    const value = raw.normalize("NFKC").replace(/\s+/gu, " ").trim();
    statutory.set(key, new Set([...(statutory.get(key) ?? []), value]));
  }
  const countries = statutory.get("제조국");
  if (countries?.size !== 1 || !/^(한국|대한민국)$/u.test([...countries][0])) return null;
  const combined = new Map(fields);
  for (const key of ["제품명", "상품명"]) {
    if (!fields.has(key)) continue;
    const names = [...fields.get(key)].map(name => identity(name) === identity(product.name) ? product.name : name);
    combined.set(key, new Set(names));
  }
  combined.set("제품명", new Set([...(combined.get("제품명") ?? []), product.name]));
  for (const key of ["용량", "전성분"]) {
    const values = [...(statutory.get(key) ?? [])].map(value => key === "용량" ?
      value.replace(/\s*\/\s*\d+(?:\.\d+)?\s*(?:fl\.\s*)?oz\.?$/iu, "").replace(/\s+/gu, "").toLowerCase() : value);
    if (values.length) combined.set(key, new Set([...(fields.get(key) ?? []), ...values]));
  }
  return combined;
}

export function aprilskinPopupFields(document, product, identity, fields) {
  const sku = /^lookup:aprilskin:(\d+)$/u.exec(product.id)?.[1];
  if (!sku || !URL.canParse(product.officialUrl)) return null;
  const page = new URL(product.officialUrl);
  if (page.protocol !== "https:" || page.username || page.password || page.port ||
      !["aprilskin.com", "www.aprilskin.com", "m.aprilskin.com"].includes(page.hostname) ||
      page.pathname !== "/product/detail.html" || page.searchParams.getAll("product_no").length !== 1 ||
      page.searchParams.get("product_no") !== sku) return null;

  const nodes = [...descendants(document)];
  const attribute = (node, key) => node.attrs?.find(item => item.name === key)?.value;
  const hasClass = (node, name) => attribute(node, "class")?.split(/\s+/u).includes(name);
  const text = node => [...descendants(node)].filter(child => child.nodeName === "#text").map(child => child.value).join("").trim();
  const [canonical, otherCanonical] = nodes.filter(node => attribute(node, "property") === "og:url")
    .map(node => attribute(node, "content"));
  if (otherCanonical !== undefined || !/^https:\/\/(?:www\.|m\.)?aprilskin\.com\/product\/[^/]+\/\d+\/$/u.test(canonical) ||
      !canonical.endsWith(`/${sku}/`)) return null;
  const [disclosure, otherDisclosure] = nodes.filter(node => node.nodeName === "ul" && hasClass(node, "dePrdInfo"));
  const [popup, otherPopup] = nodes.filter(node => attribute(node, "id") === "cpopBody1");
  if (!disclosure || otherDisclosure || !popup || otherPopup) return null;
  const row = label => disclosure.childNodes.filter(node => node.nodeName === "li" &&
    node.childNodes.some(child => child.nodeName === "span" && normalize(text(child)) === label))
    .map(node => node.childNodes.filter(child => child.nodeName !== "span").map(text).join(" ").trim());
  const [name, otherName] = row("제품명");
  const [amount, otherAmount] = row("내용물용량또는중량");
  const size = /^(\d+(?:\.\d+)?\s*(?:ml|g))(?:\s*\|\s*\d+(?:\.\d+)?\s*fl\.\s*oz\.)?$/iu.exec(amount ?? "")?.[1];
  const popupNodes = [...descendants(popup)];
  const [header, otherHeader] = popupNodes.filter(node => hasClass(node, "pp_header"));
  const [body, otherBody] = popupNodes.filter(node => hasClass(node, "depContent"));
  if (!name || otherName || otherAmount || !size || !header || otherHeader || normalize(text(header)) !== "전성분보기" ||
      !body || otherBody ||
      identity(name) !== identity(product.name) || size.replace(/\s+/gu, "").toLowerCase() !== product.volume ||
      /전성분|모든성분/u.test([...fields.keys()].join(" "))) return null;
  const commercialNames = [...(fields.get("상품명") ?? [])];
  if (commercialNames.some(value => identity(value.replace(/^\[NEW\]\s*/iu, "")) !== identity(name))) return null;
  const result = new Map(fields);
  result.delete("상품명");
  result.set("제품명", new Set([name]));
  result.set("용량", new Set([size]));
  result.set("전성분", new Set([text(body)]));
  return result;
}

export function carenologyProductFields(document, product, identity, fields) {
  const sku = /^lookup:carenology:(\d+)$/.exec(product.id)?.[1];
  if (!sku) return null;
  const elements = [...descendants(document)];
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

export function skinHouseProductFields(document, product, identity, fields, rule) {
  const sku = /^lookup:theskinhouse:(\d+)$/.exec(product.id)?.[1];
  if (!sku || rule?.adapter === "skinHouseHold") return null;
  const elements = [...descendants(document)];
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

export function leadersProductFields(document, product, identity, fields) {
  const sku = /^lookup:leaders:(\d+)$/.exec(product.id)?.[1];
  if (!sku) return null;
  const elements = [...descendants(document)];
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
