import bridge from "../src/utils/listedFormulaBridge.js";
import { boundedInt, createCrawlGate, createCatalogCheckpoint } from "./catalog-resilience.mjs";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { declarationEvidence, formulaHash, safetyReason, exactSaved, retainHardHold, archivedBaseline, identityFieldDiagnostics, latestAttemptEvidence } from "./formula-review-safety.mjs";
import { reviewedFormulaOptionEvidence } from "./reviewed-formula-option-evidence.mjs";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import parse5 from "parse5";
import { ingredientsInfo } from "../src/data/ingredients.js";
import getAdultFacialScopeIssue from "../src/utils/getAdultFacialScopeIssue.js";
import { extractOfficialFormula } from "../server/officialCosmetics.mjs";
import { loadCatalogStores } from "./official-brand-directory.mjs";
import { allowsPublicCatalogPath, stores } from "./sync-official-routine-catalog.mjs";
import { normalizeOfficialOfferVolume, readOfficialFormula, readOfficialProductFields } from "./watch-roundlab-catalog.mjs";

const exec = promisify(execFile);
const normalize = value => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const host = value => value.replace(/^(?:www|m)\./, "");
// Official versions of these pages show different ingredient declarations for the same SKU.
const skinHouseUnresolvedFormulas = new Set(["622", "623", "625"]);

function* descendants(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* descendants(child);
}

const iopeReviewedListedProducts = new Map([
  ["listed:9cb2446bfe2bd8c746918b6e", { sku: "52", category: "cleanser", code: "111132298" }],
  ["listed:c69f8d66a14df62e62b2188f", { sku: "46", category: "toner", code: "111132181" }],
  ["listed:ffff767d128ba05b9b8c45c3", { sku: "20", category: "toner", code: "111132245" }],
  ["listed:c0a87efbace0831b3efe5b35", { sku: "19", category: "moisturizer", code: "111132248" }],
]);

