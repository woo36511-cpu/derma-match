import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import parse5 from "parse5";
import { analyzeOfficialFormula } from "../review-official-catalog-formulas.mjs";
import { formulaHash, safetyReason, archivedBaseline, retainHardHold } from "../formula-review-safety.mjs";
import { readOfficialProductFieldsFromDocument, readOfficialFormula } from "../watch-roundlab-catalog.mjs";
import { indexReviewedProducts, reviewedProduct } from "./registry.mjs";
import { resolveFields } from "./resolve.mjs";

const json = name => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const rows = json("./reviewed-products.json");
const sources = json("../../src/data/listedFormulaSources.json");
const fixture = json("../fixtures/exact-reviewed-formula-declarations.json").products;
const kp = rows.find(r => r.adapter === "kopher" && r.sku === "203");
const nr = rows.find(r => r.adapter === "natureRepublic" && r.sku === "15065");
const tr = (k, v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
const basic = ["정제수", "글리세린", "1,2-헥산다이올", "판테놀", "알란토인"];
const url = r => r.url ?? `https://www.naturerepublic.com/goods/goods/view?no=${r.sku}`;

function page(r, ingredients = basic) {
  const full = ingredients.join(", ");
  if (r.adapter === "kopher") {
    const canonical = r.url.replace(/category\/\d+\/display\/1\/$/u, "");
    return `<meta property="og:url" content="${canonical}"><table>${tr("용량", r.sizes[0])}</table>
      <table>${tr("제품명", r.legal)}${tr("용량 및 중량", r.sizes[1])}${tr("화장품책임판매업자", "(주)베스트이노베이션")}
      <tr><td class="kp-ing" colspan="2"><h3>전성분</h3><p>${full}</p></td></tr></table>`;
  }
  const link = `<a onclick="NR.openPop('.popup-product-compose')">전성분 상세보기</a>`;
  return `<meta property="og:url" content="${url(r)}"><meta property="og:title" content="${r.legal}">
    <table>${tr("용량/사이즈", r.volume)}</table><table class="deliverinfo-table">
    ${tr("상품명", r.legal)}${tr("용량 또는 중량", r.volume)}${tr("제조국", "한국")}
    ${tr("화장품책임판매업자", "네이처리퍼블릭")}${tr("화장품제조업자", "코스맥스")}${tr("전성분", link)}</table>
    <div class="popup-product-compose"><div class="popup-content"><p class="title">${r.legal}</p>
    <div class="product-compose"><p>${full}</p></div></div></div>`;
}

test("registry rejects ambiguous IDs, missing evidence, invalid URLs and policy overrides", () => {
  assert.throws(() => indexReviewedProducts([kp, { ...nr, id: kp.id }]), /Duplicate/);
  for (const change of [{ sku: "998" }, { adapter: "__proto__" }, { approved: true }, { sizes: ["200mL"] },
    { url: kp.url.replace("kopher.co.kr", "kopher.co.kr.invalid") }, { legal: " " }, { sizes: ["200mL", "100mL / 3.38 oz."] }])
    assert.throws(() => indexReviewedProducts([{ ...kp, ...change }]), /Invalid/);
  assert.throws(() => indexReviewedProducts([{ ...nr, allowNew: "false" }]), /Invalid/);
  assert.throws(() => { reviewedProduct(kp.id).sizes.push("500mL"); }, TypeError);
});

test("listed evidence agrees with the independent KR identity registry, without depending on active approvals", () => {
  for (const r of rows.filter(r => r.id.startsWith("listed:"))) {
    const s = sources[r.id];
    assert.ok(s, r.id);
    assert.equal(s.sourceMarket, "KR");
    assert.equal(s.category, r.category);
    assert.equal(s.volume, r.volume);
    if (r.sku) assert.equal(s.sourceProductId, r.sku);
    if (r.url || r.adapter === "natureRepublic") assert.equal(s.officialUrl, url(r));
    if (r.name) assert.equal(s.name, r.adapter === "purito" ? "퓨리토 서울 " + r.name : r.name);
  }
  for (const sku of ["622", "623", "625"]) assert.equal(reviewedProduct("lookup:theskinhouse:" + sku)?.adapter, "skinHouseHold");
});

// Isolated fixtures only. They never enter the real index or any public record.
for (const template of [kp, nr]) {
  test(`${template.adapter}: adding a new ID requires only data and never borrows another listing`, () => {
    const isKp = template === kp;
    const sku = isKp ? "987601" : "987602";
    const brand = isKp ? "코페르" : "네이처리퍼블릭";
    const r = { ...template, sku, id: "listed:" + (isKp ? "a" : "b").repeat(24),
      name: brand + " 테스트 토너", legal: "테스트 토너",
      ...(isKp ? { url: `https://kopher.co.kr/product/test/${sku}/category/152/display/1/` } : {}) };
    const product = { id: r.id, name: r.name, category: r.category, volume: r.volume, brand,
      officialUrl: url(r), sourceProductId: sku };
    const html = page(r);
    const lookup = indexReviewedProducts([...rows, r]);
    assert.equal(reviewedProduct(r.id), undefined);
    assert.equal(analyzeOfficialFormula(html, product).ingredients, undefined);
    const document = parse5.parse(html);
    const context = { html, document, standardFields: readOfficialProductFieldsFromDocument(document), rule: lookup(r.id) };
    const identity = name => name;
    const result = resolveFields(context, product, identity);
    assert.deepEqual(readOfficialFormula(html, product, identity, result.fields).ingredients, basic);
    assert.equal(result.observed.observedIngredientHash, formulaHash(basic));
    assert.ok(resolveFields(context, { ...product, sourceProductId: template.sku }, identity).failure);
    assert.ok(resolveFields({ ...context, rule: lookup(template.id) }, product, identity).failure);
  });
}

test("known strict IDs cannot be rescued by a valid-looking generic table", () => {
  for (const r of [kp, nr]) {
    const product = { id: r.id, ...sources[r.id] };
    const html = `<table>${tr("제품명", product.name)}${tr("용량", product.volume)}${tr("전성분", basic.join(", "))}</table>`;
    const output = analyzeOfficialFormula(html, product);
    assert.equal(output.ingredients, undefined);
    assert.equal(output.declarationState, "single");
    assert.equal(output.failureReason, r === kp ? "identity_fields_mismatch" : "brand_specific_identity_or_disclosure_unresolved");
    assert.equal(output.retryAction, r === kp ? "reverify_current_label" : "inspect_brand_parser_and_exact_sku");
    const conflicting = analyzeOfficialFormula(html + `<table>${tr("전성분", basic.toReversed().join(", "))}</table>`, product);
    assert.equal(safetyReason(conflicting), "ingredient_declarations_conflicting");
  }
});

test("the NEW title is an observed exception, never a brand-wide prefix", () => {
  const html = page(nr).replace('property="og:title" content="', 'property="og:title" content="[NEW] ');
  assert.equal(analyzeOfficialFormula(html, { id: nr.id, ...sources[nr.id] }).ingredients, undefined);
});

test("each target layout parses the document once", t => {
  const spy = t.mock.method(parse5, "parse");
  for (const r of [kp, nr]) {
    const product = { id: r.id, ...sources[r.id] };
    assert.deepEqual(analyzeOfficialFormula(page(r), product).ingredients, basic);
  }
  assert.equal(spy.mock.callCount(), 2);
});

for (const r of rows.filter(r => ["natureRepublic", "kopher"].includes(r.adapter) && fixture[r.id])) {
  test(`${r.adapter} ${r.sku}: exact hash, independent identity, archive and hard hold`, () => {
    const p = { id: r.id, ...sources[r.id] };
    const saved = { ...fixture[r.id], name: p.name, category: p.category, checkedAt: "2026-12-01T00:00:00Z" };
    const html = page(r, saved.ingredients);
    const parsed = analyzeOfficialFormula(html, p);
    assert.equal(parsed.hash, saved.ingredientHash);
    assert.equal(parsed.observedIngredientHash, saved.ingredientHash);
    for (const change of [{ name: "다른 제품" }, { category: "other" }, { volume: "1ml" }, { brand: "다른 브랜드" },
      { officialUrl: p.officialUrl + "#other" }, { sourceProductId: "0" }, { id: "listed:" + "f".repeat(24) }])
      assert.equal(analyzeOfficialFormula(html, { ...p, ...change }).ingredients, undefined);
    const fragment = r.adapter === "kopher" ? tr("용량", r.sizes[0]) : tr("용량/사이즈", r.volume);
    assert.equal(analyzeOfficialFormula(html.replace(fragment, ""), p).ingredients, undefined);
    const archived = archivedBaseline(p, { versions: { old: { previousVerified: saved } }, latestRecheck: { previousEvidenceHash: "old" } });
    const changed = analyzeOfficialFormula(page(r, saved.ingredients.toReversed()), p);
    assert.equal(safetyReason(changed, archived), "formula_hash_changed");
    const previous = { ...p, failureReason: "formula_hash_changed", unresolvedSince: "2026-12-02T00:00:00Z" };
    const held = retainHardHold(previous, parsed, p, "2026-12-03T00:00:00Z", saved);
    assert.equal(held.failureReason, "formula_hash_changed");
    assert.equal(held.ingredients, undefined);
    assert.equal(held.lastAttemptEvidence.verifiedCandidateHash, saved.ingredientHash);
  });
}

for (const rule of rows.filter(r => ["phymongsheOffer","wellageOffer"].includes(r.adapter))) {
  test(`reviewed Korean sale labels: ${rule.sku} keeps exact identity and live ordered declaration`, () => {
    const product = { id:rule.id, ...sources[rule.id] };
    const canonical = rule.url.replace(/category\/\d+\/display\/1\/$/u,"").replace("https://m.","https://").replace("https://www.","https://");
    const full = basic.join(", ");
    const phy = rule.adapter === "phymongsheOffer";
    const panel = (v,tag="p") => `<div class="prod_info_wrap"><h1>전성분</h1><${tag} class="prod_ingredient">${v}</${tag}></div>`;
    const html = `<meta property="og:url" content="${canonical}">` + (phy ? "" : '<meta property="og:url" content="http://www.wellage.co.kr">') +
      `<table>${tr("상품명",rule.offer)}${tr("제품명",rule.legal)}${tr("용량",rule.volume)}${tr("제조국","한국")}${tr(phy?"화장품책임판매업자":"책임판매업자",rule.seller)}${phy ? tr("전성분",full) : tr("상품간략설명",full)}</table>` +
      (phy ? "" : panel(full,"div")+panel(full));
    const found = analyzeOfficialFormula(html,product);
    assert.deepEqual(found.ingredients,basic);
    assert.equal(found.hash,formulaHash(basic));
    assert.equal(safetyReason(found,{ingredients:basic}),null);
    const changed = basic.map(x=>x==="알란토인"?"스쿠알란":x);
    const changedPage=html.replaceAll(full,changed.join(", "));
    const current = analyzeOfficialFormula(changedPage,product);
    assert.deepEqual(current.ingredients,changed);
    assert.equal(safetyReason(current,{ingredients:basic}),"formula_hash_changed");
    for (const altered of [html.replace(canonical,canonical.replace(`/${rule.sku}/`,"/999999/")),
      html.replace(rule.legal,"다른 제품"),html.replace(`>${rule.volume}</td>`,">999ml</td>"),
      html.replace(rule.seller,"다른 판매업자"),html.replace("한국","미국"),
      html.replace(rule.offer,"다른 판매 상품")]) assert.equal(analyzeOfficialFormula(altered,product).ingredients,undefined);
    for(const bad of [{sourceProductId:"999999"},{officialUrl:rule.url+"?other=1"},{volume:"999ml"},{brand:"다른 브랜드"},{category:rule.category==="toner"?"serum":"toner"}])
      assert.equal(analyzeOfficialFormula(html,{...product,...bad}).ingredients,undefined);
    const conflict = phy ? html+`<table>${tr("전성분",changed.join(", "))}</table>` : html.replace(panel(full),panel(changed.join(", ")));
    assert.equal(analyzeOfficialFormula(conflict,product).failureReason,"ingredient_declarations_conflicting");
    if (!phy) {
      const inconsistent=html.replace(panel(full),panel(changed.join(", ")));
      assert.equal(analyzeOfficialFormula(inconsistent,product).failureReason,"ingredient_declarations_conflicting");
      const noPanel=html.replace(panel(full,"div"),"").replace(panel(full),"");
      assert.equal(analyzeOfficialFormula(noPanel,product).ingredients,undefined);
    }
    assert.throws(()=>indexReviewedProducts([{...rule,url:rule.url.replace(/\/(\d+)\//u,"/999999/")}]),/Invalid/);
  });
}
