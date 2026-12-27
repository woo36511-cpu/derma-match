import test from "node:test";
import assert from "node:assert/strict";
import { readRoundLabFormula, watchRoundLab } from "./watch-roundlab-catalog.mjs";
import { declarationEvidence, formulaHash } from "./formula-review-safety.mjs";

const list = '<a href="/product/독도-토너-200ml/22/">독도 토너 200ml</a>';
const formula = ingredients => `<table><tr><th>제품명</th><td>독도 토너</td></tr><tr><th>내용물의 용량 또는 중량</th><td>200 ml</td></tr><tr><th>전성분</th><td>${ingredients}</td></tr></table>`;
const initial = "정제수, 글리세린, 판테놀, 베타인, 알란토인";
const options = body => ({
  sources: ["https://roundlab.co.kr/list"],
  fetcher: async url => new Response(url.pathname === "/list" ? list : body),
});
test("only an exact official name and size with a labeled full list is captured", () => {
  const product = { name: "라운드랩 독도 토너", volume: "200ml" };
  assert.ok(readRoundLabFormula(formula(initial), product));
  assert.equal(readRoundLabFormula(formula(initial), { ...product, volume: "500ml" }), null);
  assert.equal(readRoundLabFormula(formula("상세페이지 참조"), product), null);
  assert.equal(readRoundLabFormula(formula(initial).replace("전성분", "주요 성분"), product), null);
});
test("new listings, changed formula and missing formula do not erase recorded versions", async () => {
  const first = await watchRoundLab(options(formula(initial)));
  const key = "lookup:roundlab:22";
  assert.equal(first.products[key].versions.length, 1);
  const same = await watchRoundLab({ ...options(formula(initial)), previous: first });
  assert.deepEqual(same.events, []);
  const changed = await watchRoundLab({ ...options(formula(initial.replace("베타인", "프로판다이올"))), previous: same });
  assert.deepEqual(changed.events, [{ id: key, type: "formula_changed" }]);
  const missing = await watchRoundLab({ ...options("<p>성분표 이미지</p>"), previous: changed });
  assert.equal(missing.products[key].state, "needs_review");
  assert.equal(missing.products[key].versions.length, 2);
  await assert.rejects(watchRoundLab({ ...options(""), fetcher: async () => new Response("", { status: 503 }), previous: missing }));
});


test("official detail image changes are tracked without treating them as verified ingredients", async () => {
  const image = n => `<img src="https://gi.esmplus.com/roundlab/DOKDO/DC150/detail-${n}.jpg">
    <img src="https://gi.esmplus.com/roundlab/etc/guide.jpg"><img src="https://example.org/detail.jpg">`;
  const first = await watchRoundLab(options(image(1)));
  const after = await watchRoundLab({ ...options(image(2)), previous: first });
  const product = after.products["lookup:roundlab:22"];
  assert.equal(product.state, "needs_review");
  assert.equal(product.versions.length, 0);
  assert.equal(product.detailImages.length, 1);
  assert.deepEqual(after.events, [{ id: "lookup:roundlab:22", type: "detail_images_changed" }]);
});

// An unspaced official separator before a locant is not part of the locant.
test("unspaced ingredient delimiters preserve numeric locants and parenthesized amounts", () => {
  const product = { name: "라운드랩 독도 토너", volume: "200ml" };
  const ingredients = ["정제수", "나이아신아마이드", "1,2-헥산다이올", "토마토수(9,400PPM)", "2,3-부탄다이올", "판테놀"];
  const raw = ingredients.join(",");
  assert.deepEqual(readRoundLabFormula(formula(raw), product)?.ingredients, ingredients);
  assert.deepEqual(declarationEvidence(new Map([["전성분", new Set([raw])]])), { declarationState: "single", observedIngredientHash: formulaHash(ingredients) });
  const altered = raw.replace("판테놀", "알란토인");
  assert.equal(declarationEvidence(new Map([["전성분", new Set([raw, altered])]])).declarationState, "conflicting");
  assert.equal(readRoundLabFormula(formula(raw), { ...product, volume: "500ml" }), null);
  assert.equal(readRoundLabFormula(formula(raw.replace("토마토수(9,400PPM)", "주요성분")), product), null);
  // A comma between directly adjacent digits remains a numeric comma; ambiguous boundaries are not guessed.
  assert.equal(readRoundLabFormula(formula(raw.replace("토마토수(9,400PPM)", "폴리쿼터늄-7")), product)?.ingredients?.length === ingredients.length, false);
});
