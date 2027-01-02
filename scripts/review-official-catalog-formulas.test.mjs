import "./formula-extraction/regression.cases.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { analyzeOfficialFormula, reviewOfficialFormulaPage, selectFormulaReviewBatch, retainUnresolvedHold } from "./review-official-catalog-formulas.mjs";
import { safetyReason, formulaHash, retainHardHold, identityFieldDiagnostics, latestAttemptEvidence } from "./formula-review-safety.mjs";

test("reads IOPE SKU 52 only for the matching official 150ml product and single declaration", () => {
  const product = {
    id: "listed:9cb2446bfe2bd8c746918b6e", brand: "아이오페", name: "아이오페 바이오컨디셔닝 오일인젤",
    category: "cleanser", sourceProductId: "52", volume: "150ml",
    officialUrl: "https://www.iope.com/product/oil-in-gel/52/category/25/display/1/",
  };
  const ingredients = ["정제수", "글리세린", "판테놀", "알란토인", "1,2-헥산다이올"];
  const panel = value => `<div class="ec-base-fold ingredient"><div class="info"><p>${value}</p></div></div>`;
  const html = `<meta property="og:url" content="https://iope.com/product/oil-in-gel/52/">
    <table><tr><th>상품명</th><td>바이오컨디셔닝 오일인젤</td></tr><tr><th>용량</th><td>150mL</td></tr>
    <tr rel="자체상품코드"><th>자체상품코드</th><td>111132298</td></tr></table>${panel(ingredients.join(", "))}`;
  assert.deepEqual(analyzeOfficialFormula(html, product).ingredients, ingredients);
  for (const altered of [html.replace("/52/", "/53/"), html.replace("150mL", "100mL"), html.replace("111132298", "111132299")]) {
    assert.equal(analyzeOfficialFormula(altered, product).ingredients, undefined);
  }
  const conflicting = analyzeOfficialFormula(html + panel(ingredients.join(", ").replace("알란토인", "스쿠알란")), product);
  assert.equal(conflicting.failureReason, "ingredient_declarations_conflicting");
});

test("reads the next reviewed IOPE 150ml listings only for their exact SKU, type and catalog code", () => {
  const products = [
    { id: "listed:c69f8d66a14df62e62b2188f", name: "아이오페 하이드로 리프트 소프너", category: "toner",
      sourceProductId: "46", code: "111132181" },
    { id: "listed:ffff767d128ba05b9b8c45c3", name: "아이오페 슈퍼바이탈 소프너", category: "toner",
      sourceProductId: "20", code: "111132245" },
    { id: "listed:c0a87efbace0831b3efe5b35", name: "아이오페 슈퍼바이탈 에멀젼", category: "moisturizer",
      sourceProductId: "19", code: "111132248" },
  ];
  const ingredients = ["정제수", "글리세린", "나이아신아마이드", "1,2-헥산다이올", "아데노신"];
  for (const row of products) {
    const product = { ...row, brand: "아이오페", volume: "150ml",
      officialUrl: `https://www.iope.com/product/reviewed/${row.sourceProductId}/category/25/display/1/` };
    const html = `<meta property="og:url" content="https://iope.com/product/reviewed/${row.sourceProductId}/">
      <table><tr><th>상품명</th><td>${row.name.replace("아이오페 ", "")}</td></tr>
      <tr><th>용량</th><td>150ml</td></tr><tr rel="자체상품코드"><th>자체상품코드</th><td>${row.code}</td></tr></table>
      <div class="ec-base-fold ingredient"><div class="info"><p>${ingredients.join(", ")}</p></div></div>`;
    assert.deepEqual(analyzeOfficialFormula(html, product).ingredients, ingredients);
    assert.equal(analyzeOfficialFormula(html.replace(`/${row.sourceProductId}/`, "/999/"), product).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html.replace(row.code, `${row.code}9`), product).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html, { ...product, category: "serum" }).ingredients, undefined);
  }
});

test("reads iRecipe SKU 160 statutory 50g component and rejects conflicting or mismatched disclosures", () => {
  const product = { id: "listed:05b42660e50eea108a2b61c7", brand: "아이레시피", category: "moisturizer",
    name: "아이레시피 아쿠아 피토플렉스 세라 크림", volume: "50g", sourceProductId: "160",
    officialUrl: "https://irecipe.com/product/detail.html?cate_no=150&display_group=1&product_no=160" };
  const row = (label, value) => `<ul><li class="prd_dt_info_title">${label}</li><li>${value}</li></ul>`;
  const ingredients = ["정제수", "글리세린", "1,2-헥산다이올", "판테놀", "알란토인"];
  const formula = ingredients.join(", ");
  const html = `<meta property="og:url" content="https://irecipe.com/product/cream/160/">
    <table><tr><th>상품명</th><td>아쿠아 피토플렉스 세라 크림 50g+10g</td></tr></table>
    <div class="prd_dt_info"><details><summary>전성분+</summary><ul><li>${formula}</li></ul></details>
    <details><summary>상품 정보 고시+</summary>${row("제품명", "아쿠아 피토플렉스 세라 크림")}
    ${row("제조국", "대한민국")}${row("용량 또는 중량", "50g")}${row("전성분", formula)}</details></div>`;
  assert.deepEqual(analyzeOfficialFormula(html, product).ingredients, ingredients);
  assert.equal(analyzeOfficialFormula(html.replace("/160/", "/161/"), product).ingredients, undefined);
  assert.equal(analyzeOfficialFormula(html.replace(">50g</li>", ">10g</li>"), product).ingredients, undefined);
  assert.equal(analyzeOfficialFormula(html.replace("판테놀", "스쿠알란"), product).failureReason, "ingredient_declarations_conflicting");
});

test("reads Arencia's Korean div disclosure only for the exact product and offer size", () => {
  const product = {
    id: "listed:879293810ccbb3dae7089bd4", brand: "아렌시아",
    name: "아렌시아 비타민 C 글루타치온 스킨 부스터 미스트", sourceProductId: "201",
    volume: "100ml", category: "toner", officialUrl: "https://arencia.co.kr/product/detail.html?product_no=201",
  };
  const row = (label, value) => `<div class="product-notify-group"><div class="product-notify-label">${label}</div>${value}</div>`;
  const value = content => `<div class="product-notify-value">${content}</div>`;
  const label = "화장품법에 따라 기재,표시하여야 하는 모든 성분";
  const ingredients = ["정제수", "글리세린", "1,2-헥산다이올", "판테놀", "알란토인"];
  const html = `<meta property="og:url" content="https://arencia.co.kr/product/mist/201/">
    <meta property="og:title" content="비타민 C 글루타치온 스킨 부스터 미스트 100mL - 아렌시아">` +
    row("제조국", value("한국")) + row("내용물의 용량 또는 중량", value("100mL / 3.38 fl. oz.")) +
    row(label, `<style>p { margin: 0 }</style><p>${ingredients.join(", ").replace("1,2-", "<span>1,2-</span>")}</p>` + value("<br>"));
  const reviewed = analyzeOfficialFormula(html, product);
  assert.deepEqual(reviewed.ingredients, ingredients);
  assert.equal(reviewed.hash, reviewed.observedIngredientHash);
  assert.equal(analyzeOfficialFormula(html.replace("/201/", "/202/"), product).ingredients, undefined);
  assert.equal(analyzeOfficialFormula(html.replace("한국", "일본"), product).ingredients, undefined);
  assert.equal(analyzeOfficialFormula(html.replace("100mL / 3.38", "150mL / 5.07"), product).ingredients, undefined);
  const conflicting = analyzeOfficialFormula(html + row(label, value(ingredients.join(", ").replace("판테놀", "베타인"))), product);
  assert.equal(safetyReason(conflicting, reviewed), "ingredient_declarations_conflicting");
});

test("Anua 295 uses the domestic disclosure's ingredient order and the reviewed spelling", () => {
  const product = {
    id: "listed:6360979ff31a485a3140337c", brand: "아누아", name: "아누아 복숭아 77 나이아신 컨디셔닝 밀크",
    category: "moisturizer", volume: "150ml", officialUrl: "https://anua.kr/product/detail.html?cate_no=90&display_group=1&product_no=295",
  };
  const row = (label, value, className = "") => `<div class="info-row"><div class="info-label">${label}</div><div class="info-content ${className}">${value}</div></div>`;
  const formulaLabel = "화장품법에 따라 기재해야 하는 모든 성분";
  const raw = "복숭아수(77%), 글리세린, 나이아신아마 이드(2%), 1,2-산다이올, 복숭아추출물, 향료";
  const html = row("제품명", product.name) + row("내용물의 용량 또는 중량", "150ml/ 5.07 fl.OZ.") + row(formulaLabel, raw, "ingredients");
  const confirmed = analyzeOfficialFormula(html, product);
  assert.deepEqual(confirmed.ingredients, ["복숭아수(77%)", "글리세린", "나이아신아마이드(2%)", "1,2-헥산다이올", "복숭아추출물", "향료"]);
  assert.equal(confirmed.hash, confirmed.observedIngredientHash);
  assert.equal(safetyReason(confirmed, confirmed), null);
  const changed = analyzeOfficialFormula(html.replace("복숭아추출물, 향료", "향료, 복숭아추출물"), product);
  assert.equal(safetyReason(changed, confirmed), "formula_hash_changed");
  const conflicting = html + row(formulaLabel, raw.replace("복숭아추출물", "복사나무꽃추출물"), "ingredients");
  assert.equal(analyzeOfficialFormula(conflicting, product).status, "full_formula_or_identity_unconfirmed");
  assert.equal(analyzeOfficialFormula(html.replace("150ml/ 5.07", "100ml/ 3.38"), product).status, "full_formula_or_identity_unconfirmed");
  assert.equal(analyzeOfficialFormula(html, { ...product, officialUrl: product.officialUrl.replace("295", "296") }).status,
    "full_formula_or_identity_unconfirmed");
});

test("Aprilskin binds the Korean formula popup to the legal name, size and official SKU", () => {
  const product = {
    id: "lookup:aprilskin:1531", brand: "에이프릴스킨", name: "에이프릴스킨 레티날 볼륨 세럼",
    category: "serum", volume: "30ml", officialUrl: "https://www.aprilskin.com/product/detail.html?product_no=1531",
  };
  const ingredients = ["정제수", "글리세린", "부틸렌글라이콜", "1,2-헥산다이올", "판테놀"];
  const html = `<meta property="og:url" content="https://aprilskin.com/product/레티날-볼륨-세럼/1531/">
    <table><tr><th>상품명</th><td>[NEW] 레티날 볼륨 세럼</td></tr></table>
    <ul class="dePrdInfo"><li><span>제품명</span>에이프릴스킨 레티날 볼륨 세럼</li>
      <li><span>내용물 용량 또는 중량</span>30 ml | 1.01 fl. oz.</li></ul>
    <div id="cpopBody1"><div class="pp_header">전성분 보기</div>
      <div class="depContent">${ingredients.join(", ")}</div></div>`;
  assert.deepEqual(analyzeOfficialFormula(html, product).ingredients, ingredients);
  for (const stale of [
    html.replace("/1531/", "/1532/"), html.replace("30 ml", "50 ml"),
    html.replace("[NEW] 레티날 볼륨 세럼", "[NEW] 다른 제품"),
    html.replace("전성분 보기", "주의사항 보기"),
  ]) {
    assert.equal(analyzeOfficialFormula(stale, product).status, "full_formula_or_identity_unconfirmed");
  }
});

test("a manually read ingredient image keeps its existing formula only on the matching official detail", async () => {
  const url = "https://pevoniahomecare.com/product/클렌저-200ml/697/";
  const imagePath = "/web/upload/NNEditor/ingredient-label.png";
  const bytes = Buffer.from([137, 80, 78, 71, 13]);
  const product = { name: "페보니아 클렌저", brand: "페보니아", volume: "200ml", category: "cleanser",
    officialUrl: new URL(url).href };
  const saved = { name: product.name, volume: product.volume, category: product.category, sourceUrl: product.officialUrl,
    ingredients: ["정제수"], officialIngredientImage: { url: new URL(imagePath, url).href,
      sha256: createHash("sha256").update(bytes).digest("hex") } };
  const html = `<meta property="og:url" content="${url}"><meta property="og:title" content="클렌저 200ml">
    <div id="prdDetail"><img ec-data-src="${imagePath}"></div>`;
  const robots = "User-agent: *\nDisallow: /admin/";
  let downloads = 0;
  const read = async () => { downloads += 1; return bytes; };
  assert.equal((await reviewOfficialFormulaPage(html, product, saved, robots, read)).status,
    "verified_official_ingredient_image_unchanged");
  for (const page of [html.replace("/697/", "/698/"), html.replace("클렌저 200ml\"", "클렌저 300ml\""),
    html.replace('id="prdDetail"', 'id="relatedProducts"'), html.replace(imagePath, imagePath.replace("label", "new")),
    html + "<table><tr><th>전성분</th><td>글리세린</td></tr></table>",
    html + "<table><tr><th>내용량</th><td>300ml</td></tr></table>"]) {
    assert.equal((await reviewOfficialFormulaPage(page, product, saved, robots, read)).status,
      "full_formula_or_identity_unconfirmed");
  }
  assert.equal((await reviewOfficialFormulaPage(html, product, saved, "User-agent: *\nDisallow: /web/", read)).status,
    "full_formula_or_identity_unconfirmed");
  assert.equal(downloads, 1);
  assert.equal((await reviewOfficialFormulaPage(html, product, saved, robots, async () => Buffer.from("changed"))).status,
    "full_formula_or_identity_unconfirmed");
  assert.equal((await reviewOfficialFormulaPage(html, product, saved, robots, async () => { throw new Error("timeout"); })).status,
    "official_source_unavailable");
});