function iopeReviewedListedFields(html, product, standardFields) {
  const reviewed = iopeReviewedListedProducts.get(product.id);
  if (!reviewed || product.sourceProductId !== reviewed.sku || product.category !== reviewed.category ||
      product.volume !== "150ml" ||
      !new RegExp(`^https://www\\.iope\\.com/product/[^/]+/${reviewed.sku}/category/25/display/1/$`, "u").test(product.officialUrl)) return standardFields;
  const nodes = [...descendants(parse5.parse(html))];
  const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value;
  const withClass = (node, name) => attr(node, "class")?.split(/\s+/u).includes(name);
  const text = node => [...descendants(node)].filter(child => child.nodeName === "#text")
    .map(child => child.value).join("").normalize("NFKC").replace(/\s+/gu, " ").trim();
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

function irecipeCeraCreamFields(html, product, fields) {
  if (product.id !== "listed:05b42660e50eea108a2b61c7" || product.brand !== "아이레시피" ||
      product.category !== "moisturizer" || product.volume !== "50g" || product.sourceProductId !== "160" ||
      product.officialUrl !== "https://irecipe.com/product/detail.html?cate_no=150&display_group=1&product_no=160") return fields;
  const nodes = [...descendants(parse5.parse(html))];
  const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value;
  const canonical = nodes.filter(node => node.nodeName === "meta" && attr(node, "property") === "og:url");
  const url = attr(canonical[0] ?? {}, "content");
  if (canonical.length !== 1 || !URL.canParse(url)) return fields;
  const page = new URL(url);
  if (page.origin !== "https://irecipe.com" || !/^\/product\/[^/]+\/160\/$/u.test(page.pathname)) return fields;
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
  if (!exact("제조국", "대한민국") || !exact("제품명", "아쿠아 피토플렉스 세라 크림") ||
      !exact("용량또는중량", "50g") || !found.get("전성분")?.size) return fields;
  const combined = new Map(fields);
  const offerNames = fields.get("상품명");
  if (offerNames?.size === 1 && offerNames.has("아쿠아 피토플렉스 세라 크림 50g+10g")) {
    combined.delete("상품명"); // The statutory declaration explicitly identifies the 50 g component.
  }
  combined.set("제품명", new Set([...(fields.get("제품명") ?? []), product.name]));
  combined.set("용량또는중량", new Set([...(fields.get("용량또는중량") ?? []), "50g"]));
  combined.set("전성분", new Set([...(fields.get("전성분") ?? []), ...found.get("전성분"), ...(found.get("전성분요약") ?? [])]));
  return combined;
}

// Arencia uses labeled divs rather than statutory table rows.
function arenciaProductFields(html, product, identity, fields) {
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
  const nodes = [...descendants(parse5.parse(html))];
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

function aprilskinPopupFields(html, product, identity, fields) {
  const sku = /^lookup:aprilskin:(\d+)$/u.exec(product.id)?.[1];
  if (!sku || !URL.canParse(product.officialUrl)) return null;
  const page = new URL(product.officialUrl);
  if (page.protocol !== "https:" || page.username || page.password || page.port ||
      !["aprilskin.com", "www.aprilskin.com", "m.aprilskin.com"].includes(page.hostname) ||
      page.pathname !== "/product/detail.html" || page.searchParams.getAll("product_no").length !== 1 ||
      page.searchParams.get("product_no") !== sku) return null;

  const nodes = [...descendants(parse5.parse(html))];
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

// Diagnostic only: never relax readOfficialFormula's acceptance criteria.
function unresolvedFormula(reason, retryAction) {
  return { status: "full_formula_or_identity_unconfirmed", failureReason: reason, retryAction };
}
function diagnoseFormulaFields(fields, product, identity) {
  const values = pattern => new Set([...fields].filter(([key]) => pattern.test(key)).flatMap(([, set]) => [...set]));
  const names = values(/^(제품명|상품명)$/u);
  const sizes = values(/^(내용물의)?(용량|중량|용량또는중량|용량및중량)$/u);
  const formulas = values(/^(전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u);
  if (names.size > 1 || sizes.size > 1) return unresolvedFormula("identity_fields_conflicting", "verify_exact_sku");
  const name = [...names][0], size = [...sizes][0];
  const observedVolume=normalizeOfficialOfferVolume(size), expectedVolume=normalizeOfficialOfferVolume(product.volume);
  if ((name && identity(name) !== identity(product.name)) ||
      (size && observedVolume && expectedVolume && observedVolume !== expectedVolume))
    return unresolvedFormula("identity_fields_mismatch", "verify_exact_sku");
  if (formulas.size > 1) return unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations");
  if (!name || !size || !observedVolume)
    return unresolvedFormula("identity_fields_missing_or_unparseable", "inspect_official_identity");
  const formula = [...formulas][0];
  if (!formula || /주요성분|일부성분|상세페이지|별도표기|리뉴얼|및기타/u.test(formula.replace(/\s/gu, "")))
    return unresolvedFormula("complete_ingredient_text_missing", "inspect_official_label_or_authorized_source");
  return unresolvedFormula("ingredient_text_rejected_by_parser", "inspect_full_ingredient_text");
}

// A transient access failure must not erase an earlier unresolved safety hold.
export function retainUnresolvedHold(previous, result, identity, attemptedAt) {
  if (previous?.status === "full_formula_or_identity_unconfirmed" &&
      result.status === "official_source_unavailable" &&
      previous.name === identity.name && previous.volume === identity.volume &&
      previous.officialUrl === identity.officialUrl) {
    return { status: previous.status, failureReason: previous.failureReason ?? "legacy_unresolved",
      identityDiagnostic: previous.identityDiagnostic,
      declarationState: previous.declarationState, observedIngredientHash: previous.observedIngredientHash, formulaChanged: previous.formulaChanged,
      retryAction: previous.retryAction ?? "inspect_official_label_or_authorized_source",
      lastAttemptStatus: result.status, lastAttemptFailureReason: result.failureReason ?? "source_request_failed",
      lastAttemptAt: attemptedAt, ...latestAttemptEvidence(result), unresolvedSince: previous.unresolvedSince ?? previous.attemptedAt };
  }
  return result;
}


// The Korean TOUN28 listing title and regulatory name are distinct, and its
// disclosure's "전체 보기" control is not an ingredient. Only four individually
// reviewed domestic SKUs are mapped; a disagreement remains a safety hold.
const toun28ReviewedProducts = new Map([
  [
    "listed:d535a0e52a853fdd4622c8fe",
    {
      "sku": "1499",
      "category": "cleanser",
      "name": "톤28 시카 PDRN 미셀라 클렌징 워터",
      "volume": "300ml",
      "declaredName": "톤28 해남404 시카 피디알엔 미셀라 클렌징 워터",
      "declaredVolume": "10.15 fl.oz / 300ml",
      "body": true
    }
  ],
  [
    "listed:f468f4efc2fa24627c330286",
    {
      "sku": "1565",
      "category": "toner",
      "name": "톤28 히알시카 토너",
      "volume": "300ml",
      "declaredName": "톤28 해남404 히알루론 시카 토너",
      "declaredVolume": "300ml",
      "body": true
    }
  ],
  [
    "listed:036844a126de0025d97b2625",
    {
      "sku": "1568",
      "category": "serum",
      "name": "톤28 나이아신10% 판테놀 모공 세럼",
      "volume": "30ml",
      "declaredName": "톤28 나이아신아마이드 10퍼센트 판테놀 5퍼센트 세럼",
      "declaredVolume": "30ml",
      "body": true
    }
  ],
  [
    "listed:2b2df789210f0bd5c2bc3c6c",
    {
      "sku": "1271",
      "category": "moisturizer",
      "name": "톤28 히알시카 크림",
      "volume": "50g",
      "declaredName": "톤28 해남404 히알루론 시카 크림",
      "declaredVolume": "50g",
      "body": false
    }
  ]
]);

function toun28ReviewedFields(html, product, standardFields) {
  const item = toun28ReviewedProducts.get(product.id);
  if (!item || product.brand !== "톤28" || product.name !== item.name || product.category !== item.category ||
      product.volume !== item.volume || product.sourceProductId !== item.sku ||
      product.officialUrl !== `https://www.toun28.com/renew/product/${item.sku}`) return null;
  const nodes = [...descendants(parse5.parse(html))];
  const attr = (node, key) => node.attrs?.find(a => a.name === key)?.value;
  const txt = node => [...descendants(node)].filter(n => n.nodeName === "#text").map(n => n.value)
    .join("").normalize("NFKC").replace(/\s+/gu, " ").trim();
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

// The Papa Recipe sales title adds pack size and may omit the brand prefix.
const papaRecipeReviewedSizes = new Map([["1117", "30ml"], ["1916", "50g"]]);

function papaRecipeReviewedFields(product, identity, fields) {
  const sku = /^lookup:paparecipe:(\d+)$/u.exec(product.id)?.[1];
  if (!papaRecipeReviewedSizes.has(sku) || product.volume !== papaRecipeReviewedSizes.get(sku)) return fields;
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

// Reviewed Korean Purito Seoul listings use a shorter legal brand name and
// a bullet in the statutory declaration. Some pages list multiple sizes;
// only the exact independently reviewed retailer ID/size is mapped.
// Never generalize the option/name mapping to other IDs.
const puritoReviewedProducts = new Map([
  ["listed:086400a1745c1b1811423eeb", {
    sku: "5100002008716", category: "toner", volume: "200ml", listingUrl: "https://m.chicor.com/goods/5100002008716", name: "원더 릴리프 센텔라 토너 언센티드",
    path: "/ko/product/원더-릴리프-센텔라-토너-언센티드/", search: "",
    declaredVolume: "200 mL / 30 mL", manufacturer: "옥시젠디벨롭먼트(주)",
  }],
  ["listed:8664c330f89ee9f6ac14078e", {
    sku: "5100002003610", category: "toner", volume: "200ml", listingUrl: "https://m.chicor.com/goods/5100002003610", name: "오트 피디알엔 젠틀 리파이닝 토너",
    path: "/ko/product/오트-pdrn-젠틀-리파이닝-토너/", search: "?sort=toner-essence",
    declaredVolume: "200 mL", manufacturer: "나우코스(주)",
  }],
  ["listed:6ecd42abffa6a7ad7fc98a7d", {
    sku: "F746151191", category: "cleanser", volume: "150ml",
    listingUrl: "https://itempage3.auction.co.kr/DetailView.aspx?itemno=F746151191",
    name: "오트 인 젠틀 익스폴레이팅 페이스 클렌저",
    path: "/ko/product/오트-인-젠틀-익스폴레이팅-페이스-클렌저/", search: "",
    declaredVolume: "150 mL", manufacturer: "한국콜마(주)",
  }],
  ["listed:2b62882fc63c04dbcc79bd05", {
    sku: "5100002003611", category: "moisturizer", volume: "100ml",
    listingUrl: "https://chicor.com/goods/5100002003611",
    name: "오트 인 카밍 젤 크림",
    path: "/ko/product/new-오트-인-카밍-젤-크림/", search: "",
    declaredVolume: "100 mL", manufacturer: "(주)엠엘에스",
  }],
  ["listed:c7fa8bd286012d5700efd9a4", {
    sku: "5100002008717", category: "moisturizer", volume: "50ml",
    listingUrl: "https://chicor.com/goods/5100002008717",
    name: "원더 릴리프 센텔라 크림 언센티드",
    path: "/ko/product/원더-릴리프-센텔라-크림-언센티드/", search: "?sort=centella-asiatica",
    declaredVolume: "50 mL / 15 mL", manufacturer: "옥시젠디벨롭먼트(주)",
  }],
]);

function puritoReviewedFields(html, product, standardFields) {
  const item = puritoReviewedProducts.get(product.id);
  if (!item) return null;
  const url = URL.canParse(product.officialUrl) ? new URL(product.officialUrl) : null;
  if (!url || url.origin !== "https://purito.com" || url.username || url.password || url.hash ||
      url.pathname !== encodeURI(item.path) || url.search !== item.search ||
      product.brand !== "퓨리토 서울" || product.name !== `퓨리토 서울 ${item.name}` ||
      product.category !== item.category || product.volume !== item.volume ||
      product.sourceProductId !== item.sku || product.sourceMarket !== "KR" ||
      product.listingUrl !== item.listingUrl) return null;
  const nodes = [...descendants(parse5.parse(html))];
  const hasClass = (node, cls) => node.attrs?.find(a => a.name === "class")?.value.split(/\s+/u).includes(cls);
  const txt = node => [...descendants(node)].map(n => n.nodeName === "#text" ? n.value : n.nodeName === "br" ? " " : "")
    .join("").normalize("NFKC").replace(/\s+/gu, " ").trim();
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

// The latest real Korean collector report contains exact previously reviewed
// SKUs whose sales title and legal product name differ only by the brand prefix.
// Theralogic and UIQ also print the same metric volume with a secondary fl.oz. label.
// Reconcile only these observed representations; other names, packs, metric
// sizes, declaration conflicts and formula changes must retain their guards.
const reviewedDuplicateIdentity = new Map([
  ["listed:bd2ef031a94051945279f3db", {
    brand: "코스노리", sku: "518", category: "moisturizer", volume: "120ml",
    url: "https://m.cosnori.com/product/detail.html?cate_no=43&display_group=3&product_no=518",
    names: ["피디알엔 리페어 에센셜 플루이드", "코스노리 피디알엔 리페어 에센셜 플루이드"],
    sizes: ["120ml"]
  }],
  ["listed:d21eb8d8b6b46cc9deaffa0c", {
    brand: "유이크", sku: "834", category: "serum", volume: "30ml",
    url: "https://theuiq.com/product/detail.html?cate_no=272&display_group=1&product_no=834",
    names: ["유이크 리쥬바이옴 이엑스 리프팅 앰플", "리쥬바이옴 이엑스 리프팅 앰플 30ml"],
    name: "유이크 리쥬바이옴 이엑스 리프팅 앰플 30ml",
    sizes: ["30 mL / 1.01 fl.oz."]
  }],
  ["listed:f92be308990d0679829b53cb", {
    brand: "테라로직", sku: "184", category: "toner", volume: "500ml",
    url: "https://www.theralogic.co.kr/product/%ED%9E%88%EC%95%8C%EC%8B%9C%EC%B9%B4-%ED%86%A0%ED%83%88-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-10d-%ED%86%A0%EB%84%88/184/category/95/display/1/",
    names: ["히알시카 토탈 모이스처 10D 토너", "테라로직 히알시카 토탈 모이스처 10D 토너"],
    sizes: ["500ml", "500ml (16.9 fl.oz.)"]
  }]
]);
function reviewedDuplicateIdentityFields(product, fields, identity) {
  const rule = reviewedDuplicateIdentity.get(product.id);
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


// Six real Korean product pages put the statutory full list in a separate
// ingredient accordion, outside the product information table. The exact
// sales title, legal name, manufacturer, volume and canonical SKU must agree.
const tirtirReviewedProducts = new Map([
  ["listed:23950c7ee5affa8c72eb1875", {"sku": "2030", "name": "티르티르 비타 글루타치온 3X 크림", "sales": "비타 글루타치온 3X 크림", "volume": "50ml", "category": "moisturizer", "url": "https://tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%81%AC%EB%A6%BC/2030/category/203/display/1/", "manufacturer": "(주)코스메카코리아"}],
  ["listed:302aedba03a115ed2b23d617", {"sku": "1998", "name": "티르티르 하이드로 부스트 엔자임 파우더 워시", "sales": "하이드로 부스트 엔자임 파우더 워시", "volume": "75g", "category": "cleanser", "url": "https://www.tirtir.co.kr/product/%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%B6%80%EC%8A%A4%ED%8A%B8-%EC%97%94%EC%9E%90%EC%9E%84-%ED%8C%8C%EC%9A%B0%EB%8D%94-%EC%9B%8C%EC%8B%9C/1998/category/204/display/1/", "manufacturer": "한국콜마(주)"}],
  ["listed:87509a2bbe515c1afc5ec6f1", {"sku": "2094", "name": "티르티르 포렉셀 세범 컨트롤 머드 폼", "sales": "포렉셀 세범 컨트롤 머드 폼", "volume": "150ml", "category": "cleanser", "url": "https://www.tirtir.co.kr/product/%ED%8F%AC%EB%A0%89%EC%85%80-%EC%84%B8%EB%B2%94-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%EB%A8%B8%EB%93%9C-%ED%8F%BC/2094/category/204/display/1/", "manufacturer": "(주)나우코스"}],
  ["listed:e972964b67202a31dd74ff30", {"sku": "1841", "name": "티르티르 밀크 크리미 폼 클렌저", "sales": "밀크 크리미 폼 클렌저", "volume": "90g", "category": "cleanser", "url": "https://www.tirtir.co.kr/product/%EB%B0%80%ED%81%AC-%ED%81%AC%EB%A6%AC%EB%AF%B8-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80/1841/category/204/display/1/", "manufacturer": "한국콜마(주)"}],
  ["listed:ed135ebf4001a0c2321dc758", {"sku": "2029", "name": "티르티르 비타 글루타치온 3X 토너", "sales": "비타 글루타치온 3X 토너", "volume": "150ml", "category": "toner", "url": "https://tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%86%A0%EB%84%88/2029/category/203/display/1/", "manufacturer": "(주)코스메카코리아"}],
  ["listed:ef724275c097013ff9dd05af", {"sku": "2032", "name": "티르티르 비타 글루타치온 3X 오일 투 폼", "sales": "비타 글루타치온 3X 클렌징 오일 투 폼", "volume": "190ml", "category": "cleanser", "url": "https://www.tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-%ED%88%AC-%ED%8F%BC/2032/category/204/display/1/", "manufacturer": "(주)에코먼트"}]
]);

function tirtirReviewedFields(html, product, standardFields) {
  const rule = tirtirReviewedProducts.get(product.id);
  if (!rule || product.brand !== "티르티르" || product.name !== rule.name ||
      product.sourceProductId !== rule.sku || product.category !== rule.category ||
      product.volume !== rule.volume || product.officialUrl !== rule.url) return null;
  const exact = (key, value) => standardFields.get(key)?.size === 1 && standardFields.get(key).has(value);
  if (!exact("상품명", rule.sales) || !exact("제품명", rule.name) ||
      !exact("용량및중량", rule.volume) || !exact("제조국", "대한민국") ||
      !exact("책임판매업자및제조자", "(주)티르티르 / " + rule.manufacturer)) return null;
  const nodes = [...descendants(parse5.parse(html))];
  const attr = (node, key) => node.attrs?.find(a => a.name === key)?.value;
  const cls = (node, name) => attr(node, "class")?.split(/\s+/u).includes(name);
  const txt = node => [...descendants(node)].map(n => n.nodeName === "#text" ? n.value : n.nodeName === "br" ? " " : "")
    .join("").normalize("NFKC").replace(/\s+/gu, " ").trim();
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


// Ultra V's exact 50 ml Korean disclosure has two adjacent continuation
// rows in the same statutory table. The first row alone is not a formula.
function ultraVRenewdermFields(html, product, standardFields) {
  if (product.id !== "listed:ad2c21b50aca72b095d2b402" || product.brand !== "울트라브이" ||
      product.name !== "울트라브이 리뉴덤 플러스 50ml" || product.category !== "moisturizer" ||
      product.volume !== "50ml" || product.sourceProductId !== "1000000043" ||
      product.officialUrl !== "https://ultravcosmetic.com/goods/goods_view.php?goodsNo=1000000043") return null;
  const nodes = [...descendants(parse5.parse(html))];
  const attr = (node,key) => node.attrs?.find(a=>a.name===key)?.value;
  const cls = (node,name) => attr(node,"class")?.split(/\s+/u).includes(name);
  const txt = node => [...descendants(node)].map(n=>n.nodeName==="#text"?n.value:n.nodeName==="br"?" ":"")
    .join("").normalize("NFKC").replace(/\s+/gu," ").trim();
  const canonicals=nodes.filter(n=>n.nodeName==="link"&&attr(n,"rel")==="canonical");
  if (canonicals.length!==1 || attr(canonicals[0],"href")!=="https://uvdrk.co.kr/goods/goods_view.php?goodsNo=1000000043") return null;
  const titles=nodes.filter(n=>n.nodeName==="h3"&&cls(n.parentNode,"item_detail_tit"));
  if (titles.length!==1 || txt(titles[0])!=="리뉴덤 플러스 50ml") return null;
  const tables=nodes.filter(n=>n.nodeName==="table"&&cls(n,"left_table_type"));
  if (tables.length!==1) return null;
  const rows=[...descendants(tables[0])].filter(n=>n.nodeName==="tr");
  const cells=row=>row.childNodes?.filter(n=>["th","td"].includes(n.nodeName))??[];
  const pairs=rows.flatMap(r=>{
    const cs=cells(r);
    return cs.length===4&&cs.every((n,i)=>n.nodeName===(i%2===0?"th":"td"))?
      [[txt(cs[0]),txt(cs[1])],[txt(cs[2]),txt(cs[3])]]:[];
  });
  const exact=(key,value)=>pairs.filter(([k])=>k===key).length===1&&pairs.some(([k,v])=>k===key&&v===value);
  if (!exact("용량 및 중량","50ml")||!exact("제조국","대한민국")||
      !exact("제조업자 및 제조판매업자","제조업자:(주)뉴앤뉴 / 제조판매업자:(주)유브이디알케이")) return null;
  const ingredientRows=rows.filter(r=>cells(r).some(c=>c.nodeName==="th"&&txt(c)==="전성분"));
  if (ingredientRows.length>1) return { conflict:true };
  if (ingredientRows.length!==1 || rows.indexOf(ingredientRows[0])!==rows.length-2 ||
      rows.at(-1).parentNode!==ingredientRows[0].parentNode) return null;
  const first=cells(ingredientRows[0]), second=cells(rows.at(-1));
  if ([first,second].some(cs=>cs.length!==2||cs[0].nodeName!=="th"||
      cs[1].nodeName!=="td"||attr(cs[1],"colspan")!=="3"||
      [...descendants(cs[1])].some(n=>["script","style","template","noscript","img","iframe"].includes(n.nodeName)))||
      txt(second[0])!=="") return null;
  const firstPart=txt(first[1]), secondPart=txt(second[1]);
  const firstEvidence=declarationEvidence(new Map([["전성분",new Set([firstPart])]]));
  const standard=declarationEvidence(standardFields);
  // The generic extractor must contain exactly the first label, not any additional declaration.
  if(firstEvidence.declarationState!=="single"||standard.declarationState!=="single"||
      firstEvidence.observedIngredientHash!==standard.observedIngredientHash) return { conflict:true };
  const parts=s=>s.split(/(?:(?<!\d),|,(?!\d))(?![^()]*\))/u);
  if(parts(firstPart).length!==29||parts(secondPart).length!==15) return null;
  const full=firstPart+", "+secondPart;
  if(declarationEvidence(new Map([["전성분",new Set([full])]])).declarationState!=="single") return null;
  const nameLabel=/^(제품명|상품명)$/u, sizeLabel=/^(내용물의)?(용량|중량|용량또는중량|용량및중량)$/u;
  for(const [key,vals] of standardFields){
    if(nameLabel.test(key)&&[...vals].some(v=>v!==product.name&&v!=="리뉴덤 플러스 50ml"))return null;
    if(sizeLabel.test(key)&&[...vals].some(v=>normalizeOfficialOfferVolume(v)!=="50ml"))return null;
  }
  const fields=new Map([...standardFields].filter(([key])=>!nameLabel.test(key)&&!sizeLabel.test(key)&&key!=="전성분"));
  fields.set("제품명",new Set([product.name])); fields.set("용량",new Set([product.volume])); fields.set("전성분",new Set([full]));
  return {fields};
}

// Four individually reviewed Kopher domestic pages place the statutory list in
// a one-cell table row. The legal name, both size renderings and official SKU
// must agree. Never select a marketing ingredient summary or a conflicting list.
const kopherReviewedProducts = new Map([
  [
    "listed:448902b325999e9466252262",
    {
      "sku": "203",
      "name": "코페르 글로우케어 B3 토너",
      "legal": "코페르 글로우 케어 B3 토너",
      "volume": "200ml",
      "category": "toner",
      "url": "https://kopher.co.kr/product/%EA%B8%80%EB%A1%9C%EC%9A%B0%EC%BC%80%EC%96%B4-b3-%ED%86%A0%EB%84%88-200ml/203/category/152/display/1/",
      "sizes": [
        "200mL",
        "200mL / 6.76 FL. OZ."
      ]
    }
  ],
  [
    "listed:a6d543b36c3f02cd26ae2f41",
    {
      "sku": "247",
      "name": "코페르 루미너스 듀이 세럼",
      "legal": "코페르 루미너스 듀이 세럼",
      "volume": "29g",
      "category": "serum",
      "url": "https://kopher.co.kr/product/%EB%A3%A8%EB%AF%B8%EB%84%88%EC%8A%A4-%EB%93%80%EC%9D%B4-%EC%84%B8%EB%9F%BC-29g/247/category/152/display/1/",
      "sizes": [
        "29g",
        "29g / 1.02 oz."
      ]
    }
  ],
  [
    "listed:af79771b62531b11cf43fa2f",
    {
      "sku": "139",
      "name": "코페르 큐리페어 밸런스 에멀젼",
      "legal": "코페르 큐리페어 밸런스 에멀전",
      "volume": "200ml",
      "category": "moisturizer",
      "url": "https://kopher.co.kr/product/%ED%81%90%EB%A6%AC%ED%8E%98%EC%96%B4-%EB%B0%B8%EB%9F%B0%EC%8A%A4-%EC%97%90%EB%A9%80%EC%A0%BC-200ml/139/category/152/display/1/",
      "sizes": [
        "200mL",
        "200mL / 6.76 FL. OZ."
      ]
    }
  ],
  [
    "listed:f43f0f24c13dc2fd3def5313",
    {
      "sku": "236",
      "name": "코페르 큐리페어 하이드레이팅 클렌징 밀크",
      "legal": "코페르 큐리페어 하이드레이팅 클렌징 밀크",
      "volume": "200ml",
      "category": "cleanser",
      "url": "https://kopher.co.kr/product/%ED%81%90%EB%A6%AC%ED%8E%98%EC%96%B4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A0%88%EC%9D%B4%ED%8C%85-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%B0%80%ED%81%AC-200ml/236/category/152/display/1/",
      "sizes": [
        "200mL",
        "200 mL / 6.76 fl. oz."
      ]
    }
  ]
]);

function kopherReviewedFields(html, product, standardFields) {
  const rule = kopherReviewedProducts.get(product.id);
  if (!rule || product.brand !== "코페르" || product.name !== rule.name ||
      product.sourceProductId !== rule.sku || product.category !== rule.category ||
      product.volume !== rule.volume || product.officialUrl !== rule.url) return null;
  const nodes = [...descendants(parse5.parse(html))];
  const attr = (node, key) => node.attrs?.find(a => a.name === key)?.value;
  const cls = (node, name) => attr(node, "class")?.split(/\s+/u).includes(name);
  const txt = node => [...descendants(node)].map(n => n.nodeName === "#text" ? n.value : n.nodeName === "br" ? " " : "")
    .join("").normalize("NFKC").replace(/\s+/gu, " ").trim();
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
  const tablePairs = [...descendants(table)].filter(n => n.nodeName === "tr").flatMap(row => {
    const cells = row.childNodes.filter(n => ["th","td"].includes(n.nodeName));
    return cells.length === 2 && cells[0].nodeName === "th" && cells[1].nodeName === "td" ?
      [[key(txt(cells[0])), txt(cells[1])]] : [];
  });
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

// These three Korean Nature Republic SKUs expose their statutory declaration in
// the product-compose popup, while the legal table contains only its opener.
// Bind the popup and both size displays to the exact domestic SKU before reading it.
const natureRepublicPopupProducts = new Map([
  ["listed:c5fbfbab9ee2b2819a452f7d", ["15065", "루트베리어 하이드로 토너", "500ml", "toner"]],
  ["listed:26dcabf5db4dd8d196f5c1a5", ["15066", "루트베리어 리페어 세럼", "50ml", "serum"]],
  ["listed:362e13595101911d2e2eb6e0", ["15350", "루트베리어 컴포트 크림", "80g", "moisturizer"]],
]);
function natureRepublicPopupFields(html, product, standardFields) {
  const rule = natureRepublicPopupProducts.get(product.id);
  if (!rule) return null;
  const [sku, name, volume, category] = rule;
  const official = `https://www.naturerepublic.com/goods/goods/view?no=${sku}`;
  if (product.brand !== "네이처리퍼블릭" || product.sourceProductId !== sku ||
      product.name !== `네이처리퍼블릭 ${name.replace(/^루트베리어/u, "루트 베리어")} ${volume}` ||
      product.volume !== volume || product.category !== category || product.officialUrl !== official) return null;
  const nodes = [...descendants(parse5.parse(html))];
  const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value;
  const cls = (node, name) => attr(node, "class")?.split(/\s+/u).includes(name);
  const txt = node => [...descendants(node)].filter(child => child.nodeName === "#text")
    .map(child => child.value).join("").normalize("NFKC").replace(/\s+/gu, " ").trim();
  const meta = key => nodes.filter(n => n.nodeName === "meta" && attr(n, "property") === key)
    .map(n => attr(n, "content"));
  const titleMatches = value => value === name || (sku === "15350" && value === "[NEW] " + name);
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
  const tableRows = table => [...descendants(table)].filter(n => n.nodeName === "tr").flatMap(row => {
    const cells = row.childNodes.filter(n => ["th", "td"].includes(n.nodeName));
    return cells.length === 2 && cells[0].nodeName === "th" && cells[1].nodeName === "td"
      ? [[txt(cells[0]).replace(/\s+/gu, ""), txt(cells[1]), cells[1]]] : [];
  });
  const tables = nodes.filter(n => n.nodeName === "table" && cls(n, "deliverinfo-table"))
    .map(tableRows).filter(rows => rows.some(([k]) => k === "전성분"));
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

export function analyzeOfficialFormula(html, product) {
  const prefixes = [product.brand, product.brandAlias].filter(Boolean).map(normalize)
    .filter(Boolean).sort((a, b) => b.length - a.length);
  const identity = value => {
    const title = product.brand === "바이오더마" ? value.replace(/^\[인보라 PICK!\]\s*/iu, "") : value;
    const name = normalize(title.replace(/\d+(?:\.\d+)?\s*(?:ml|g)(?![a-z])/giu, "").replace(/(?:,?\s*1개)\s*$/iu, ""));
    const prefix = prefixes.find(prefix => name.startsWith(prefix));
    return prefix ? name.slice(prefix.length) : name;
  };
  const standardFields = readOfficialProductFields(html);
  const purito = puritoReviewedFields(html, product, standardFields);
  if (purito?.conflict) return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), declarationState: "conflicting" };
  if (puritoReviewedProducts.has(product.id) && !purito?.fields)
    return { ...unresolvedFormula("identity_fields_mismatch", "reverify_current_label"), ...declarationEvidence(standardFields),
      identityDiagnostic: identityFieldDiagnostics(standardFields, product, identity, normalizeOfficialOfferVolume) };
  const toun28 = toun28ReviewedFields(html, product, standardFields);
  if (toun28?.conflict) return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), declarationState: "conflicting" };
  const tirtir = tirtirReviewedFields(html, product, standardFields);
  if (tirtir?.conflict) return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), declarationState: "conflicting" };
  if (tirtirReviewedProducts.has(product.id) && !tirtir?.fields && declarationEvidence(standardFields).declarationState !== "conflicting")
    return { ...unresolvedFormula("identity_fields_mismatch", "reverify_current_label"), ...declarationEvidence(standardFields),
      identityDiagnostic: identityFieldDiagnostics(standardFields, product, identity, normalizeOfficialOfferVolume) };
  const ultraV = ultraVRenewdermFields(html, product, standardFields);
  if (ultraV?.conflict) return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), declarationState: "conflicting" };
  if (product.id === "listed:ad2c21b50aca72b095d2b402" && !ultraV?.fields && declarationEvidence(standardFields).declarationState !== "conflicting")
    return { ...unresolvedFormula("identity_fields_mismatch", "reverify_current_label"), ...declarationEvidence(standardFields),
      identityDiagnostic: identityFieldDiagnostics(standardFields, product, identity, normalizeOfficialOfferVolume) };
  const kopher = kopherReviewedFields(html, product, standardFields);
  if (kopher?.conflict) return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), declarationState: "conflicting" };
  if (kopherReviewedProducts.has(product.id) && !kopher?.fields && declarationEvidence(standardFields).declarationState !== "conflicting")
    return { ...unresolvedFormula("identity_fields_mismatch", "reverify_current_label"), ...declarationEvidence(standardFields),
      identityDiagnostic: identityFieldDiagnostics(standardFields, product, identity, normalizeOfficialOfferVolume) };
  const natureRepublic = natureRepublicPopupFields(html, product, standardFields);
  if (natureRepublic?.conflict) return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), declarationState: "conflicting" };
  if (natureRepublicPopupProducts.has(product.id) && !natureRepublic?.fields)
    return { ...unresolvedFormula("brand_specific_identity_or_disclosure_unresolved", "inspect_brand_parser_and_exact_sku"), ...declarationEvidence(standardFields),
      identityDiagnostic: identityFieldDiagnostics(standardFields, product, identity, normalizeOfficialOfferVolume) };
  const standardEvidence = declarationEvidence(purito?.fields ?? toun28?.fields ?? tirtir?.fields ?? ultraV?.fields ?? kopher?.fields ?? natureRepublic?.fields ?? standardFields);
  if (standardEvidence.declarationState === "conflicting")
    return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), ...standardEvidence };
  let fields = purito?.fields ?? toun28?.fields ?? tirtir?.fields ?? ultraV?.fields ?? kopher?.fields ?? natureRepublic?.fields ?? standardFields;
  fields = reviewedDuplicateIdentityFields(product, fields, identity);
  if (product.brand === "파파레서피") fields = papaRecipeReviewedFields(product, identity, fields);
  if (product.brand === "아이레시피") fields = irecipeCeraCreamFields(html, product, standardFields);
  if (product.brand === "아이오페") fields = iopeReviewedListedFields(html, product, standardFields);
  // The current Korean Numbuzin 49 disclosure inserts layout whitespace inside ingredient names.
  // Canonicalize only when the exact official SKU, size, and complete ordered declaration match.
  if (product.id === "lookup:numbuzin:49" && product.brand === "넘버즈인" &&
      product.category === "toner" && product.volume === "200ml" &&
      product.officialUrl === "https://numbuzin.com/product/5%EB%B2%88-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8c-%EB%B9%84%ED%83%80%EC%88%98%EC%95%A1-%EC%97%90%EC%84%BC%EC%85%9C-%ED%86%A0%EB%84%88-200ml/49/") {
    const expected = ["정제수","다이프로필렌글라이콜","글리세린","나이아신아마이드","1,2-헥산다이올","부틸렌글라이콜","폴리글리세린-3","비타민나무수","아크릴레이트/C10-30알킬아크릴레이트크로스폴리머","트로메타민","에리스리톨","펜틸렌글라이콜","3-O-에틸아스코빅애씨드","에틸헥실글리세린","폴리글리세릴-4카프레이트","아데노신","글루타티온","하이드로제네이티드레시틴","다이소듐이디티에이","마데카소사이드","황련뿌리추출물","데실글루코사이드","카프릴릴글라이콜","세라마이드엔피","아스코빅애씨드","비사보롤","판테놀","토코페롤","알부틴","아세틸헥사펩타이드-8","헥사펩타이드-9","노나펩타이드-1","팔미토일펜타펩타이드-4","팔미토일트라이펩타이드-1","팔미토일테트라펩타이드-7"];
    const declarations = [...standardFields].filter(([key]) =>
      /^(전성분|화장품법에따라기재[·ㆍ]?표시하여야하는모든성분|화장품법에따라기재해야하는모든성분)$/u.test(key));
    const compact = value => value.normalize("NFKC").replace(/[\s\u200b]/gu, "");
    if (declarations.length === 1 && declarations[0][1].size === 1 &&
        compact([...declarations[0][1]][0]) === compact(expected.join(","))) {
      fields = new Map(standardFields);
      fields.set(declarations[0][0], new Set([expected.join(", ")]));
    } else {
      // A more permissive delimiter parser must not bypass this SKU-specific exact declaration guard.
      return { ...unresolvedFormula("brand_specific_identity_or_disclosure_unresolved", "reverify_current_label"), ...standardEvidence };
    }
  }
  // This Korean Anua SKU uses a div disclosure. Its domestic retailer disclosure confirms the ingredient spelling.
  if (product.id === "listed:6360979ff31a485a3140337c" && product.brand === "아누아" &&
      product.category === "moisturizer" && product.volume === "150ml" &&
      product.officialUrl === "https://anua.kr/product/detail.html?cate_no=90&display_group=1&product_no=295" &&
      standardEvidence.declarationState === "absent" &&
      ![...standardFields.keys()].some(key => /^(제품명|상품명|(?:내용물의)?(?:용량|중량|용량또는중량|용량및중량))$/u.test(key))) {
    const extracted = extractOfficialFormula(html, { ...product, key: identity(product.name), amount: product.volume }, product.officialUrl);
    if (extracted) {
      const ingredients = extracted.ingredients.map(ingredient => ingredient
        .replace(/(?<=\p{Script=Hangul})\s+(?=\p{Script=Hangul})/gu, "")
        .replace(/^1,2-산다이올$/u, "1,2-헥산다이올"));
      fields = new Map(standardFields);
      fields.set("제품명", new Set([extracted.name]));
      fields.set("용량", new Set([extracted.volume]));
      fields.set("전성분", new Set([ingredients.join(", ")]));
    }
  }
  if (product.brand === "에이프릴스킨") fields = aprilskinPopupFields(html, product, identity, standardFields) ?? standardFields;
  if (product.brand === "더스킨하우스") fields = skinHouseProductFields(html, product, identity, standardFields);
  if (product.brand === "케어놀로지") fields = carenologyProductFields(html, product, identity, standardFields);
  if (product.brand === "리더스코스메틱") fields = leadersProductFields(html, product, identity, standardFields);
  if (product.brand === "아렌시아" && product.id.startsWith("listed:") && standardEvidence.declarationState === "absent") {
    fields = arenciaProductFields(html, product, identity, standardFields) ?? standardFields;
  }
  if (!fields) return { ...unresolvedFormula("brand_specific_identity_or_disclosure_unresolved", "inspect_brand_parser_and_exact_sku"), ...standardEvidence };
  const observed = declarationEvidence(fields);
  // An unreadable Aprilskin popup is not proof that no declaration exists.
  if (product.brand === "에이프릴스킨" && fields === standardFields) {
    const nodes = [...descendants(parse5.parse(html))];
    const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value;
    const popups = nodes.filter(node => attr(node, "id") === "cpopBody1");
    const bodies = popups.flatMap(node => [...descendants(node)].filter(child =>
      attr(child, "class")?.split(/\s+/u).includes("depContent")));
    const disclosures = bodies.map(node => [...descendants(node)].filter(child => child.nodeName === "#text")
      .map(child => child.value).join("").normalize("NFKC").replace(/\s+/gu, " ").trim()).filter(Boolean);
    const combined = new Map(standardFields);
    combined.set("전성분", new Set([...(standardFields.get("전성분") ?? []), ...disclosures]));
    const combinedEvidence = declarationEvidence(combined);
    if (combinedEvidence.declarationState === "conflicting")
      return { ...unresolvedFormula("ingredient_declarations_conflicting", "compare_official_declarations"), ...combinedEvidence };
    if (popups.length) return { ...unresolvedFormula("brand_specific_identity_or_disclosure_unresolved", "inspect_brand_parser_and_exact_sku"),
      declarationState: combinedEvidence.declarationState === "absent" ? "unparseable" : combinedEvidence.declarationState,
      observedIngredientHash: combinedEvidence.observedIngredientHash };
  }
  const formula = readOfficialFormula(html, product, identity, fields);
  if (!formula) return { ...diagnoseFormulaFields(fields, product, identity), ...observed,
    identityDiagnostic: identityFieldDiagnostics(fields, product, identity, normalizeOfficialOfferVolume) };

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
  return { status: "formula_analysis_ready_for_review", ...formula, ...observed, ingredientSignals, productFitReview };
}

