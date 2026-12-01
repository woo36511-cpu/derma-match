import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { analyzeOfficialFormula } from "./review-official-catalog-formulas.mjs";

test("Carenology reads a single complete disclosure for the exact product and size", () => {
  const product = { id: "lookup:carenology:365", brand: "케어놀로지", name: "케어놀로지 베타시토스테롤 카밍 크림", volume: "50ml" };
  const details = '<div class="ingred-wrap"><div class="title">판테놀</div><div class="desc"><strong>전성분</strong> 정제수,다이메티콘,2,3-부탄다이올,1,2-헥산다이올,판테놀</div></div>';
  const html = `<meta property="og:url" content="https://carenology95.com/product/카밍-크림/365/">
    <meta property="og:title" content="베타시토스테롤 카밍 크림 50ml - 케어놀로지">${details}`;
  assert.deepEqual(analyzeOfficialFormula(html, product).ingredients,
    ["정제수", "다이메티콘", "2,3-부탄다이올", "1,2-헥산다이올", "판테놀"]);
  for (const page of [html.replace("/365/", "/366/"), html.replace("50ml", "55ml"),
    html.replace("전성분", "주요성분"), html + details]) {
    assert.equal(analyzeOfficialFormula(page, product).status, "full_formula_or_identity_unconfirmed");
  }
});

test("The Skin House detail declarations require one full formula and the exact SKU, title, and volume", () => {
  const product = { id: "lookup:theskinhouse:628", brand: "더스킨하우스", name: "더스킨하우스 플럼&판테놀 카밍 앰플", volume: "50ml" };
  const paragraph = "<p><strong>[전성분]</strong> 정제수, 1,2-헥산다이올, 글리세린, 매실수(내용물100g중'930mg'함유), 판테놀</p>";
  const html = `<meta property="og:url" content="https://theskinhouse.co.kr/product/앰플/628/">
    <meta property="og:title" content="[진정&amp;수분 앰플]플럼&amp;판테놀 카밍 앰플 50ml - 더스킨하우스">
    <div id="prdDetail">${paragraph}
      <table><tr><td>내용물의 용량 또는 중량</td><td>50ml</td></tr></table>
    </div>`;
  assert.deepEqual(analyzeOfficialFormula(html, product).ingredients, ["정제수", "1,2-헥산다이올", "글리세린", "매실수", "판테놀"]);
  for (const page of [html.replace("/628/", "/629/"), html.replace("카밍", "모이스처"),
    html.replace("<td>50ml", "<td>70ml"), html.replace("앰플 50ml", "앰플 70ml"),
    html.replace(paragraph, paragraph + paragraph)]) {
    assert.equal(analyzeOfficialFormula(page, product).status, "full_formula_or_identity_unconfirmed");
  }
  assert.equal(analyzeOfficialFormula(html.replace("/628/", "/622/"), { ...product, id: "lookup:theskinhouse:622" }).status,
    "full_formula_or_identity_unconfirmed");
});

test("ingredient signals require matching official product, size, and full ingredient text", () => {
  const product = { brand: "테스트", brandAlias: "TEST", name: "테스트 보습 세럼", volume: "30ml" };
  const html = `<table>
    <tr><th>제품명</th><td>TEST 보습 세럼</td></tr>
    <tr><th>내용물의 용량</th><td>30 ml</td></tr>
    <tr><th>제형</th><td>젤</td></tr>
    <tr><th>유효성분 함량</th><td>나이아신아마이드 5%, 광고 문구 10%</td></tr>
    <tr><th>전성분</th><td>정제수, 글리세린, 판테놀, 소듐하이알루로네이트, 나이아신아마이드, 1,2-헥산다이올, 향료</td></tr>
    </table>`;
  const result = analyzeOfficialFormula(html, product);
  assert.equal(result.status, "formula_analysis_ready_for_review");
  assert.equal(result.ingredients.length, 7);
  assert.equal(result.ingredients.at(-2), "1,2-헥산다이올");
  assert.deepEqual(result.ingredientSignals.map(item => item.ingredient), ["판테놀", "소듐하이알루로네이트", "나이아신아마이드"]);
  assert.deepEqual(result.productFitReview, {
    texture: { status: "official_description", description: "젤" },
    hydration: { humectants: ["글리세린", "판테놀", "소듐하이알루로네이트"], emollients: [], perceivedLevel: "unconfirmed" },
    irritation: { markers: [{ group: "fragrance", ingredients: ["향료"] }], sensitiveSkinFit: "unconfirmed" },
    activeIngredients: { concentrations: [{ ingredient: "나이아신아마이드", value: 5, unit: "%" }], concentrationStatus: "official_amounts_found" },
  });
  for (const page of [html.replace("30 ml", "50 ml"), html.replace("TEST 보습 세럼", "TEST 수분 세럼")]) {
    assert.deepEqual(analyzeOfficialFormula(page, product), { status: "full_formula_or_identity_unconfirmed" });
  }
  for (const page of [html.replace("전성분", "주요성분"), html.replace(/정제수[^<]+/u, "상품 상세페이지 참조")]) {
    assert.deepEqual(analyzeOfficialFormula(page, product), { status: "official_full_ingredients_unavailable" });
  }
  assert.equal(analyzeOfficialFormula(html.replace(/정제수[^<]+/u, "정제수, 향료"), product).status,
    "full_formula_or_identity_unconfirmed");
});