test("Blanc Nature 261 requires the reviewed rename, exact SKU and linked ingredient image", async () => {
  const officialUrl = "https://www.blancnature.co.kr/product/original-name/261/";
  const title = "[클렌징 집중케어][시너지템] 시카클리어 카밍 진정 장벽 세럼 30ml";
  const oldImage = "https://blancnature.co.kr/web/upload/NNEditor/20251027/aaaa.jpg";
  const renderedImage = "https://blancnature.co.kr/web/upload/NNEditor/20260513/bbbb.webp";
  const bytes = Buffer.from("reviewed 44-ingredient artwork");
  const product = { id: "lookup:blancnature:261", brand: "블랑네이처", name: "블랑네이처 진정장벽세럼 시카클리어 카밍 세럼",
    category: "serum", volume: "30ml", officialUrl };
  const saved = { name: product.name, volume: product.volume, category: product.category, sourceUrl: officialUrl,
    checkedAt: "2026-12-06T22:50:24Z", ingredients: ["정제수", "글리세린", "판테놀", "알란토인", "부틸렌글라이콜"],
    evidenceUrl: oldImage, officialIngredientImage: { url: renderedImage, sha256: createHash("sha256").update(bytes).digest("hex") } };
  const html = `<meta property="og:url" content="https://blancnature.co.kr/product/renamed/261/">
    <meta property="og:title" content="블랑네이처"><meta property="og:title" content="${title}">
    <table><tr><th>상품명</th><td>${title}</td></tr></table>
    <div id="prdDetail"><img data-origin-src="${oldImage}" ec-data-src="${renderedImage}"></div>`;
  const robots = "User-agent: *\nDisallow: /admin/";
  const read = async url => {
    assert.equal(url, renderedImage.replace("://", "://www."));
    return bytes;
  };
  assert.equal((await reviewOfficialFormulaPage(html, product, saved, robots, read)).status,
    "verified_official_ingredient_image_unchanged");
  let unexpectedFetches = 0;
  const noFetch = async () => { unexpectedFetches += 1; return bytes; };
  for (const changed of [html.replace("/261/", "/264/"), html.replaceAll("30ml", "50ml"),
    html.replace(oldImage, oldImage.replace("aaaa", "cccc")), html.replace(renderedImage, renderedImage.replace("bbbb", "cccc")),
    html + "<table><tr><th>용량</th><td>50ml</td></tr></table>",
    html + "<table><tr><th>전성분</th><td>상세페이지 참조</td></tr></table>"]) {
    assert.equal((await reviewOfficialFormulaPage(changed, product, saved, robots, noFetch)).status,
      "full_formula_or_identity_unconfirmed");
  }
  assert.equal((await reviewOfficialFormulaPage(html, product, saved, "User-agent: *\nDisallow: /web/", noFetch)).status,
    "full_formula_or_identity_unconfirmed");
  assert.equal(unexpectedFetches, 0);
  assert.equal((await reviewOfficialFormulaPage(html, product, saved, robots, async () => Buffer.from("changed"))).failureReason,
    "ingredient_image_hash_changed");
});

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
    assert.equal(analyzeOfficialFormula(page, product).status, "full_formula_or_identity_unconfirmed");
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
    html.replace("부스팅 크림</td>", "부스팅 세럼</td>"), html.replace("전성분", "주요성분"),
    html.replace("</table>", "<tr><td>전성분</td><td>정제수, 베타인</td></tr></table>"),
  ]) {
    assert.equal(analyzeOfficialFormula(source, product).status, "full_formula_or_identity_unconfirmed");
  }
});

function schedulerFixture(id, hostname = "example.com", extra = {}) {
  const url = new URL("https://" + hostname + "/" + id);
  return { url, product: { id, name: id, volume: "100ml", category: "toner", officialUrl: url.href, ...extra } };
}
const schedulerSaved = row => ({ name: row.product.name, volume: row.product.volume,
  category: row.product.category, sourceUrl: row.product.officialUrl,
  ingredients: ["정제수"], checkedAt: "2026-12-04T00:00:00Z" });
const schedulerOptions = overrides => ({ verified: {}, reports: new Map(), newlyDiscovered: new Set(),
  unfinished: new Set(), allowed: () => true, batchLimit: 4, hostLimit: 12, ...overrides });

test("formula scheduler reserves fresh work and does not drop periodic rechecks", () => {
  const old = Array.from({length: 4}, (_, i) => schedulerFixture("old" + i));
  const fresh = Array.from({length: 4}, (_, i) => schedulerFixture("fresh" + i));
  const verified = Object.fromEntries(old.map(row => [row.product.id, schedulerSaved(row)]));
  const { batch, freshIds } = selectFormulaReviewBatch([...old, ...fresh], schedulerOptions({ verified }));
  assert.equal(batch.filter(row => freshIds.has(row.product.id)).length, 3);
  assert.equal(batch.length, 4);
  assert.equal(batch[3].product.id, "old0");
});
test("formula scheduler resumes first and respects cooldown, scope, and normalized host caps", () => {
  const a = schedulerFixture("a", "www.example.com"), b = schedulerFixture("b", "m.example.com");
  const c = schedulerFixture("c", "other.example"), blocked = schedulerFixture("blocked", "blocked.example");
  const balm = schedulerFixture("balm", "third.example", { name: "클렌징 밤", category: "cleanser" });
  const mask = schedulerFixture("mask", "third.example", { category: "mask" });
  const { batch } = selectFormulaReviewBatch([a, b, c, blocked, balm, mask], schedulerOptions({
    unfinished: new Set(["b"]), allowed: url => !url.includes("blocked.example"), hostLimit: 1 }));
  assert.deepEqual(batch.map(row => row.product.id), ["b", "c"]);
});
test("formula scheduler avoids prioritizing unchanged extracted evidence and prioritizes changed formulas", () => {
  const ready = schedulerFixture("ready"), changed = schedulerFixture("changed"), fresh = schedulerFixture("fresh");
  const reports = new Map([["ready", { ...schedulerSaved(ready), officialUrl: ready.url.href,
    status: "formula_analysis_ready_for_review" }]]);
  const verified = { changed: { ...schedulerSaved(changed), volume: "50ml" } };
  const { batch, freshIds } = selectFormulaReviewBatch([ready, changed, fresh], schedulerOptions({ reports, verified, batchLimit: 2 }));
  assert.deepEqual([...freshIds], ["changed", "fresh"]);
  assert.deepEqual(batch.map(row => row.product.id), ["changed", "fresh"]);
});
test("formula scheduler fills unused recheck capacity without duplicates", () => {
  const rows = Array.from({length: 5}, (_, i) => schedulerFixture("new" + i));
  const { batch } = selectFormulaReviewBatch([...rows, rows[0]], schedulerOptions({ newlyDiscovered: new Set(["new4"]) }));
  assert.equal(batch.length, 4);
  assert.equal(batch[0].product.id, "new4");
  assert.equal(new Set(batch.map(row => row.product.id)).size, 4);
});

test("formula failure diagnostics distinguish identity, missing disclosure and parser rejection without approval", () => {
  const product = { brand: "테스트", name: "테스트 세럼", volume: "30ml" };
  const html = '<table><tr><th>제품명</th><td>테스트 세럼</td></tr><tr><th>용량</th><td>30ml</td></tr><tr><th>전성분</th><td>정제수, 글리세린, 판테놀, 베타인, 향료</td></tr></table>';
  assert.equal(analyzeOfficialFormula(html, product).status, "formula_analysis_ready_for_review");
  for (const [page, reason] of [
    [html.replace("30ml", "50ml"), "identity_fields_mismatch"],
    [html.replace("제품명", "기타"), "identity_fields_missing_or_unparseable"],
    [html.replace("전성분", "주요성분"), "complete_ingredient_text_missing"],
    [html.replace("정제수, 글리세린, 판테놀, 베타인, 향료", "정제수, 글리세린"), "ingredient_text_rejected_by_parser"],
    [html.replace("</table>", "<tr><th>전성분</th><td>판테놀</td></tr></table>"), "ingredient_declarations_conflicting"],
  ]) {
    const result = analyzeOfficialFormula(page, product);
    assert.equal(result.status, "full_formula_or_identity_unconfirmed");
    assert.equal(result.failureReason, reason);
    assert.equal(result.ingredients, undefined);
  }
});
test("a transient retry cannot clear an exact unresolved hold", () => {
  const identity = { name: "세럼", volume: "30ml", officialUrl: "https://example.com/product/1" };
  const previous = { ...identity, status: "full_formula_or_identity_unconfirmed", attemptedAt: "2026-12-01T00:00:00Z", failureReason: "identity_fields_mismatch" };
  const failure = { status: "official_source_unavailable", failureReason: "source_request_failed" };
  const result = retainUnresolvedHold(previous, failure, identity, "2026-12-05T00:00:00Z");
  assert.equal(result.status, previous.status);
  assert.equal(result.failureReason, previous.failureReason);
  assert.equal(result.lastAttemptStatus, failure.status);
  assert.equal(result.unresolvedSince, previous.attemptedAt);
  assert.equal(retainUnresolvedHold(previous, failure, { ...identity, volume: "50ml" }, "2026-12-05T00:00:00Z"), failure);
  const success = { status: "formula_analysis_ready_for_review" };
  assert.equal(retainUnresolvedHold(previous, success, identity, "2026-12-05T00:00:00Z"), success);
});

test("missing identity never masks a conflicting declaration on any brand", () => {
  const row = (k,v) => '<tr><th>'+k+'</th><td>'+v+'</td></tr>';
  const a = "정제수, 글리세린, 판테놀, 베타인, 향료";
  const b = "정제수, 글리세린, 판테놀, 베타인, 알란토인";
  for (const brand of ["에이프릴스킨","케어놀로지","더스킨하우스","리더스코스메틱","테스트"]) {
    const p = { id: "lookup:aprilskin:1034", brand, name: brand+" 세럼", volume: "37ml", category: "serum",
      officialUrl: "https://www.aprilskin.com/product/detail.html?product_no=1034" };
    const html = "<table>"+row("용량","37ml")+row("전성분",a)+row("화장품법에따라기재해야하는모든성분",b)+"</table>";
    const r = analyzeOfficialFormula(html,p);
    assert.equal(r.failureReason,"ingredient_declarations_conflicting");
    assert.equal(r.declarationState,"conflicting");
    assert.equal(r.ingredients,undefined);
  }
});

test("priority recheck lane respects host caps and skips already attempted guard-version targets", () => {
  const old = [schedulerFixture("old0"),schedulerFixture("old1"),schedulerFixture("old2","other.example")];
  const fresh = [schedulerFixture("fresh0","fresh.example"),schedulerFixture("fresh1","other.example")];
  const reports = new Map([["old0",{formulaGuardVersion:1}]]);
  const priorityRechecks = new Set(old.map(row=>row.product.id));
  const verified = Object.fromEntries(old.map(row=>[row.product.id,schedulerSaved(row)]));
  const {batch} = selectFormulaReviewBatch([...old,...fresh],schedulerOptions({verified,reports,priorityRechecks,batchLimit:4,hostLimit:1}));
  assert.equal(batch[0].product.id,"old1");
  assert.equal(batch.some(row=>row.product.id==="old0"),false);
  assert.equal(batch.some(row=>row.product.id==="fresh0"),true);
});


