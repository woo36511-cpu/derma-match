import assert from "node:assert/strict";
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
  for (const page of [html.replace("30 ml", "50 ml"), html.replace("TEST 보습 세럼", "TEST 수분 세럼"), html.replace("전성분", "주요성분")]) {
    assert.deepEqual(analyzeOfficialFormula(page, product), { status: "full_formula_or_identity_unconfirmed" });
  }
});