function blancNature261Image(html, product, saved, result) {
  if (product.id !== "lookup:blancnature:261" || product.brand !== "블랑네이처" ||
      product.volume !== "30ml" || result.failureReason !== "identity_fields_mismatch" ||
      result.declarationState !== "absent" || !exactSaved(product, saved)) return null;
  const officialUrl = value => {
    if (!URL.canParse(value)) return null;
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && !url.hash && !url.search &&
      ["www.blancnature.co.kr", "blancnature.co.kr"].includes(url.hostname) ? url : null;
  };
  const page = officialUrl(product.officialUrl);
  const matchesSku = url => url && /^\/product\/[^/]+\/261\/$/u.test(url.pathname);
  if (!matchesSku(page)) return null;
  const rendered = officialUrl(saved.officialIngredientImage?.url);
  const original = officialUrl(saved.evidenceUrl);
  const artwork = url => url && /^\/web\/upload\/NNEditor\/\d{8}\/[a-f0-9]+\.(?:webp|jpe?g)$/iu.test(url.pathname);
  if (!artwork(rendered) || !artwork(original) || !/^[a-f0-9]{64}$/u.test(saved.officialIngredientImage?.sha256 ?? ""))
    return null;

  const nodes = [...descendants(parse5.parse(html))];
  const attr = (node, name) => node.attrs?.find(value => value.name === name)?.value;
  const meta = property => nodes.filter(node => node.nodeName === "meta" && attr(node, "property") === property)
    .map(node => attr(node, "content"));
  const [canonical, extraCanonical] = meta("og:url");
  const [title, extraTitle] = meta("og:title").filter(value => value !== "블랑네이처");
  const [detail, extraDetail] = nodes.filter(node => attr(node, "id") === "prdDetail");
  if (!matchesSku(officialUrl(canonical)) || extraCanonical !== undefined || extraTitle !== undefined ||
      title !== "[클렌징 집중케어][시너지템] 시카클리어 카밍 진정 장벽 세럼 30ml" ||
      !detail || extraDetail) return null;

  const fields = readOfficialProductFields(html);
  const displayedSizes = [...fields].filter(([label]) => /용량|중량|내용량/u.test(label));
  const goodSize = displayedSizes.every(([, values]) => [...values].every(value => normalize(value) === "30ml"));
  if (fields.get("상품명")?.size !== 1 || !fields.get("상품명").has(title) ||
      (fields.has("제품명") && (fields.get("제품명").size !== 1 || !fields.get("제품명").has(title))) ||
      !goodSize || [...fields.keys()].some(label => /전성분|모든성분/u.test(label))) return null;

  // The matched detail links the same reviewed JPEG as the original of its displayed WebP.
  const linked = [...descendants(detail)].some(node => node.nodeName === "img" &&
    officialUrl(attr(node, "data-origin-src"))?.pathname === original.pathname &&
    officialUrl(attr(node, "ec-data-src") ?? attr(node, "src"))?.pathname === rendered.pathname);
  return linked ? new URL(rendered.pathname, page).href : null;
}