test("Numbuzin 49 canonicalizes only the exact ordered Korean declaration", () => {
  const ingredients = ["정제수","다이프로필렌글라이콜","글리세린","나이아신아마이드","1,2-헥산다이올","부틸렌글라이콜","폴리글리세린-3","비타민나무수","아크릴레이트/C10-30알킬아크릴레이트크로스폴리머","트로메타민","에리스리톨","펜틸렌글라이콜","3-O-에틸아스코빅애씨드","에틸헥실글리세린","폴리글리세릴-4카프레이트","아데노신","글루타티온","하이드로제네이티드레시틴","다이소듐이디티에이","마데카소사이드","황련뿌리추출물","데실글루코사이드","카프릴릴글라이콜","세라마이드엔피","아스코빅애씨드","비사보롤","판테놀","토코페롤","알부틴","아세틸헥사펩타이드-8","헥사펩타이드-9","노나펩타이드-1","팔미토일펜타펩타이드-4","팔미토일트라이펩타이드-1","팔미토일테트라펩타이드-7"];
  const product = {
    id: "lookup:numbuzin:49", brand: "넘버즈인", brandAlias: "numbuzin",
    name: "넘버즈인 5번 글루타치온c 비타수액 에센셜 토너", category: "toner", volume: "200ml",
    officialUrl: "https://numbuzin.com/product/5%EB%B2%88-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8c-%EB%B9%84%ED%83%80%EC%88%98%EC%95%A1-%EC%97%90%EC%84%BC%EC%85%9C-%ED%86%A0%EB%84%88-200ml/49/",
  };
  const spaced = ingredients.map(value => value.replace(/(?<=\p{Script=Hangul})(?=\p{Script=Hangul})/u, " ")).join(",");
  const html = `<table><tr><th>제품명</th><td>5번 글루타치온C 비타수액 에센셜 토너 200ml</td></tr><tr><th>내용물의 용량 또는 중량</th><td>200ml</td></tr><tr><th>화장품법에 따라 기재해야 하는 모든 성분</th><td>${spaced}</td></tr></table>`;
  const result = analyzeOfficialFormula(html, product);
  assert.equal(result.status, "formula_analysis_ready_for_review");
  assert.deepEqual(result.ingredients, ingredients);
  const changed = analyzeOfficialFormula(html.replace(spaced.split(",").at(-1), "팔미토일테트라펩타이드-8"), product);
  assert.equal(changed.status, "full_formula_or_identity_unconfirmed");
  assert.equal(changed.ingredients, undefined);
});

test("a single retail package count does not break exact formula identity", () => {
  const product = {
    id: "listed:0f1cfd6ebed9a5b4de9562a8", brand: "네오젠",
    name: "네오젠 리얼 비타민C 세럼, 32g, 1개", category: "serum", volume: "32g",
    officialUrl: "https://neogenlab.co.kr/product/real-vitamin-c-serum/527/",
  };
  const html = `<table><tr><th>제품명</th><td>리얼 비타민C 세럼 30ml</td></tr><tr><th>용량</th><td>32g</td></tr><tr><th>전성분</th><td>정제수, 글리세린, 소듐아스코빌포스페이트, 나이아신아마이드, 판테놀</td></tr></table>`;
  assert.equal(analyzeOfficialFormula(html, product).status, "formula_analysis_ready_for_review");
  assert.equal(analyzeOfficialFormula(html, { ...product, name: "네오젠 다른 세럼, 32g, 1개" }).status,
    "full_formula_or_identity_unconfirmed");
});

// Reproduction fixtures from the individually reviewed Korean statutory rows and product headings.
test("TOUN28 exact reviewed identities read the complete ordered disclosure without button text", () => {
  const cases = [
  {
    "id": "listed:d535a0e52a853fdd4622c8fe",
    "sku": "1499",
    "category": "cleanser",
    "name": "톤28 시카 PDRN 미셀라 클렌징 워터",
    "volume": "300ml",
    "declaredName": "톤28 해남404 시카 피디알엔 미셀라 클렌징 워터",
    "declaredVolume": "10.15 fl.oz / 300ml",
    "body": true,
    "ingredientLabel": "전성분",
    "ingredients": [
      "정제수",
      "부틸렌글라이콜",
      "폴리글리세릴-4카프레이트",
      "펜틸렌글라이콜",
      "폴리글리세릴-6카프릴레이트",
      "솔비톨",
      "1,2-헥산다이올",
      "병풀잎수",
      "소듐디엔에이",
      "병풀추출물",
      "병풀잎추출물",
      "병풀뿌리추출물",
      "병풀잎/줄기추출물",
      "아시아티코사이드",
      "마데카소사이드",
      "마데카식애씨드",
      "아시아틱애씨드",
      "병풀잎/줄기가루",
      "판테놀",
      "프로판다이올",
      "나이아신아마이드",
      "에틸헥실글리세린",
      "잔탄검",
      "카프릴릴글라이콜",
      "피리독신에이치씨엘",
      "글루코노락톤",
      "카프릴로일살리실릭애씨드",
      "하이드록시아세토페논"
    ]
  },
  {
    "id": "listed:f468f4efc2fa24627c330286",
    "sku": "1565",
    "category": "toner",
    "name": "톤28 히알시카 토너",
    "volume": "300ml",
    "declaredName": "톤28 해남404 히알루론 시카 토너",
    "declaredVolume": "300ml",
    "body": true,
    "ingredientLabel": "화장품법에 따라 기재·표시하여야 하는 모든 성분",
    "ingredients": [
      "병풀잎수(83%)",
      "정제수",
      "글리세린",
      "펜틸렌글라이콜",
      "부틸렌글라이콜",
      "1,2-헥산다이올",
      "병풀추출물(1,450ppm)",
      "병풀잎추출물(72ppm)",
      "병풀뿌리추출물(72ppm)",
      "병풀잎/줄기추출물(72ppm)",
      "병풀잎/줄기가루(0.9ppm)",
      "소듐하이알루로네이트(100ppm)",
      "하이드롤라이즈드소듐하이알루로네이트(0.03ppm)",
      "포타슘하이알루로네이트(0.03ppm)",
      "소듐하이알루로네이트크로스폴리머(0.03ppm)",
      "하이드록시프로필트라이모늄하이알루로네이트(0.03ppm)",
      "하이드롤라이즈드하이알루로닉애씨드(0.03ppm)",
      "하이알루로닉애씨드(0.03ppm)",
      "소듐아세틸레이티드하이알루로네이트(0.001ppm)",
      "글리세릴글루코사이드",
      "아시아티코사이드(22.5ppm)",
      "마데카소사이드(22.5ppm)",
      "마데카식애씨드(14.4ppm)",
      "아시아틱애씨드(4.5ppm)",
      "소듐디엔에이",
      "카프릴릴글라이콜",
      "에틸헥실글리세린",
      "솔비톨",
      "베타인",
      "나이아신아마이드",
      "판테놀",
      "프로판다이올",
      "알란토인",
      "카보머",
      "알지닌",
      "잔탄검",
      "피리독신에이치씨엘",
      "하이드록시아세토페논",
      "트라이소듐에틸렌다이아민다이석시네이트",
      "말라카이트추출물"
    ]
  },
  {
    "id": "listed:036844a126de0025d97b2625",
    "sku": "1568",
    "category": "serum",
    "name": "톤28 나이아신10% 판테놀 모공 세럼",
    "volume": "30ml",
    "declaredName": "톤28 나이아신아마이드 10퍼센트 판테놀 5퍼센트 세럼",
    "declaredVolume": "30ml",
    "body": true,
    "ingredientLabel": "「화장품법」에 따라 기재·표시하여야 하는 모든 성분",
    "ingredients": [
      "정제수",
      "나이아신아마이드(10%)",
      "판테놀(5%)",
      "프로판다이올",
      "부틸렌글라이콜",
      "1,2-헥산다이올",
      "글리세린",
      "베타인",
      "하이드록시아세토페논",
      "카보머",
      "에틸헥실글리세린"
    ]
  },
  {
    "id": "listed:2b2df789210f0bd5c2bc3c6c",
    "sku": "1271",
    "category": "moisturizer",
    "name": "톤28 히알시카 크림",
    "volume": "50g",
    "declaredName": "톤28 해남404 히알루론 시카 크림",
    "declaredVolume": "50g",
    "body": false,
    "ingredientLabel": "전성분",
    "ingredients": [
      "병풀잎수(53.8%)",
      "다이프로필렌글라이콜",
      "프로판다이올",
      "하이드로제네이티드폴리(C6-14올레핀)",
      "카프릴릭/카프릭트라이글리세라이드",
      "세틸에틸헥사노에이트",
      "폴리글리세릴-6다이스테아레이트",
      "정제수",
      "베타인",
      "나이아신아마이드",
      "글리세릴스테아레이트",
      "펜틸렌글라이콜",
      "칸데릴라/호호바/쌀겨폴리글리세릴-3에스터",
      "비닐다이메티콘",
      "메틸트라이메티콘",
      "소듐하이알루로네이트(108 ppm)",
      "포타슘하이알루로네이트(0.3 ppm)",
      "소듐하이알루로네이트크로스폴리머(0.3 ppm)",
      "하이드록시프로필트라이모늄하이알루로네이트(0.3 ppm)",
      "하이드롤라이즈드하이알루로닉애씨드(0.3 ppm)",
      "하이알루로닉애씨드(0.3 ppm)",
      "하이드롤라이즈드소듐하이알루로네이트(0.3 ppm)",
      "소듐아세틸레이티드하이알루로네이트(0.01ppm)",
      "병풀추출물(1028ppm)",
      "병풀잎추출물(47ppm)",
      "병풀뿌리추출물(47ppm)",
      "병풀잎/줄기추출물(47ppm)",
      "아시아티코사이드(14ppm)",
      "마데카소사이드(14ppm)",
      "마데카식애씨드(9pm)",
      "아시아틱애씨드(2ppm)",
      "병풀잎/줄기가루(0.5ppm)",
      "소듐디엔에이",
      "부틸렌글라이콜",
      "1,2-헥산다이올",
      "하이드록시에틸아크릴레이트/소듐아크릴로일다이메틸타우레이트코폴리머",
      "팔미틱애씨드",
      "소듐스테아로일글루타메이트",
      "세테아릴알코올",
      "스테아릭애씨드",
      "하이드록시아세토페논",
      "카프릴릴글라이콜",
      "알란토인",
      "에틸헥실글리세린",
      "아데노신",
      "솔비탄아이소스테아레이트",
      "트라이소듐에틸렌다이아민다이석시네이트",
      "글리세릴글루코사이드",
      "말라카이트추출물",
      "알지닌",
      "글리세린"
    ]
  }
];
  for (const item of cases) {
    const product = { ...item, brand: "톤28", sourceProductId: item.sku,
      officialUrl: `https://www.toun28.com/renew/product/${item.sku}` };
    const full = item.ingredients.join(", ");
    const heading = `${item.name.replace(/^톤28 /u, "")} ${item.volume}`;
    const html = `<h1>${heading}</h1><div id="panel_detail">${item.body ?
      `<section><h3>용량 또는 중량</h3><p>${item.declaredVolume}</p></section><section><h3>전성분</h3><p>${full}</p></section>` : ""}</div>
      <div id="panel_notice"><table><tr><th>제품명</th><td>${item.declaredName}</td></tr>
      <tr><th>용량 또는 중량</th><td>${item.declaredVolume}</td></tr><tr><th>제조국</th><td>한국</td></tr>
      <tr><th>제조업자 및 책임판매업자</th><td>(주) 톤28</td></tr>
      <tr><th>${item.ingredientLabel}</th><td><p class="clamp">${full}</p><button type="button" class="ingMore">전체 보기</button></td></tr></table></div>`;
    const reviewed = analyzeOfficialFormula(html, product);
    assert.deepEqual(reviewed.ingredients, item.ingredients, item.sku);
    assert.equal(safetyReason(reviewed, { ingredients: item.ingredients }), null);
    assert.equal(analyzeOfficialFormula(html, {...product, sourceProductId:"999"}).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html.replace(item.declaredName, "다른 상품"), product).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html.replace("한국", "일본"), product).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html.replaceAll(item.declaredVolume, "5ml"), product).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html.replace(heading, "다른 제품"), product).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html.replace("전체 보기", "추가 정보"), product).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html + '<table><tr><th>전성분</th><td>정제수, 글리세린, 판테놀, 알란토인, 헥산다이올</td></tr></table>', product).failureReason, "ingredient_declarations_conflicting");
    const altered = html.replaceAll(full, full.replace(item.ingredients[0], "스쿠알란"));
    assert.equal(safetyReason(analyzeOfficialFormula(altered, product), {ingredients:item.ingredients}), "formula_hash_changed");
    if(item.body) assert.equal(analyzeOfficialFormula(html.replace(full, full.replace(item.ingredients[0], "스쿠알란")), product).failureReason, "ingredient_declarations_conflicting");
  }
});