test("alternate domestic evidence survives missing text but a conflicting official result can invalidate it", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dearsince-formula-disclosure-"));
  const catalog = join(dir, "catalog.json");
  const report = join(dir, "report.json");
  const saved = join(dir, "formulas.json");
  const id = "lookup:sample:7";
  const listing = { id, name: "테스트 보습 세럼", category: "serum", volume: "30ml",
    officialUrl: "https://example.com/official" };
  const formula = { name: listing.name, category: listing.category, volume: listing.volume, sourceUrl: listing.officialUrl,
    checkedAt: "2026-11-30", hydrationSignal: true, ingredients: ["정제수", "글리세린", "판테놀", "나이아신아마이드", "알란토인"] };
  const disclosure = { sourceType: "official_domestic_retailer_disclosure", url: "https://example.com/retailer",
    market: "KR", lookupId: id, issuer: "책임판매업자", versionMatch: "국내 SKU 및 용량이 일치하는 전성분 고시" };
  async function publish(status, alternate, extra = {}) {
    await writeFile(saved, JSON.stringify({ [id]: { ...formula, ...alternate } }));
    await writeFile(report, JSON.stringify({ scope: "ingredient_signals_pending_product_fit_review", products: {
      [id]: { name: listing.name, volume: listing.volume, officialUrl: listing.officialUrl, attemptedAt: "2026-12-01", status, ...extra },
    } }));
    execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, catalog, saved]);
    return JSON.parse(await readFile(saved, "utf8"))[id];
  }
  try {
    await writeFile(catalog, JSON.stringify({ products: [listing] }));
    assert.deepEqual(await publish("official_full_ingredients_unavailable", { disclosure }), { ...formula, disclosure });
    assert.equal(await publish("official_full_ingredients_unavailable", {}), undefined);
    assert.equal(await publish("full_formula_or_identity_unconfirmed", { disclosure }), undefined);
    assert.equal(await publish("official_source_unavailable", { disclosure: { ...disclosure, market: "US" } }), undefined);
    const ingredients = [...formula.ingredients, "향료"];
    const newer = await publish("formula_analysis_ready_for_review", { disclosure }, { ingredients });
    assert.deepEqual(newer.ingredients, ingredients);
    assert.equal(newer.disclosure, undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("Leaders matches the single product title, SKU, disclosure size, and full formula", () => {
  const product = {
    id: "lookup:leaders:1516", brand: "리더스코스메틱",
    name: "리더스코스메틱 그린 콜라겐 하이드레이트 부스팅 크림", volume: "50ml",
  };
  const html = `<meta property="og:url" content="https://leaderscosmetics.com/product/부스팅-크림/1516/">
    <meta property="og:title" content="[NEW] 리더스 그린 콜라겐 하이드레이트 부스팅 크림 50ml">
    <table>
      <tr><th>상품명</th><td>추천 상품</td></tr>
      <tr><td>제품</td><td colspan="3">리더스 그린 콜라겐 하이드레이트 부스팅 크림</td></tr>
      <tr><td>용량</td><td>50 ml</td><td>유통기한</td><td>2029.08</td></tr>
      <tr><td>전성분</td><td colspan="3">정제수, 글리세린, 베타인, 판테놀, 베르가모트오일</td></tr>
    </table>`;
  assert.deepEqual(analyzeOfficialFormula(html, product).ingredients,
    ["정제수", "글리세린", "베타인", "판테놀", "베르가모트오일"]);
  for (const source of [
    html.replace("/1516/", "/1515/"), html.replace("50 ml", "30 ml"), html.replace("50ml", "30ml"),
    html.replace("부스팅 크림</td>", "부스팅 세럼</td>"),
    html.replace("</table>", "<tr><td>전성분</td><td>정제수, 베타인</td></tr></table>"),
  ]) {
    assert.equal(analyzeOfficialFormula(source, product).status, "full_formula_or_identity_unconfirmed");
  }
  assert.equal(analyzeOfficialFormula(html.replace("전성분", "주요성분"), product).status,
    "official_full_ingredients_unavailable");
});