export async function reviewOfficialFormulaPage(html, product, saved, robots, readImage) {
  const result = analyzeOfficialFormula(html, product);
  const image = saved?.officialIngredientImage;
  const renamedImage = blancNature261Image(html, product, saved, result);
  if (renamedImage && allowsPublicCatalogPath(robots, new URL(renamedImage).pathname)) {
    let bytes;
    try { bytes = await readImage(renamedImage); } catch { return result; }
    return createHash("sha256").update(bytes).digest("hex") === image.sha256 ?
      { status: "verified_official_ingredient_image_unchanged" } :
      unresolvedFormula("ingredient_image_hash_changed", "reverify_current_label");
  }
  if (result.status !== "full_formula_or_identity_unconfirmed" || safetyReason(result, saved) ||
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
    return { status: "official_source_unavailable", failureReason: "ingredient_image_request_failed", retryAction: "retry_official_source" };
  }
  return createHash("sha256").update(bytes).digest("hex") === image.sha256 ?
    { status: "verified_official_ingredient_image_unchanged" } : unresolvedFormula("ingredient_image_hash_changed", "reverify_current_label");
}

// Prefer fresh formula work over re-fetching unchanged evidence; reserve capacity for rechecks.
// This changes only ordering, never the official-source or recommendation evidence gates.
export function selectFormulaReviewBatch(eligible, { verified, reports, newlyDiscovered, unfinished, priorityRechecks = new Set(), allowed, batchLimit, hostLimit }) {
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
  // Recheck affected evidence using the existing crawler, without a parallel collection job.
  // Cap the priority lane and retain the normal per-host limits and fresh work allocation.
  const priorityLimit = batch.length + Math.ceil((batchLimit - batch.length) * 0.25);
  add(rows.filter(row => priorityRechecks.has(row.product.id) &&
    reports.get(row.product.id)?.formulaGuardVersion !== 1), priorityLimit);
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
  const archive = await read("src/data/formulaRecheckArchive.json").catch(error => {
    if (error.code === "ENOENT") return { products: {} };
    throw error;
  });
  const priorityRechecks = new Set([
    ...Object.keys(verified).filter(id => id.startsWith("lookup:aprilskin:")),
    ...Object.entries(archive.products ?? {}).filter(([id, row]) =>
      id.startsWith("lookup:aprilskin:") ||
      row.latestRecheck?.failureReason === "identity_fields_missing_or_unparseable").map(([id]) => id),
    ...Object.entries(previous.products ?? {}).filter(([id, row]) => Object.hasOwn(verified, id) &&
      row.status === "full_formula_or_identity_unconfirmed" &&
      row.failureReason === "identity_fields_missing_or_unparseable").map(([id]) => id),
  ]);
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
  const [base, retail, sources] = await Promise.all([
    read("src/data/routineLookupProducts.json"), read("src/data/retailRoutineLookup.json"),
    read("src/data/listedFormulaSources.json"),
  ]);
  const listed = bridge.buildListedBridge(retail, [...catalog.values(), ...base.products],
    [...(existing.discontinued ?? []), ...(discovery.discontinued ?? []), ...(base.discontinued ?? [])],
    sources, getAdultFacialScopeIssue);
  const evidenceDiscontinued = new Set([...discontinued, ...(base.discontinued ?? []).map(row => row.id)]);
  const listedReady = new Map(listed.ready.map(p => [p.id, p]));
  const listedStatus = new Map(listed.rows.map(p => [p.id, p]));
  for (const p of retail) catalog.set(p.id, listedReady.get(p.id) ?? p);
  const evidenceLookup = new Map([...base.products, ...catalog.values()].map(product => [product.id, product]));
  const priorEvidenceReports = new Map(reports);
  for (const id of reports.keys()) {
    if (!catalog.has(id)) reports.delete(id);
  }
  const eligible = [...catalog.values()].flatMap(product => {
    if (listedStatus.has(product.id) && !listedReady.has(product.id)) {
      const state = listedStatus.get(product.id);
      const sharedEvidence = state.status === "exact_volume_needs_review" && reviewedFormulaOptionEvidence(product, {
        source: sources[product.id], lookupById: evidenceLookup, verified,
        archive: archive.products, reports: priorEvidenceReports,
        discontinued: evidenceDiscontinued,
      });
      if (sharedEvidence) {
        reports.set(product.id, sharedEvidence);
        return [];
      }
      reports.set(product.id, { name: product.name, volume: product.volume,
        listingUrl: product.listingUrl, status: state.status, retryAction: state.status,
        ...(state.volumeHint ? { volumeHint: state.volumeHint, volumeHintStatus: state.volumeHintStatus } : {}) });
      return [];
    }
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
    const approvedListed = listedReady.get(product.id);
    const store = approvedListed ? { brand: approvedListed.brand, domain: new URL(approvedListed.officialUrl).hostname }
      : key && Object.hasOwn(catalogStores, key) && catalogStores[key];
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
    verified, reports, newlyDiscovered, unfinished, priorityRechecks, allowed: gate.allowed, batchLimit, hostLimit,
  });
  const checkedAt = new Date().toISOString();
  const readSource = async (url, encoding = "utf8") => (await gate.request(url, headers => exec("curl", [
    "-fsS", "--proto", "=https", "--max-time", "8", "--max-filesize", "3000000",
    "-A", "DearSinceCatalog/1.0", ...headers, "--", url,
  ], { encoding, maxBuffer: 3_000_000 }))).stdout;
  const pendingQuantities=[], quantityPath=process.env.QUANTITATIVE_REVIEW_OUTPUT;
  const collector=quantityPath?await import('./qualification/collectQuantitativeEvidence.mjs').catch(()=>null):null;
  let quantityErrors=quantityPath&&!collector?1:0;
  async function review({ product, url }) {
    let html;
    let result = { status: "official_source_unavailable", failureReason: "robots_unavailable_or_invalid", retryAction: "retry_official_source" };
    try {
      if (!allowed.has(url.origin)) allowed.set(url.origin, await readSource(new URL("/robots.txt", url).href).catch(() => ""));
      const robots = allowed.get(url.origin);
      if (/^\s*(?:user-agent|sitemap)\s*:/im.test(robots) && !allowsPublicCatalogPath(robots, url.pathname + url.search)) {
        result = { status: "official_source_unavailable", failureReason: "robots_path_disallowed", retryAction: "inspect_permitted_alternative_source" };
      }
      if (/^\s*(?:user-agent|sitemap)\s*:/im.test(robots) && allowsPublicCatalogPath(robots, url.pathname + url.search)) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        html = await readSource(url.href);
        result = await reviewOfficialFormulaPage(html, product, verified[product.id],
          robots, imageUrl => readSource(imageUrl, "buffer"));
      }
    } catch { result = { status: "official_source_unavailable", failureReason: "official_page_request_or_processing_failed", retryAction: "retry_official_source" }; }
    const prior = reports.get(product.id);
    const identity = { name: product.name, volume: product.volume, officialUrl: url.href };
    const saved = exactSaved(product, verified[product.id]) ? verified[product.id] : null;
    const baseline = saved ?? archivedBaseline(product, archive.products?.[product.id]);
    const oldHash = formulaHash(baseline?.ingredients) ?? prior?.lastFormulaHash;
    const sourceObserved = result.status !== "official_source_unavailable";
    const observedHash = result.observedIngredientHash ?? result.hash;
    const changed = Boolean(oldHash && observedHash && oldHash !== observedHash);
    if (changed) result = { ...result, formulaChanged: true };
    const reason = safetyReason(result, baseline);
    if (reason) result = { ...result, status: "full_formula_or_identity_unconfirmed", failureReason: reason,
      retryAction: "reverify_current_label", ingredients: undefined, hash: undefined, unresolvedSince: checkedAt };
    result = retainHardHold(prior, result, identity, checkedAt, saved);
    if (!(Date.parse(saved?.checkedAt) > Date.parse(prior?.unresolvedSince ?? prior?.attemptedAt)))
      result = retainUnresolvedHold(prior, result, identity, checkedAt);
    if(collector&&html) {
      try {
        const pending=collector.collectQuantitativeEvidence({html,product,formula:saved,result,checkedAt});
        if(pending)pendingQuantities.push(pending);
      } catch {quantityErrors++;}
    }
    reports.set(product.id, { ...result, ...identity, attemptedAt: checkedAt,
      formulaGuardVersion: sourceObserved ? 1 : prior?.formulaGuardVersion,
      lastFormulaHash: result.hash ?? oldHash,
      formulaChanged: result.formulaChanged === true || result.failureReason === "formula_hash_changed",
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
  if(quantityPath) {
    const report={schema:1,checkedAt,quantityErrors,rows:pendingQuantities.sort((a,b)=>a.lookupId.localeCompare(b.lookupId))};
    await writeFile(quantityPath,JSON.stringify(report,null,2)).catch(()=>console.warn('::warning::Quantity handoff unavailable'));
    if(quantityErrors)console.warn('::warning::Optional quantity extraction errors '+quantityErrors);
  }
  console.log(JSON.stringify({ formulaGuardVersion: 1, priorityRechecks: priorityRechecks.size,
    attempted: [...priorityRechecks].filter(id => reports.get(id)?.formulaGuardVersion === 1).length,
    pendingIds: [...priorityRechecks].filter(id => reports.get(id)?.formulaGuardVersion !== 1),
    attemptedStatuses: Object.fromEntries([...priorityRechecks].filter(id => reports.get(id)?.formulaGuardVersion === 1)
      .map(id => [id, { status: reports.get(id).status, failureReason: reports.get(id).failureReason ?? null,
        attemptedAt: reports.get(id).attemptedAt }])) }));
  console.log(`${catalog.size - [...discontinued].filter(id => catalog.has(id)).length} active listings in review scope.`);
  console.log(`${batch.filter(row => freshIds.has(row.product.id) && !remaining.has(row.product.id)).length} fresh or unresolved formula candidates checked.`);
  console.log(`${batch.length - remaining.size} official product pages checked; ${batch.filter(({ product }) => !remaining.has(product.id) &&
    reports.get(product.id).status === "formula_analysis_ready_for_review").length} analyses ready for review.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(...process.argv.slice(2));