test("Papa Recipe reconciles an exact official SKU sales title while preserving declaration conflicts", () => {
  const product = {
    id: "lookup:paparecipe:1117",
    name: "파파레서피 노블 랏 리프팅 앰플",
    brand: "파파레서피",
    category: "serum",
    volume: "30ml",
    officialUrl: "https://www.paparecipe.com/product/lifting-ampoule/1117/",
  };
  const row = (label, value) => `<tr><th>${label}</th><td>${value}</td></tr>`;
  const formula = "정제수, 글리세린, 판테놀, 알란토인, 베타인";
  const html = `<table>${row("제품명", product.name)}${row("상품명", "노블 랏 리프팅 앰플 30ml")}${row("용량 또는 중량", product.volume)}${row("전성분", formula)}</table>`;
  assert.equal(analyzeOfficialFormula(html, product).status, "formula_analysis_ready_for_review");
  for (const changed of [
    html.replace("앰플 30ml", "앰플 50ml"),
    html.replace("앰플 30ml", "앰플 리뉴얼 30ml"),
    html.replace('30ml</td></tr>' + row("전성분", formula), '50ml</td></tr>' + row("전성분", formula)),
  ]) {
    assert.equal(analyzeOfficialFormula(changed, product).status, "full_formula_or_identity_unconfirmed");
  }
  const conflicting = html.replace("</table>", row("전성분", "정제수, 향료, 판테놀, 알란토인, 베타인") + "</table>");
  assert.equal(analyzeOfficialFormula(conflicting, product).failureReason, "ingredient_declarations_conflicting");
  assert.equal(analyzeOfficialFormula(html, { ...product, officialUrl: product.officialUrl.replace("1117", "1916") }).failureReason, "identity_fields_conflicting");
});

test("Purito Korean 200ml statutory bullet/brand-label mapping retains exact public ingredient lists", () => {
  const cases = [
    {
      product: { id: "listed:086400a1745c1b1811423eeb", sourceProductId: "5100002008716",
        name: "퓨리토 서울 원더 릴리프 센텔라 토너 언센티드",
        officialUrl: "https://purito.com/ko/product/%EC%9B%90%EB%8D%94-%EB%A6%B4%EB%A6%AC%ED%94%84-%EC%84%BC%ED%85%94%EB%9D%BC-%ED%86%A0%EB%84%88-%EC%96%B8%EC%84%BC%ED%8B%B0%EB%93%9C/" },
      heading: "원더 릴리프 센텔라<br>\n토너 언센티드",
      manufacturer: "옥시젠디벨롭먼트(주)", size: "200 mL / 30 mL",
      formula: "정제수, 부틸렌글라이콜, 펜틸렌글라이콜, 다이프로필렌글라이콜, 1,2-헥산다이올, 병풀추출물(6,000 ppm), 소듐하이알루로네이트, 판테놀, 마데카소사이드, 아시아티코사이드, 마데카식애씨드, 아시아틱애씨드, 트레할로오스, 카보머, 알란토인, 알지닌, 에틸헥실글리세린, 다이소듐이디티에이, 쇠비름추출물",
      hash: "281746ff464722f1e2193867a6855768cae8673762cb5a729901f602d1229acc",
    },
    {
      product: { id: "listed:8664c330f89ee9f6ac14078e", sourceProductId: "5100002003610",
        name: "퓨리토 서울 오트 피디알엔 젠틀 리파이닝 토너",
        officialUrl: "https://purito.com/ko/product/%EC%98%A4%ED%8A%B8-pdrn-%EC%A0%A0%ED%8B%80-%EB%A6%AC%ED%8C%8C%EC%9D%B4%EB%8B%9D-%ED%86%A0%EB%84%88/?sort=toner-essence" },
      heading: "오트 피디알엔<br>\n젠틀 리파이닝 토너",
      manufacturer: "나우코스(주)", size: "200 mL",
      formula: "귀리씨수(80%), 정제수, 메도우폼씨오일, 부틸렌글라이콜, 1,2-헥산다이올, 하이드록시아세토페논, 하이드로제네이티드레시틴, 폴리글리세릴-3메틸글루코오스다이스테아레이트, 폴리글리세릴-10올리에이트, 글리세린, 판테놀, 다이포타슘글리시리제이트, 귀리추출물(130 ppm), 베타-글루칸(40 ppm), 소듐파이테이트, 소듐디엔에이(5 ppm), 에틸헥실글리세린, 알지닌, 시트릭애씨드",
      hash: "df198429b5d00488f7a8a75dea0bbeb0d35cef7369c981f3bcd0c1d467c4fac5",
    },
  ];
  for (const c of cases) {
    const p = { ...c.product, brand: "퓨리토 서울", brandAlias: "PURITO SEOUL", category: "toner",
      sourceMarket: "KR", volume: "200ml", listingUrl: `https://m.chicor.com/goods/${c.product.sourceProductId}` };
    const row = (k, v) => `<tr><th class="jt-typo--14">${k}</th><td class="jt-typo--14">${v}</td></tr>`;
    const declaration = row("화장품법에 따라 기재•표시하여야 하는 모든 성분", c.formula);
    const html = `<h1 class="jt-typo--05">${c.heading}</h1>
      <ul><li class="product-single__extend-item--ingredient"><h3 class="jt-typo--14">Ingredients List</h3><p class="jt-typo--15">${c.formula}</p></li></ul>
      <table class="product-single__abstract-data">${row("제품명", p.name.replace("퓨리토 서울", "퓨리토"))}
      ${row("용량 및 중량", c.size)}${row("제조국", "대한민국")}${row("화장품책임판매업자 및 화장품제조업자", `하이네이처(주) / ${c.manufacturer}`)}
      ${declaration}</table>`;
    const result = analyzeOfficialFormula(html, p);
    assert.equal(result.status, "formula_analysis_ready_for_review");
    assert.equal(result.ingredients.length, 19);
    assert.equal(result.hash, c.hash);
    assert.equal(result.observedIngredientHash, c.hash);
    const saved = { ingredients: result.ingredients };
    assert.equal(analyzeOfficialFormula(html.replace(/<ul>.*?<\/ul>/su, ""), p).hash, c.hash);
    for (const bad of [
      html.replace("대한민국", "미국"),
      html.replace(c.size, "30 mL"),
      html.replace(c.manufacturer, "다른 제조사"),
      html.replace(declaration, ""),
      html.replace(c.heading, "다른 제품"),
    ]) assert.equal(analyzeOfficialFormula(bad, p).ingredients, undefined);
    for (const bad of [{ ...p, volume: "30ml" }, { ...p, sourceProductId: "other" },
      { ...p, sourceMarket: "US" }, { ...p, officialUrl: p.officialUrl.replace("purito.com", "example.com") },
      { ...p, id: "listed:unreviewed" }]) assert.equal(analyzeOfficialFormula(html, bad).ingredients, undefined);
    assert.equal(analyzeOfficialFormula(html.replace(c.formula, c.formula.replace("정제수", "향료")), p).failureReason, "ingredient_declarations_conflicting");
    assert.equal(analyzeOfficialFormula(html + "<table>" + row("전성분", c.formula.replace("정제수", "향료")) + "</table>", p).failureReason, "ingredient_declarations_conflicting");
    const changed = analyzeOfficialFormula(html.replaceAll(c.formula, c.formula.replace("정제수", "향료")), p);
    assert.equal(safetyReason(changed, saved), "formula_hash_changed");
  }
});

test("Purito exact three reviewed Korean cleanser/cream IDs preserve hashes and reject conflicting identity or ingredients", () => {
  const cases = [
    {
      "id": "listed:6ecd42abffa6a7ad7fc98a7d",
      "sku": "F746151191",
      "name": "오트 인 젠틀 익스폴레이팅 페이스 클렌저",
      "path": "/ko/product/오트-인-젠틀-익스폴레이팅-페이스-클렌저/",
      "search": "",
      "declaredVolume": "150 mL",
      "manufacturer": "한국콜마(주)",
      "category": "cleanser",
      "volume": "150ml",
      "listingUrl": "https://itempage3.auction.co.kr/DetailView.aspx?itemno=F746151191",
      "hash": "4bae1c416e8baf8666dee0982c6e3a598c6f89091f7e64c5d4608f6d48566e03",
      "count": 50,
      "formula": "글리세린, 소듐코코일이세티오네이트, 귀리씨수(92,000 ppm), 정제수, 스위트아몬드씨드케이크, 하이드록시프로필스타치포스페이트, 소듐메틸코코일타우레이트, 1,2-헥산다이올, 귀리커넬가루(21,000 ppm), 옥수수전분, 카올린, 소듐클로라이드, 부틸렌글라이콜, 헥토라이트, 에틸헥실글리세린, 변성알코올, 셀룰로오스, 소듐코코일글라이시네이트, 소듐라우로일글루타메이트, 해바라기씨오일, 옥수수배아오일, 카프릴릭/카프릭트라이글리세라이드, 글리세릴베헤네이트/에이코사디오에이트, 글리세릴스테아레이트, 글리세릴스테아레이트에스이, 폴리글리세릴-10베헤네이트/에이코사디오에이트, 황벽나무껍질추출물, 덱스트린, 카카오씨추출물, 귀리커넬추출물(22 ppm), 다이포타슘글리시리제이트, 스쿠알란, 판테놀, 소듐하이알루로네이트크로스폴리머, 소듐벤조에이트, 락토바실러스발효물, 포타슘솔베이트, 소듐파이테이트, 다이프로필렌글라이콜, 시트릭애씨드, 펜틸렌글라이콜, 쌀전분, 귀리펩타이드(0.1 ppm), 밀펩타이드(0.1 ppm), 콩폴리펩타이드(0.1 ppm), 트라이프로필렌글라이콜, 다이메틸아이소소바이드, 소듐디엔에이, 베타-글루칸, 펜타에리스리틸테트라-다이-t-부틸하이드록시하이드로신나메이트"
    },
    {
      "id": "listed:2b62882fc63c04dbcc79bd05",
      "sku": "5100002003611",
      "name": "오트 인 카밍 젤 크림",
      "path": "/ko/product/new-오트-인-카밍-젤-크림/",
      "search": "",
      "declaredVolume": "100 mL",
      "manufacturer": "(주)엠엘에스",
      "category": "moisturizer",
      "volume": "100ml",
      "listingUrl": "https://chicor.com/goods/5100002003611",
      "hash": "050cbded62708c133342b1a836c39de74afa3ab7efb6c801d8fb85aab50ff4c5",
      "count": 17,
      "formula": "귀리씨수(77%), 부틸렌글라이콜, 글리세린, 2,3-부탄다이올, 1,2-헥산다이올, 정제수, 암모늄아크릴로일다이메틸타우레이트/브이피코폴리머, 스쿠알란, 하이드록시아세토페논, 카보머, 다이포타슘글리시리제이트, 판테놀, 트로메타민, 에틸헥실글리세린, 이눌린라우릴카바메이트, 소듐서팩틴, 베타-글루칸"
    },
    {
      "id": "listed:c7fa8bd286012d5700efd9a4",
      "sku": "5100002008717",
      "name": "원더 릴리프 센텔라 크림 언센티드",
      "path": "/ko/product/원더-릴리프-센텔라-크림-언센티드/",
      "search": "?sort=centella-asiatica",
      "declaredVolume": "50 mL / 15 mL",
      "manufacturer": "옥시젠디벨롭먼트(주)",
      "category": "moisturizer",
      "volume": "50ml",
      "listingUrl": "https://chicor.com/goods/5100002008717",
      "hash": "9f97f0b51a5982c6dd08c507d9b633cd1c05d25d336095f01521d3cbb9db25d4",
      "count": 38,
      "formula": "정제수, 카프릴릭/카프릭트라이글리세라이드, 마카다미아씨오일, 스쿠알란, 부틸렌글라이콜, 세테아릴알코올, 글리세린, 병풀추출물(29,891 ppm), 나이아신아마이드, 1,2-헥산다이올, 포타슘세틸포스페이트, 세라마이드엔피, 마데카식애씨드, 아시아티코사이드, 아시아틱애씨드, 베헤닉애씨드, 베타인, 트로메타민, 시어버터, 하이드로제네이티드레시틴, 팔미틱애씨드, 스테아릭애씨드, 카프릴릴글라이콜, 칸디다 봄비콜라/글루코오스/메틸레이프씨데이트발효물, 카보머, 잔탄검, 하이드록시에틸셀룰로오스, 쌀배아오일, 코코넛야자오일, 소듐카보머, 아데노신, 피토스핑고신, 미리스틱애씨드, 아라키딕애씨드, 흰목이버섯추출물, 들깨추출물, 소듐하이알루로네이트, 베타-글루칸"
    }
  ];
  for (const c of cases) {
    const p = { id: c.id, sourceProductId: c.sku, brand: "퓨리토 서울", brandAlias: "PURITO SEOUL",
      name: `퓨리토 서울 ${c.name}`, category: c.category, volume: c.volume, sourceMarket: "KR",
      listingUrl: c.listingUrl, officialUrl: "https://purito.com" + encodeURI(c.path) + c.search };
    const row = (k, v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
    const declaration = row("화장품법에 따라 기재•표시하여야 하는 모든 성분", c.formula);
    const html = `<h1>${c.name}</h1>
      <ul><li class="product-single__extend-item--ingredient"><h3>Ingredients List</h3><p>${c.formula}</p></li></ul>
      <table class="product-single__abstract-data">${row("제품명", `퓨리토 ${c.name}`)}
      ${row("용량 및 중량", c.declaredVolume)}${row("제조국", "대한민국")}
      ${row("화장품책임판매업자 및 화장품제조업자", `하이네이처(주) / ${c.manufacturer}`)}
      ${declaration}</table>`;
    const result = analyzeOfficialFormula(html, p);
    assert.equal(result.status, "formula_analysis_ready_for_review");
    assert.equal(result.ingredients.length, c.count);
    assert.equal(result.hash, c.hash);
    assert.equal(result.observedIngredientHash, c.hash);
    for (const bad of [{ ...p, sourceProductId: "other" }, { ...p, volume: "15ml" },
      { ...p, category: "toner" }, { ...p, listingUrl: "https://example.com/" },
      { ...p, sourceMarket: "US" }, { ...p, officialUrl: p.officialUrl.replace("purito.com", "example.com") },
      { ...p, id: "listed:unreviewed" }]) assert.equal(analyzeOfficialFormula(html, bad).ingredients, undefined);
    for (const bad of [
      html.replace("대한민국", "미국"), html.replace(c.declaredVolume, "15 mL"),
      html.replace(c.manufacturer, "다른 제조사"), html.replace(declaration, ""),
      html.replace(`<h1>${c.name}</h1>`, "<h1>다른 제품</h1>"),
      html.replace(`퓨리토 ${c.name}`, "다른 제품"),
    ]) assert.equal(analyzeOfficialFormula(bad, p).ingredients, undefined);
    const altered = c.formula.replace("정제수", "향료");
    assert.equal(analyzeOfficialFormula(html.replace(c.formula, altered), p).failureReason, "ingredient_declarations_conflicting");
    assert.equal(analyzeOfficialFormula(html + "<table>" + row("전성분", altered) + "</table>", p).failureReason, "ingredient_declarations_conflicting");
    assert.equal(safetyReason(analyzeOfficialFormula(html.replaceAll(c.formula, altered), p), { ingredients: result.ingredients }), "formula_hash_changed");
  }
});

test("held formula records preserve latest independently verified candidate hash without clearing safety hold", () => {
  const identity = { name: "테스트 크림", volume: "50ml", officialUrl: "https://example.com/50" };
  const ingredients = ["정제수", "글리세린", "판테놀", "부틸렌글라이콜", "세라마이드엔피"];
  const hash = formulaHash(ingredients);
  const saved = { ingredients, checkedAt: "2026-12-01T00:00:00Z" };
  const previous = { ...identity, status: "full_formula_or_identity_unconfirmed", failureReason: "identity_fields_mismatch", attemptedAt: "2026-12-02T00:00:00Z" };
  const candidate = { status: "formula_analysis_ready_for_review", ingredients, hash, declarationState: "single", observedIngredientHash: hash };
  const held = retainHardHold(previous, candidate, identity, "2026-12-03T00:00:00Z", saved);
  assert.equal(held.failureReason, previous.failureReason);
  assert.equal(held.ingredients, undefined);
  assert.equal(held.hash, undefined);
  assert.equal(held.lastAttemptEvidence.verifiedCandidateHash, hash);
  assert.equal(held.lastAttemptEvidence.formulaChanged, false);
  const unavailable = retainHardHold(held, {status:"official_source_unavailable"}, identity, "2026-12-04T00:00:00Z", saved);
  assert.equal(unavailable.lastAttemptEvidence.verifiedCandidateHash, null);
  assert.equal(unavailable.failureReason, previous.failureReason);
});
test("identity diagnostic distinguishes formatting duplicates and genuinely conflicting volume, without accepting either", () => {
  const product = {name:"테스트 크림",volume:"50ml"};
  const fields = new Map([["제품명",new Set(["테스트 크림","테스트크림"])],["용량",new Set(["50ml","100ml"])]]);
  const diagnostic = identityFieldDiagnostics(fields,product,s=>s.replace(/\s+/gu,""),s=>s);
  assert.equal(diagnostic.names.count,2);
  assert.equal(diagnostic.names.allMatchExpected,true);
  assert.equal(diagnostic.volumes.allMatchExpected,false);
  assert.deepEqual(diagnostic.volumes.values,["50ml","100ml"]);
});

test("changed or conflicting declarations are never classified as verified review candidates", () => {
  const ingredients = ["정제수", "글리세린", "판테놀", "부틸렌글라이콜", "세라마이드엔피"];
  const hash = formulaHash(ingredients);
  const candidate = { status: "formula_analysis_ready_for_review", ingredients, hash, declarationState:"single", observedIngredientHash:hash };
  assert.equal(latestAttemptEvidence({...candidate,formulaChanged:true}).lastAttemptEvidence.verifiedCandidateHash,null);
  assert.equal(latestAttemptEvidence({...candidate,observedIngredientHash:"different"}).lastAttemptEvidence.verifiedCandidateHash,null);
  assert.equal(latestAttemptEvidence({...candidate,declarationState:"conflicting"}).lastAttemptEvidence.verifiedCandidateHash,null);
});


// Field-level regression based on observed identityDiagnostic and reviewed full
// ordered declarations from real artifact 18407260409; not a raw HTML capture.
test("exact COSNORI 518 and Theralogic 184 reconcile only observed duplicate identities", () => {
  const cases = [
  {
    "product": {
      "id": "listed:bd2ef031a94051945279f3db",
      "name": "코스노리 피디알엔 리페어 에센셜 플루이드",
      "brand": "코스노리",
      "category": "moisturizer",
      "sourceProductId": "518",
      "volume": "120ml",
      "officialUrl": "https://m.cosnori.com/product/detail.html?cate_no=43&display_group=3&product_no=518"
    },
    "salesName": "피디알엔 리페어 에센셜 플루이드",
    "declaredSize": "120ml",
    "ingredients": [
      "정제수",
      "글리세린",
      "부틸렌글라이콜",
      "메틸프로판다이올",
      "나이아신아마이드",
      "카프릴릭/카프릭트라이글리세라이드",
      "1,2-헥산다이올",
      "폴리프로필실세스퀴옥세인",
      "C14-22알코올",
      "글리세릴스테아레이트",
      "암모늄아크릴로일다이메틸타우레이트/브이피코폴리머",
      "알지닌",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "알란토인",
      "라우릴글루코사이드",
      "폴리글리세릴-6라우레이트",
      "C12-20알킬글루코사이드",
      "에틸헥실글리세린",
      "잔탄검",
      "아데노신",
      "미리스틸글루코사이드",
      "다이소듐이디티에이",
      "소듐디엔에이",
      "동백나무꽃추출물",
      "효모/쌀발효여과물",
      "글리세릴아크릴레이트/아크릴릭애씨드코폴리머",
      "피브이엠/엠에이코폴리머",
      "센티드제라늄꽃오일",
      "시트로넬올",
      "제라니올",
      "사이아노코발아민",
      "흰목이버섯추출물",
      "트라이펩타이드-1",
      "팔미토일트라이펩타이드-1",
      "노나펩타이드-1",
      "헥사펩타이드-9",
      "다이펩타이드-2",
      "카퍼트라이펩타이드-1",
      "아세틸테트라펩타이드-5",
      "아세틸헥사펩타이드-8",
      "팔미토일펜타펩타이드-4"
    ]
  },
  {
    "product": {
      "id": "listed:f92be308990d0679829b53cb",
      "name": "테라로직 히알시카 토탈 모이스처 10D 토너",
      "brand": "테라로직",
      "category": "toner",
      "sourceProductId": "184",
      "volume": "500ml",
      "officialUrl": "https://www.theralogic.co.kr/product/%ED%9E%88%EC%95%8C%EC%8B%9C%EC%B9%B4-%ED%86%A0%ED%83%88-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-10d-%ED%86%A0%EB%84%88/184/category/95/display/1/"
    },
    "salesName": "히알시카 토탈 모이스처 10D 토너",
    "declaredSize": "500ml (16.9 fl.oz.)",
    "ingredients": [
      "정제수",
      "부틸렌글라이콜",
      "글리세린",
      "다이프로필렌글라이콜",
      "1,2-헥산다이올",
      "베타인",
      "판테놀",
      "하이드록시아세토페논",
      "C12-14알케스-12",
      "알란토인",
      "자일리톨",
      "트로메타민",
      "소듐하이알루로네이트",
      "시트릭애씨드",
      "아데노신",
      "다이소듐이디티에이",
      "마데카소사이드",
      "하이드록시프로필트라이모늄하이알루로네이트",
      "마데카식애씨드",
      "아시아티코사이드",
      "아시아틱애씨드",
      "소듐아세틸레이티드하이알루로네이트",
      "하이드롤라이즈드하이알루로닉애씨드",
      "에델바이스캘러스배양추출물",
      "하이알루로닉애씨드(1.25 ppm)",
      "소듐하이알루로네이트크로스폴리머",
      "하이드롤라이즈드소듐하이알루로네이트",
      "병풀추출물(0.4 ppm)",
      "에틸헥실글리세린",
      "포타슘하이알루로네이트",
      "향료"
    ]
  }
];
  const row=(key,value)=>`<tr><th>${key}</th><td>${value}</td></tr>`;
  for(const {product,salesName,declaredSize,ingredients} of cases){
    const name=product.name, formula=ingredients.join(", ");
    const html=`<table>${row("상품명",salesName)}${row("제품명",name)}${row("용량",declaredSize)}${row("전성분",formula)}</table>`;
    const exact=analyzeOfficialFormula(html,product);
    assert.equal(exact.status,"formula_analysis_ready_for_review");
    assert.deepEqual(exact.ingredients,ingredients);
    assert.equal(exact.hash,formulaHash(ingredients));
    assert.equal(exact.observedIngredientHash,exact.hash);
    for(const bad of [
      {...product, id:"listed:other"},
      {...product, sourceProductId:"999"},
      {...product, officialUrl:"https://example.com/product/518"},
      {...product, volume:"50ml"},
      {...product, category:"serum"}
    ]) assert.equal(analyzeOfficialFormula(html,bad).ingredients,undefined);
    for(const altered of [
      html.replace(salesName,"다른 세럼"),
      html.replace(declaredSize,"50ml"),
      html.replace(declaredSize,"500ml / 50ml"),
      html.replace(declaredSize,"500g"),
      html.replace(declaredSize,"500ml (1 fl.oz.)"),
      html+ `<table>${row("용량","50ml")}</table>`,
      html.replace(formula,"주요성분 정제수")
    ]) assert.equal(analyzeOfficialFormula(altered,product).ingredients,undefined);
    const conflicting=analyzeOfficialFormula(html+`<table>${row("전성분",formula.replace("정제수","스쿠알란"))}</table>`,product);
    assert.equal(conflicting.failureReason,"ingredient_declarations_conflicting");
    const changed=analyzeOfficialFormula(html.replace(formula,formula.replace("정제수","스쿠알란")),product);
    assert.equal(safetyReason(changed,{ingredients}),"formula_hash_changed");
    const saved={name,volume:product.volume,category:product.category,sourceUrl:product.officialUrl,checkedAt:"2027-01-01T11:54:53Z",ingredients};
    const prior={status:"full_formula_or_identity_unconfirmed",failureReason:"identity_fields_conflicting",name,volume:product.volume,officialUrl:product.officialUrl,attemptedAt:"2027-01-01T14:29:39.691Z"};
    const result=retainHardHold(prior,exact,{name,volume:product.volume,officialUrl:product.officialUrl},"2027-01-01T16:00:00Z",saved);
    assert.equal(result.failureReason,"identity_fields_conflicting");
    assert.equal(result.ingredients,undefined);
    assert.equal(result.lastAttemptEvidence.verifiedCandidateHash,exact.hash);
  }
});


// Field-level replay of the real 18414966945 report: exact UIQ SKU 834
// legal name/sales title and volume, same complete ordered manufacturer label.
// This is not a remote HTML capture, and must not resolve a historical hold.
test("UIQ 834 reconciles only the observed dual-unit exact Korean 30ml identity", () => {
  const product = {"id": "listed:d21eb8d8b6b46cc9deaffa0c", "name": "유이크 리쥬바이옴 이엑스 리프팅 앰플 30ml", "brand": "유이크", "category": "serum", "sourceProductId": "834", "volume": "30ml", "officialUrl": "https://theuiq.com/product/detail.html?cate_no=272&display_group=1&product_no=834"};
  const ingredients = ["정제수", "글리세린", "세틸에틸헥사노에이트", "카프릴릭/카프릭트라이글리세라이드", "다이프로필렌글라이콜", "부틸렌글라이콜", "나이아신아마이드", "1,2-헥산다이올", "펜타에리스리틸테트라에틸헥사노에이트", "에틸헥실팔미테이트", "스핑고모나스발효추출물 (500ppm)", "우유엑소좀", "폴리글리세릴-3다이스테아레이트", "옥틸도데칸올", "다이아이소스테아릴말레이트", "C12-14알케스-12", "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머", "트로메타민", "에틸헥실글리세린", "글리세릴스테아레이트시트레이트", "글리세릴스테아레이트", "아데노신", "다이소듐이디티에이", "락토바실러스/레몬껍질발효추출물", "센티드제라늄추출물", "바닐라열매추출물", "커먼자스민꽃수", "살구추출물", "다마스크장미꽃수", "에스에이치-올리고펩타이드-1", "펜틸렌글라이콜", "잔탄검", "구아검", "프룩토올리고사카라이드", "파이틱애씨드", "바이오플라보노이드", "글라이코프로테인", "카퍼트라이펩타이드-1"];
  const hash = "065c0a26ba4f73f54cc1afec137acf966b6c240ed093ea426b989c16491f0795";
  const formula = ingredients.join(", ");
  const row = (key,value) => `<tr><th>${key}</th><td>${value}</td></tr>`;
  const sales = "리쥬바이옴 이엑스 리프팅 앰플 30ml";
  const legal = "유이크 리쥬바이옴 이엑스 리프팅 앰플";
  const size = "30 mL / 1.01 fl.oz.";
  const html = `<table>${row("상품명",legal)}${row("제품명",sales)}${row("용량 또는 중량",size)}${row("전성분",formula)}</table>`;
  const exact = analyzeOfficialFormula(html,product);
  assert.equal(formulaHash(ingredients),hash);
  assert.deepEqual(exact.ingredients,ingredients);
  assert.equal(exact.hash,hash);
  for (const wrong of [
    {...product,id:"listed:other"}, {...product,sourceProductId:"835"},
    {...product,officialUrl:"https://theuiq.com/product/detail.html?product_no=835"},
    {...product,volume:"50ml"}, {...product,name:"유이크 리쥬바이옴 이엑스 리프팅 앰플 50ml"},
    {...product,category:"moisturizer"}
  ]) assert.equal(analyzeOfficialFormula(html,wrong).ingredients,undefined);
  for (const changed of [
    html.replace(size,"30 mL / 2.01 fl.oz."),
    html.replace(size,"30 mL / 10 mL"),
    html.replace(sales,"리쥬바이옴 이엑스 크림 30ml"),
    html + `<table>${row("용량","50ml")}</table>`,
    html.replace(formula,"주요성분 정제수")
  ]) assert.equal(analyzeOfficialFormula(changed,product).ingredients,undefined);
  assert.equal(analyzeOfficialFormula(html + `<table>${row("전성분",formula.replace("정제수","스쿠알란"))}</table>`,product).failureReason,"ingredient_declarations_conflicting");
  const changed = analyzeOfficialFormula(html.replace(formula,formula.replace("정제수","스쿠알란")),product);
  assert.equal(safetyReason(changed,{ingredients}),"formula_hash_changed");
  const saved={name:product.name,volume:product.volume,category:product.category,sourceUrl:product.officialUrl,checkedAt:"2027-01-01T13:45:04Z",ingredients};
  const prior={status:"full_formula_or_identity_unconfirmed",failureReason:"identity_fields_conflicting",name:product.name,volume:product.volume,officialUrl:product.officialUrl,attemptedAt:"2027-01-01T17:29:08.619Z"};
  const held=retainHardHold(prior,exact,{name:product.name,volume:product.volume,officialUrl:product.officialUrl},"2027-01-02T00:00:00Z",saved);
  assert.equal(held.failureReason,"identity_fields_conflicting");
  assert.equal(held.ingredients,undefined);
  assert.equal(held.lastAttemptEvidence.verifiedCandidateHash,hash);
});

// Compact fixtures for six actual public Korean HTML ingredient accordions
// retrieved 2027-01-01T17:48Z. Full ordered declarations match the saved
// verified hashes exactly. No active or archived record is rewritten here.
test("TIRTIR six exact SKUs parse complete separate ingredient accordions without clearing hard holds", () => {
  const cases = [
  {
    "id": "listed:23950c7ee5affa8c72eb1875",
    "sku": "2030",
    "name": "티르티르 비타 글루타치온 3X 크림",
    "sales": "비타 글루타치온 3X 크림",
    "volume": "50ml",
    "category": "moisturizer",
    "url": "https://tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%81%AC%EB%A6%BC/2030/category/203/display/1/",
    "manufacturer": "(주)코스메카코리아",
    "ingredients": [
      "정제수",
      "부틸렌글라이콜",
      "글리세린",
      "1,2-헥산다이올",
      "나이아신아마이드",
      "스쿠알란",
      "비닐다이메티콘",
      "세테아릴알코올",
      "피토스테롤",
      "다이메티콘",
      "프로판다이올",
      "아라키딜알코올",
      "암모늄아크릴로일다이메틸타우레이트/베헤네스-25메타크라일레이트크로스폴리머",
      "암모늄아크릴로일다이메틸타우레이트/브이피코폴리머",
      "소듐아크릴레이트크로스폴리머-2",
      "다이메티콘/비닐다이메티콘크로스폴리머",
      "스테아릭애씨드",
      "베헤닐알코올",
      "세테아릴글루코사이드",
      "아라키딜글루코사이드",
      "하이드로제네이티드레시틴",
      "향료",
      "잔탄검",
      "에틸헥실글리세린",
      "아데노신",
      "다이프로필렌글라이콜",
      "세라마이드엔피",
      "다이소듐이디티에이",
      "하이드롤라이즈드치자추출물",
      "하이드롤라이즈드맥아추출물",
      "하이드롤라이즈드삼색제비꽃추출물",
      "엑토인",
      "락토바실러스발효용해물",
      "콜라겐수",
      "칸디다 봄비콜라/글루코오스/메틸레이프씨데이트발효물",
      "실리카",
      "소듐하이알루로네이트",
      "하이알루로닉애씨드",
      "하이드롤라이즈드하이알루로닉애씨드",
      "판테놀",
      "폴리글리세릴-10라우레이트",
      "포스파티딜콜린",
      "아스코빅애씨드(13501ppb)",
      "세틸에틸헥사노에이트",
      "글루타티온(2000ppb)",
      "카프릴릭/카프릭트라이글리세라이드",
      "3-O-에틸아스코빅애씨드",
      "알부틴",
      "아스코빌글루코사이드",
      "비사보롤",
      "소듐아스코빌포스페이트",
      "에틸헥실팔미테이트",
      "에틸헥실스테아레이트",
      "하이드로제네이티드올리브오일불검화물",
      "돌콩오일",
      "돌콩스테롤",
      "시어버터",
      "헥실라우레이트",
      "솔비탄올리베이트",
      "해바라기씨오일",
      "피리독신",
      "레스베라트롤",
      "티아민에이치씨엘",
      "아보카도오일",
      "하이드롤라이즈드콜라겐",
      "폴리글리세릴-10다이아이소스테아레이트",
      "토코페롤",
      "하이드롤라이즈드소듐하이알루로네이트",
      "하이드록시프로필트라이모늄하이알루로네이트",
      "포타슘하이알루로네이트",
      "소듐하이알루로네이트크로스폴리머",
      "아세틸헥사펩타이드-8",
      "알란토인",
      "카퍼트라이펩타이드-1",
      "다이펩타이드다이아미노부티로일벤질아마이드다이아세테이트",
      "헥사펩타이드-9",
      "메나다이온",
      "노나펩타이드-1",
      "팔미토일헥사펩타이드-12",
      "팔미토일펜타펩타이드-4",
      "팔미토일테트라펩타이드-7",
      "팔미토일트라이펩타이드-1",
      "팔미토일트라이펩타이드-5",
      "펜타펩타이드-3",
      "트라이펩타이드-1",
      "아스코빌팔미테이트",
      "하이드로제네이티드팜글리세라이즈시트레이트",
      "펜틸렌글라이콜",
      "베타-시토스테롤",
      "바이오플라보노이드",
      "바이오틴",
      "카르니틴",
      "폴릭애씨드",
      "나이아신",
      "리보플라빈",
      "소듐레티노일하이알루로네이트",
      "토코페릴아세테이트",
      "징크하이드롤라이즈드하이알루로네이트",
      "소듐아세틸레이티드하이알루로네이트",
      "다이메틸실란올하이알루로네이트",
      "소듐벤조에이트",
      "아스코빌프로필하이알루로네이트",
      "아스코빌프로필하이드롤라이즈드하이알루로네이트"
    ],
    "expectedHash": "ac05dfe24acec78cfb1426ff49cee08a0e0f1636cccbe9608818b9cc6b7a604d"
  },
  {
    "id": "listed:302aedba03a115ed2b23d617",
    "sku": "1998",
    "name": "티르티르 하이드로 부스트 엔자임 파우더 워시",
    "sales": "하이드로 부스트 엔자임 파우더 워시",
    "volume": "75g",
    "category": "cleanser",
    "url": "https://www.tirtir.co.kr/product/%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%B6%80%EC%8A%A4%ED%8A%B8-%EC%97%94%EC%9E%90%EC%9E%84-%ED%8C%8C%EC%9A%B0%EB%8D%94-%EC%9B%8C%EC%8B%9C/1998/category/204/display/1/",
    "manufacturer": "한국콜마(주)",
    "ingredients": [
      "옥수수전분",
      "포타슘미리스테이트",
      "소듐코코일글라이시네이트",
      "쌀추출물",
      "만니톨",
      "파파인",
      "알란토인",
      "다이포타슘글리시리제이트",
      "브로멜라인",
      "글루코노락톤",
      "녹두가루",
      "정제수",
      "락토바실러스발효용해물",
      "락토코쿠스발효용해물",
      "비피다발효여과물",
      "비피다발효용해물",
      "효모발효여과물",
      "1,2-헥산다이올",
      "프로테아제"
    ],
    "expectedHash": "923d8ee8d48ef3c60352a6a2132f4da1a5f73a3f0c2ba05aaed0c2373a754223"
  },
  {
    "id": "listed:87509a2bbe515c1afc5ec6f1",
    "sku": "2094",
    "name": "티르티르 포렉셀 세범 컨트롤 머드 폼",
    "sales": "포렉셀 세범 컨트롤 머드 폼",
    "volume": "150ml",
    "category": "cleanser",
    "url": "https://www.tirtir.co.kr/product/%ED%8F%AC%EB%A0%89%EC%85%80-%EC%84%B8%EB%B2%94-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%EB%A8%B8%EB%93%9C-%ED%8F%BC/2094/category/204/display/1/",
    "manufacturer": "(주)나우코스",
    "ingredients": [
      "정제수",
      "글리세린",
      "팔미틱애씨드",
      "스테아릭애씨드",
      "카올린",
      "라우릭애씨드",
      "미리스틱애씨드",
      "벤토나이트",
      "소듐메틸코코일타우레이트",
      "포타슘하이드록사이드",
      "글리세릴스테아레이트",
      "솔비탄올리베이트",
      "하이드록시프로필스타치포스페이트",
      "라우릴베타인",
      "부틸렌글라이콜",
      "다이프로필렌글라이콜",
      "규조토",
      "소듐클로라이드",
      "하이드록시아세토페논",
      "적색산화철",
      "티타늄디옥사이드",
      "카프릴릴글라이콜",
      "황색산화철",
      "헥토라이트",
      "소듐파이테이트",
      "니코틴아마이드아데닌다이뉴클레오타이드",
      "니코틴아마이드모노뉴클레오타이드",
      "마니쿠아강클레이",
      "1,2-헥산다이올",
      "흰버드나무껍질추출물",
      "시트릭애씨드",
      "히비스커스꽃추출물",
      "가지열매추출물",
      "말릭애씨드",
      "타타릭애씨드",
      "커먼자스민추출물",
      "글라이콜릭애씨드",
      "다이포타슘글리시리제이트",
      "락틱애씨드",
      "소듐하이알루로네이트",
      "에틸헥실글리세린",
      "베타-글루칸",
      "레스베라트롤",
      "모과추출물",
      "포타슘하이알루로네이트",
      "석류추출물",
      "하이드록시프로필트라이모늄하이알루로네이트",
      "하이드롤라이즈드소듐하이알루로네이트",
      "하이드롤라이즈드하이알루로닉애씨드",
      "산수유열매추출물",
      "하이알루로닉애씨드",
      "사과추출물",
      "매실추출물",
      "펜틸렌글라이콜",
      "소듐하이알루로네이트크로스폴리머",
      "소듐아세틸레이티드하이알루로네이트"
    ],
    "expectedHash": "eb240fb86d539656bb5d78a4daa3a2bab82153b024437f6eb08c3412e7a4e6fa"
  },
  {
    "id": "listed:e972964b67202a31dd74ff30",
    "sku": "1841",
    "name": "티르티르 밀크 크리미 폼 클렌저",
    "sales": "밀크 크리미 폼 클렌저",
    "volume": "90g",
    "category": "cleanser",
    "url": "https://www.tirtir.co.kr/product/%EB%B0%80%ED%81%AC-%ED%81%AC%EB%A6%AC%EB%AF%B8-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80/1841/category/204/display/1/",
    "manufacturer": "한국콜마(주)",
    "ingredients": [
      "글리세린",
      "정제수",
      "셀룰로오스",
      "소듐코코일글라이시네이트",
      "소듐라우로일글루타메이트",
      "카올린",
      "다이소듐코코암포다이아세테이트",
      "1,2-헥산다이올",
      "실리카",
      "라우릴베타인",
      "소듐클로라이드",
      "코코-글루코사이드",
      "폴리쿼터늄-22",
      "소듐메틸코코일타우레이트",
      "향료",
      "에틸헥실글리세린",
      "하이드록시아세토페논",
      "소듐라우릴글라이콜카복실레이트",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "시트릭애씨드",
      "폴리글리세린-3",
      "부틸렌글라이콜",
      "황련뿌리추출물",
      "맥아추출물",
      "피피지-10솔비톨",
      "헥실렌글라이콜",
      "베타-글루칸",
      "락토바실러스/우유발효여과물(10.001ppm)",
      "베타인",
      "우유단백질추출물(0.1ppm)",
      "캐모마일꽃추출물",
      "버지니아풍년화추출물",
      "락토바실러스발효물",
      "락틱애씨드",
      "숯가루",
      "카보머",
      "하이드록시프로필스타치포스페이트",
      "사라수씨버터",
      "쿠푸아수씨버터",
      "야자씨버터",
      "바실러스발효물",
      "쌀추출물",
      "귀리가루추출물",
      "콩추출물",
      "마이크로코쿠스용해물",
      "토코페롤",
      "락토바이오닉애씨드"
    ],
    "expectedHash": "bc225aad641d491123efcd03cd7d108c8cadc77a4a4b840edc9430afd4c7725f"
  },
  {
    "id": "listed:ed135ebf4001a0c2321dc758",
    "sku": "2029",
    "name": "티르티르 비타 글루타치온 3X 토너",
    "sales": "비타 글루타치온 3X 토너",
    "volume": "150ml",
    "category": "toner",
    "url": "https://tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%86%A0%EB%84%88/2029/category/203/display/1/",
    "manufacturer": "(주)코스메카코리아",
    "ingredients": [
      "정제수",
      "부틸렌글라이콜",
      "프로판다이올",
      "나이아신아마이드",
      "카프릴릭/카프릭트라이글리세라이드",
      "1,2-헥산다이올",
      "글리세린",
      "하이드록시아세토페논",
      "알지닌",
      "카보머",
      "글리세레스-25피씨에이아이소스테아레이트",
      "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머",
      "다이에톡시에틸석시네이트",
      "에틸헥실글리세린",
      "아데노신",
      "다이소듐이디티에이",
      "향료",
      "하이드롤라이즈드치자추출물",
      "하이드롤라이즈드맥아추출물",
      "하이드롤라이즈드삼색제비꽃추출물",
      "유비퀴논",
      "소듐하이알루로네이트",
      "하이알루로닉애씨드",
      "하이드롤라이즈드하이알루로닉애씨드",
      "락토바실러스발효용해물",
      "판테놀",
      "다이프로필렌글라이콜",
      "하이드로제네이티드레시틴",
      "폴리글리세릴-10올리에이트",
      "아시아티코사이드",
      "마데카식애씨드",
      "아스코빅애씨드(196ppb)",
      "3-O-에틸아스코빅애씨드",
      "알부틴",
      "아스코빌글루코사이드",
      "아시아틱애씨드",
      "비사보롤",
      "피리독신",
      "소듐아스코빌포스페이트",
      "티아민에이치씨엘",
      "세틸에틸헥사노에이트",
      "돌콩오일",
      "돌콩스테롤",
      "글루타티온(30ppb)",
      "하이드롤라이즈드소듐하이알루로네이트",
      "하이드록시프로필트라이모늄하이알루로네이트",
      "포타슘하이알루로네이트",
      "소듐하이알루로네이트크로스폴리머",
      "헥실라우레이트",
      "아보카도오일",
      "에틸헥실팔미테이트",
      "에틸헥실스테아레이트",
      "하이드로제네이티드올리브오일불검화물",
      "폴리글리세릴-10다이아이소스테아레이트",
      "시어버터",
      "세테아릴알코올",
      "솔비탄올리베이트",
      "펜틸렌글라이콜",
      "아세틸헥사펩타이드-8",
      "바이오플라보노이드",
      "바이오틴",
      "카르니틴",
      "병풀추출물",
      "카퍼트라이펩타이드-1",
      "다이펩타이드다이아미노부티로일벤질아마이드다이아세테이트",
      "폴릭애씨드",
      "헥사펩타이드-9",
      "메나다이온",
      "나이아신",
      "노나펩타이드-1",
      "팔미토일헥사펩타이드-12",
      "팔미토일펜타펩타이드-4",
      "팔미토일테트라펩타이드-7",
      "팔미토일트라이펩타이드-1",
      "팔미토일트라이펩타이드-5",
      "펜타펩타이드-3",
      "리보플라빈",
      "소듐레티노일하이알루로네이트",
      "토코페릴아세테이트",
      "트라이펩타이드-1",
      "징크하이드롤라이즈드하이알루로네이트",
      "토코페롤",
      "소듐아세틸레이티드하이알루로네이트",
      "아스코빌팔미테이트",
      "하이드로제네이티드팜글리세라이즈시트레이트",
      "다이메틸실란올하이알루로네이트",
      "소듐벤조에이트",
      "아스코빌프로필하이알루로네이트",
      "아스코빌프로필하이드롤라이즈드하이알루로네이트",
      "리날룰",
      "리모넨"
    ],
    "expectedHash": "9a2d3a0a6d7e6a5a3789c0bf2737b4d08008cd2cd5b26dce6cdcf275e0cc68fc"
  },
  {
    "id": "listed:ef724275c097013ff9dd05af",
    "sku": "2032",
    "name": "티르티르 비타 글루타치온 3X 오일 투 폼",
    "sales": "비타 글루타치온 3X 클렌징 오일 투 폼",
    "volume": "190ml",
    "category": "cleanser",
    "url": "https://www.tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-%ED%88%AC-%ED%8F%BC/2032/category/204/display/1/",
    "manufacturer": "(주)에코먼트",
    "ingredients": [
      "정제수",
      "코코-베타인",
      "데실글루코사이드",
      "글리세린",
      "올리브오일",
      "1,2-헥산다이올",
      "폴리글리세릴-4카프레이트",
      "소듐클로라이드",
      "소듐하이드록사이드",
      "시트릭애씨드",
      "향료",
      "부틸렌글라이콜",
      "인도멀구슬나무잎추출물",
      "인도멀구슬나무꽃추출물",
      "울금뿌리추출물",
      "소듐파이테이트",
      "홀리바질잎추출물",
      "호호바씨오일",
      "해바라기씨오일",
      "포도씨오일",
      "토마토씨오일",
      "코코넛야자오일",
      "잉카피넛씨오일",
      "유자껍질오일",
      "아스코빅애씨드",
      "아보카도오일",
      "아르간커넬오일",
      "호동씨오일",
      "스쿠알란",
      "삼씨오일",
      "비타민나무열매오일",
      "브로콜리씨오일",
      "보검선인장씨오일",
      "로즈힙열매오일",
      "동백나무씨오일",
      "달맞이꽃오일",
      "녹차씨오일",
      "글루코노락톤",
      "3-O-에틸아스코빅애씨드",
      "비타민나무열매추출물",
      "카프릴릭/카프릭트라이글리세라이드",
      "참산호말추출물",
      "매듭풀추출물",
      "레드신코나나무껍질추출물",
      "병풀추출물",
      "글루타티온",
      "마누카잎추출물",
      "하이드로제네이티드레시틴",
      "폴리글리세릴-10스테아레이트",
      "로즈마리잎추출물",
      "리날룰"
    ],
    "expectedHash": "cf6fd9bf0d8bed0919f1935a33e06370a4e4ea73a15c2afa292608ac1767a86c"
  }
];
  const row=(key,value)=>`<tr><th>${key}</th><td>${value}</td></tr>`;
  const accordion=(full)=>`<div class="accordion_title"><p class="accordion_title_text"><strong>전성분</strong></p><p class="accordion_indicator">+</p></div><div class="accordion_content"><div class="accordion_content_placeholder"></div><div class="accordion_content_text"><br>${full}<br></div></div>`;
  for (const r of cases) {
    const product={id:r.id,name:r.name,brand:"티르티르",sourceProductId:r.sku,category:r.category,volume:r.volume,officialUrl:r.url};
    const full=r.ingredients.join(", ");
    const canonical="https://tirtir.co.kr"+new URL(r.url).pathname.replace(/category\/\d+\/display\/1\/$/u,"");
    const html=`<meta property="og:url" content="${canonical}"><table>${row("상품명",r.sales)}${row("제품명",r.name)}${row("용량 및 중량",r.volume)}${row("제조국","대한민국")}${row("책임판매업자 및 제조자","(주)티르티르 / "+r.manufacturer)}</table><div id="info_accordion">${accordion(full)}<div class="accordion_title"><p class="accordion_title_text">사용할 때 주의사항</p></div><div class="accordion_content"><div class="accordion_content_text">주의사항</div></div></div>`;
    const exact=analyzeOfficialFormula(html,product);
    assert.equal(exact.status,"formula_analysis_ready_for_review");
    assert.deepEqual(exact.ingredients,r.ingredients);
    assert.equal(exact.hash,r.expectedHash);
    assert.equal(exact.observedIngredientHash,r.expectedHash);
    for(const bad of [
      {...product,id:"listed:unrelated"}, {...product,sourceProductId:"999"}, {...product,officialUrl:"https://example.com/"},
      {...product,category:"serum"}, {...product,volume:"5ml"}, {...product,name:"다른 제품"}
    ]) assert.equal(analyzeOfficialFormula(html,bad).ingredients,undefined);
    for(const bad of [
      html.replace(canonical,canonical.replace("/"+r.sku+"/","/999/")),
      html.replace(row("제품명",r.name),row("제품명","다른 제품")),
      html.replace(row("용량 및 중량",r.volume),row("용량 및 중량","5ml")),
      html.replace("대한민국","해외"),html.replace(r.manufacturer,"다른 제조사"),
      html.replace(full,"주요성분 정제수"),html.replace(full,full+"<img src='missing.jpg'>"),
      html.replace("id=\"info_accordion\"","id=\"different\"")
    ]) assert.equal(analyzeOfficialFormula(bad,product).ingredients,undefined);
    const different=["다른성분",...r.ingredients.slice(1)].join(", ");
    assert.equal(analyzeOfficialFormula(html+`<table>${row("전성분",different)}</table>`,product).failureReason,"ingredient_declarations_conflicting");
    assert.equal(analyzeOfficialFormula(html.replace(accordion(full),accordion(full)+accordion(different)),product).failureReason,"ingredient_declarations_conflicting");
    assert.equal(safetyReason(analyzeOfficialFormula(html.replace(full,different),product),{ingredients:r.ingredients}),"formula_hash_changed");
    const prior={status:"full_formula_or_identity_unconfirmed",failureReason:"identity_fields_conflicting",
      name:r.name,volume:r.volume,officialUrl:r.url,attemptedAt:"2027-01-01T17:39:17.772Z"};
    const saved={name:r.name,volume:r.volume,category:r.category,sourceUrl:r.url,checkedAt:"2026-12-22T02:54:15Z",ingredients:r.ingredients};
    const held=retainHardHold(prior,exact,{name:r.name,volume:r.volume,officialUrl:r.url},"2027-01-01T17:48:00Z",saved);
    assert.equal(held.failureReason,"identity_fields_conflicting");
    assert.equal(held.ingredients,undefined);
    assert.equal(held.lastAttemptEvidence.verifiedCandidateHash,r.expectedHash);
  }
});

// Actual Korean 50ml source layout (2027-01-01T17:48Z): 29+15 rows,
// not the first row alone. Preserve the reviewed 44-ingredient exact hash.
test("Ultra V exact 1000000043 reads both adjacent statutory rows and keeps changes held", () => {
  const ingredients = ["정제수", "글리세린", "사이클로펜타실록세인", "부틸렌글라이콜", "다이메티콘", "알부틴", "사이클로헥사실록세인", "에탄올", "피이지/피피지-19/19다이메티콘", "다이메티콘/비닐다이메티콘크로스폴리머", "페녹시에탄올", "다이포타슘글리시리제이트", "메틸파라벤", "베타인", "병풀추출물", "소듐메타바이설파이트", "글리세릴아크릴레이트/아크릴릭애씨드코폴리머", "향료", "다이소듐이디티에이", "프로필렌글라이콜", "부테스-3", "바이오사카라이드검-1", "1,2-헥산다이올", "카바카바잎/뿌리/줄기추출물", "베타-글루칸", "소듐벤조트라이아졸릴부틸페놀설포네이트", "소듐하이알루로네이트", "카프릴릴글라이콜", "트리스(테트라메틸하이드록시피페리딘올)시트레이트", "진흙버섯추출물", "감초뿌리추출물", "토코페롤", "트라이부틸시트레이트", "프로필파라벤", "카퍼트라이펩타이드-1", "피이지-40하이드로제네이티드캐스터오일", "피피지-26-부테스-26", "에틸헥실글리세린", "하이드로제네이티드레시틴", "소듐포스페이트", "팔미토일테트라펩타이드-7", "아세틸헥사펩타이드-8", "팔미토일트라이펩타이드-1", "에스에이치-올리고펩타이드-1(0.01ppm)"];
  const product={id:"listed:ad2c21b50aca72b095d2b402",brand:"울트라브이",name:"울트라브이 리뉴덤 플러스 50ml",category:"moisturizer",volume:"50ml",sourceProductId:"1000000043",officialUrl:"https://ultravcosmetic.com/goods/goods_view.php?goodsNo=1000000043"};
  const first=ingredients.slice(0,29).join(", "),second=ingredients.slice(29).join(", ");
  const row=(label,value)=>`<th>${label}</th><td>${value}</td>`;
  const fullRow=(label,value)=>`<tr><th>${label}</th><td colspan="3">${value}</td></tr>`;
  const html=`<link rel="canonical" href="https://uvdrk.co.kr/goods/goods_view.php?goodsNo=1000000043"><div class="item_detail_tit"><h3>리뉴덤 플러스 50ml</h3></div><table class="left_table_type"><tr>${row("용량 및 중량","50ml")}${row("제품 주요 사양","모든 피부타입")}</tr><tr>${row("제조업자 및 제조판매업자","제조업자:(주)뉴앤뉴 / 제조판매업자:(주)유브이디알케이")}${row("제조국","대한민국")}</tr>${fullRow("전성분",first)}${fullRow("",second)}</table>`;
  const exact=analyzeOfficialFormula(html,product);
  assert.equal(exact.status,"formula_analysis_ready_for_review");
  assert.deepEqual(exact.ingredients,ingredients);
  assert.equal(exact.hash,"ebd80365407cd5bf78555cb37cc82184d7a7e313f4fea4bb896ae7daa9eb4987");
  for(const bad of [html.replace(fullRow("",second),""),html.replace(second,second.split(", ").slice(1).join(", ")),
    html.replace("goodsNo=1000000043","goodsNo=1000000044"),html.replace("리뉴덤 플러스 50ml</h3>","리뉴덤 플러스 30ml</h3>"),
    html.replace(row("용량 및 중량","50ml"),row("용량 및 중량","30ml")),html.replace(second,second+"<img src='formula.jpg'>"),
    html.replace(fullRow("",second),fullRow("공개 주요 성분",second))
  ]) assert.equal(analyzeOfficialFormula(bad,product).ingredients,undefined);
  for(const wrong of [{...product,id:"listed:other"},{...product,sourceProductId:"1000000044"},{...product,officialUrl:"https://example.com"},{...product,volume:"30ml"},{...product,category:"serum"}])
    assert.equal(analyzeOfficialFormula(html,wrong).ingredients,undefined);
  const changed=analyzeOfficialFormula(html.replace(second,second.replace(ingredients[29],"다른성분")),product);
  assert.equal(safetyReason(changed,{ingredients}),"formula_hash_changed");
  assert.equal(analyzeOfficialFormula(html+`<table>${fullRow("전성분",ingredients.join(", "))}</table>`,product).failureReason,"ingredient_declarations_conflicting");
  const saved={name:product.name,volume:product.volume,category:product.category,sourceUrl:product.officialUrl,checkedAt:"2026-12-16T08:42:00Z",ingredients};
  const prior={status:"full_formula_or_identity_unconfirmed",failureReason:"formula_hash_changed",name:product.name,volume:product.volume,officialUrl:product.officialUrl,attemptedAt:"2027-01-01T17:39:17.772Z"};
  const held=retainHardHold(prior,exact,{name:product.name,volume:product.volume,officialUrl:product.officialUrl},"2027-01-01T17:48:00Z",saved);
  assert.equal(held.failureReason,"formula_hash_changed");assert.equal(held.ingredients,undefined);
  assert.equal(held.lastAttemptEvidence.verifiedCandidateHash,exact.hash);
});

test("exact Kopher domestic statutory one-cell disclosures resolve four SKU identities without accepting conflicting evidence", async () => {
  const sources = JSON.parse(await readFile("src/data/listedFormulaSources.json", "utf8"));
  const saved = JSON.parse(await readFile("scripts/fixtures/exact-reviewed-formula-declarations.json", "utf8")).products;
  const cases = [
    ["448902b325999e9466252262", "코페르 글로우 케어 B3 토너", "200mL", "200mL / 6.76 FL. OZ.", "용량 및 중량"],
    ["a6d543b36c3f02cd26ae2f41", "코페르 루미너스 듀이 세럼", "29g", "29g / 1.02 oz.", "용량 및 중량"],
    ["af79771b62531b11cf43fa2f", "코페르 큐리페어 밸런스 에멀전", "200mL", "200mL / 6.76 FL. OZ.", "용량 및 중량"],
    ["f43f0f24c13dc2fd3def5313", "코페르 큐리페어 하이드레이팅 클렌징 밀크", "200mL", "200 mL / 6.76 fl. oz.", "용량 또는 중량"],
  ];
  const row = (k,v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
  for (const [suffix, name, metric, dual, sizeLabel] of cases) {
    const id = "listed:" + suffix, product = {id, ...sources[id]};
    const canonical = product.officialUrl.replace(/category\/\d+\/display\/1\/$/u, "");
    assert.equal(saved[id].sourceUrl,product.officialUrl,id);
    assert.equal(saved[id].volume,product.volume,id);
    assert.equal(formulaHash(saved[id].ingredients),saved[id].ingredientHash,id);
    const declaration = saved[id].ingredients.join(", ");
    const ingredients = `<tr><td colspan="2" class="kp-ing"><h3>전성분</h3><p>${declaration}</p></td></tr>`;
    const page = `<meta property="og:url" content="${canonical}"><table>${row("용량",metric)}${row("핵심성분","판테놀, 글리세린")}</table><table>${row("제품명",name)}${row(sizeLabel,dual)}${row("화장품책임판매업자","(주)베스트이노베이션")}${ingredients}</table>`;
    const parsed = analyzeOfficialFormula(page, product);
    assert.equal(parsed.status,"formula_analysis_ready_for_review",id);
    assert.deepEqual(parsed.ingredients,saved[id].ingredients,id);
    assert.equal(parsed.hash,formulaHash(saved[id].ingredients));
    for (const bad of [
      page.replace(canonical,canonical.replace(/\/\d+\/$/u,"/999/")),
      page.replace(name,"다른 상품"),
      page.replace(dual,"400mL / 13.5 FL. OZ."),
      page.replace("(주)베스트이노베이션","다른 책임판매업자"),
      page.replace(ingredients,""),
      page.replace(ingredients,ingredients+ingredients),
      page.replace(ingredients,ingredients+row("전성분",saved[id].ingredients.slice().reverse().join(", "))),
      page.replace("<h3>전성분</h3>","<h3>주요성분</h3>"),
    ]) assert.notEqual(analyzeOfficialFormula(bad,product).status,"formula_analysis_ready_for_review",id);
    assert.notEqual(analyzeOfficialFormula(page,{...product,sourceProductId:"999"}).status,"formula_analysis_ready_for_review");
    const changed = analyzeOfficialFormula(page.replace(declaration,saved[id].ingredients.slice().reverse().join(", ")),product);
    assert.equal(changed.status,"formula_analysis_ready_for_review");
    assert.equal(safetyReason(changed,saved[id]),"formula_hash_changed");
  }
});


test("exact Korean Nature Republic Root Barrier three popup declarations, with strict identity and conflict guards", async () => {
  const sources = JSON.parse(await readFile("src/data/listedFormulaSources.json", "utf8"));
  const saved = JSON.parse(await readFile("scripts/fixtures/exact-reviewed-formula-declarations.json", "utf8")).products;
  const cases = [
    ["listed:c5fbfbab9ee2b2819a452f7d", "루트베리어 하이드로 토너", "용량/사이즈", "b"],
    ["listed:26dcabf5db4dd8d196f5c1a5", "루트베리어 리페어 세럼", "용량 또는 중량", "p"],
    ["listed:362e13595101911d2e2eb6e0", "루트베리어 컴포트 크림", "용량/사이즈", "b"],
  ];
  const row = (key,value) => `<tr><th><p>${key}</p></th><td><p>${value}</p></td></tr>`;
  for (const [id,name,sizeLabel,tag] of cases) {
    const product={id,...sources[id]}, formula=saved[id];
    assert.equal(formula.sourceUrl,product.officialUrl,id);
    assert.equal(formula.volume,product.volume,id);
    assert.equal(formulaHash(formula.ingredients),formula.ingredientHash,id);
    const title=product.sourceProductId==="15350"?"[NEW] "+name:name;
    const full=formula.ingredients.join(",");
    const popup=`<div class="popup-window popup-product-compose"><div class="popup-content"><p class="title">${title}</p><div class="product-compose"><${tag}>${full}</${tag}></div></div></div>`;
    const button='<a href="javascript:void(0)" onclick="NR.openPop(\'.popup-product-compose\')">전성분 상세보기</a>';
    const page=`<meta property="og:url" content="${product.officialUrl}"><meta property="og:title" content="${title}">
      <table class="product-table">${row("용량/사이즈",product.volume)}</table>
      <div class="product-detail-noticeinfo"><table class="deliverinfo-table">
      ${row("상품명",name)}${row("제조국","한국")}${row("화장품제조업자","코스맥스")}${row("화장품책임판매업자","네이처리퍼블릭")}
      ${row(sizeLabel,product.volume)}${row("전성분",button)}</table></div>${popup}`;
    const parsed=analyzeOfficialFormula(page,product);
    assert.equal(parsed.status,"formula_analysis_ready_for_review",id);
    assert.deepEqual(parsed.ingredients,formula.ingredients,id);
    assert.equal(parsed.hash,formulaHash(formula.ingredients));
    const reversed=formula.ingredients.slice().reverse().join(",");
    for(const bad of [
      page.replace(product.officialUrl,product.officialUrl.replace(/no=\d+/u,"no=999")),
      page.replace(row("상품명",name),row("상품명","다른 제품")),
      page.replace(row(sizeLabel,product.volume),row(sizeLabel,"900ml")),
      page.replace(row("제조국","한국"),row("제조국","일본")),
      page.replace(row("화장품책임판매업자","네이처리퍼블릭"),row("화장품책임판매업자","다른 판매업자")),
      page.replace(button,"전성분 상세보기"),
      page.replace(popup,""),
      page.replace(popup,popup+popup),
      page.replace('<p class="title">'+title,'<p class="title">다른 제품'),
      page.replace(full,"주요성분, 정제수, 글리세린"),
      page+ "<table>"+row("용량","900ml")+"</table>",
      page+ "<table>"+row("전성분",reversed)+"</table>",
    ]) assert.notEqual(analyzeOfficialFormula(bad,product).status,"formula_analysis_ready_for_review",id);
    assert.notEqual(analyzeOfficialFormula(page,{...product,sourceProductId:"999"}).status,"formula_analysis_ready_for_review",id);
    const changed=analyzeOfficialFormula(page.replace(full,reversed),product);
    assert.equal(changed.status,"formula_analysis_ready_for_review");
    assert.equal(safetyReason(changed,formula),"formula_hash_changed");
  }
});
