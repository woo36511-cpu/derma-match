import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { analyzeOfficialFormula } from "./review-official-catalog-formulas.mjs";
import { formulaHash } from "./formula-review-safety.mjs";

test("retains exact AVCA disclosures through absent fields while blocking changes and archive-only recovery", async () => {
  const dir = await mkdtemp(join(tmpdir(), "retailer-formula-recheck-"));
  try {
    const ids = ["237", "238", "294", "298", "299", "301"].map(sku => `lookup:avca:${sku}`);
    const saved = JSON.parse(await readFile("src/data/verifiedRoutineFormulas.json", "utf8"));
    const catalogSource = JSON.parse(await readFile("src/data/routineLookupExpansion.json", "utf8"));
    const products = catalogSource.products.filter(product => ids.includes(product.id));
    const active = Object.fromEntries(ids.map(id => [id, saved[id]]));
    const reviews = Object.fromEntries(products.map(({ id, name, volume, officialUrl }) => [id, {
      name, volume, officialUrl,
      attemptedAt: "2026-12-07T00:00:00Z",
      status: "full_formula_or_identity_unconfirmed",
      failureReason: "identity_fields_missing_or_unparseable",
      declarationState: "absent",
      formulaChanged: false,
    }]));
    reviews[ids[0]].failureReason = "complete_ingredient_text_missing";
    const output = join(dir, "active.json"), report = join(dir, "report.json");
    const catalog = join(dir, "catalog.json"), archive = join(dir, "archive.json");
    await writeFile(catalog, JSON.stringify({ products }));
    const publish = async (existing, selectedReviews) => {
      await writeFile(output, JSON.stringify(existing));
      await writeFile(report, JSON.stringify({
        scope: "ingredient_signals_pending_product_fit_review", products: selectedReviews,
      }));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, catalog, output],
        { env: { ...process.env, ROUTINE_FORMULA_RECHECK_ARCHIVE: archive } });
      return JSON.parse(await readFile(output, "utf8"));
    };
    assert.deepEqual(await publish(active, reviews), active);
    const [unreadable, conflict, changed, wrongSource, wrongIdentity, wrongFormula] = ids;
    const disputed = {
      ...reviews,
      [unreadable]: { ...reviews[unreadable], declarationState: "unparseable" },
      [conflict]: { ...reviews[conflict], declarationState: "conflicting" },
      [changed]: { ...reviews[changed], formulaChanged: true },
      [wrongIdentity]: { ...reviews[wrongIdentity], failureReason: "identity_fields_mismatch" },
    };
    const invalid = {
      ...active,
      [wrongSource]: { ...active[wrongSource], evidenceUrl: active[unreadable].evidenceUrl },
      [wrongFormula]: { ...active[wrongFormula], ingredients: [...active[wrongFormula].ingredients].reverse() },
    };
    assert.deepEqual(await publish(invalid, disputed), {});
    assert.deepEqual(await publish(active, reviews), {}, "a newer unresolved hold blocks stale reviewed evidence");
    assert.deepEqual(await publish({}, reviews), {}, "an archived formula cannot be activated by retention");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("retains the exact Avene thermal water disclosure through an absent automated declaration", async () => {
  const dir = await mkdtemp(join(tmpdir(), "avene-retailer-formula-recheck-"));
  try {
    const id = "lookup:avene:3282779003131";
    const saved = JSON.parse(await readFile("src/data/verifiedRoutineFormulas.json", "utf8"))[id];
    const catalogSource = JSON.parse(await readFile("src/data/routineLookupExpansion.json", "utf8"));
    const product = catalogSource.products.find(candidate => candidate.id === id);
    assert.ok(product);
    const output = join(dir, "active.json"), report = join(dir, "report.json");
    const catalog = join(dir, "catalog.json"), archive = join(dir, "archive.json");
    await writeFile(output, JSON.stringify({ [id]: saved }));
    await writeFile(catalog, JSON.stringify({ products: [product] }));
    await writeFile(report, JSON.stringify({
      scope: "ingredient_signals_pending_product_fit_review",
      products: { [id]: {
        name: product.name, volume: product.volume, officialUrl: product.officialUrl,
        attemptedAt: "2026-12-07T11:47:41.764Z",
        status: "full_formula_or_identity_unconfirmed",
        failureReason: "identity_fields_missing_or_unparseable",
        declarationState: "absent",
        formulaChanged: false,
      } },
    }));
    execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, catalog, output],
      { env: { ...process.env, ROUTINE_FORMULA_RECHECK_ARCHIVE: archive } });
    assert.deepEqual(JSON.parse(await readFile(output, "utf8"))[id], saved);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("keeps exact Aprilskin public evidence when only the automated identity fields are unreadable", async () => {
  const dir = await mkdtemp(join(tmpdir(), "aprilskin-recheck-"));
  try {
    const id = "lookup:aprilskin:1034";
    const product = { id, name: "에이프릴스킨 당근 진정 세럼", category: "serum", volume: "37ml",
      officialUrl: "https://www.aprilskin.com/product/detail.html?product_no=1034" };
    const previous = { name: product.name, category: product.category, volume: product.volume,
      sourceUrl: product.officialUrl, evidenceUrl: "https://aprilskin.com/product/detail.html?cate_no=28&product_no=1034",
      checkedAt: "2026-12-05T23:43:00Z", hydrationSignal: true,
      ingredients: ["정제수", "글리세린", "부틸렌글라이콜", "1,2-헥산다이올", "나이아신아마이드"] };
    const review = { name: product.name, volume: product.volume, officialUrl: product.officialUrl,
      attemptedAt: "2026-12-06T00:00:24Z", status: "full_formula_or_identity_unconfirmed",
      failureReason: "identity_fields_missing_or_unparseable", formulaChanged: false, declarationState: "absent" };
    const output = join(dir, "active.json"), report = join(dir, "report.json"), catalog = join(dir, "catalog.json");
    await writeFile(catalog, JSON.stringify({ products: [product] }));
    const publish = async (saved, latest) => {
      await writeFile(output, JSON.stringify({ [id]: saved }));
      await writeFile(report, JSON.stringify({ scope: "ingredient_signals_pending_product_fit_review", products: { [id]: latest } }));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, catalog, output],
        { env: { ...process.env, ROUTINE_FORMULA_RECHECK_ARCHIVE: join(dir, "archive.json") } });
      return JSON.parse(await readFile(output, "utf8"))[id];
    };
    assert.deepEqual(await publish(previous, review), previous);
    assert.deepEqual(await publish(previous, { ...review, declarationState: "single", observedIngredientHash: formulaHash(previous.ingredients) }), previous);
    assert.deepEqual(await publish(previous, { ...review, status: "official_source_unavailable" }), previous);
    assert.equal(await publish(previous, { ...review, declarationState: undefined }), undefined);
    await rm(join(dir, "archive.json"), { force: true });
    const row = (k,v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
    const html = `<table>${row("용량","37ml")}${row("전성분",previous.ingredients.join(", "))}${row("전성분","정제수, 글리세린, 판테놀, 베타인, 향료")}</table>`;
    const conflict = analyzeOfficialFormula(html, { ...product, brand: "에이프릴스킨" });
    assert.equal(conflict.failureReason, "ingredient_declarations_conflicting");
    assert.equal(await publish(previous, { ...review, ...conflict }), undefined);
    await rm(join(dir, "archive.json"), { force: true });
    assert.equal(await publish(previous, { ...review, status: "formula_analysis_ready_for_review", ingredients: ["정제수","글리세린","판테놀","베타인","향료"], observedIngredientHash: formulaHash(previous.ingredients) }), undefined);
    await rm(join(dir, "archive.json"), { force: true });
    assert.equal(await publish(previous, { ...review, status: "formula_analysis_ready_for_review", ingredients: ["정제수","글리세린","판테놀","베타인","향료"] }), undefined);
    await rm(join(dir, "archive.json"), { force: true });
    assert.equal(await publish(previous, { ...review, failureReason: "identity_fields_conflicting" }), undefined);
    assert.equal(await publish(previous, { ...review, formulaChanged: true }), undefined);
    assert.equal(await publish({ ...previous, evidenceUrl: previous.evidenceUrl.replace("1034", "1009") }, review), undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("unconfirmed formula is archived losslessly but never becomes active from archive alone", async () => {
  const dir=await mkdtemp(join(tmpdir(),"formula-recheck-"));
  try {
    const id="lookup:fixture:987654321", p={id,name:"테스트 토너",category:"toner",volume:"100ml",officialUrl:"https://fixture.example/product/987654321"};
    const old={name:p.name,category:p.category,volume:p.volume,sourceUrl:p.officialUrl,checkedAt:"2026-12-01T00:00:00Z",ingredients:["정제수","글리세린","판테놀","알란토인","부틸렌글라이콜"]};
    const output=join(dir,"active.json"), report=join(dir,"report.json"), catalog=join(dir,"catalog.json"), archive=join(dir,"archive.json");
    const read=async path=>JSON.parse(await readFile(path,"utf8"));
    const setReport=async products=>writeFile(report,JSON.stringify({scope:"ingredient_signals_pending_product_fit_review",products}));
    await writeFile(output,JSON.stringify({[id]:old}));
    await writeFile(catalog,JSON.stringify({products:[p]}));
    const run=()=>execFileSync(process.execPath,["scripts/publish-survey-formulas.mjs",report,catalog,output],{env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
    await setReport({[id]:{name:p.name,volume:p.volume,officialUrl:p.officialUrl,attemptedAt:"2026-12-05T00:00:00Z",status:"full_formula_or_identity_unconfirmed"}});
    run();
    assert.equal((await read(output))[id],undefined);
    const first=(await read(archive)).products[id];
    assert.equal(first.eligibility,"review_only");
    assert.equal(first.currentlyActive,false);
    assert.deepEqual(Object.values(first.versions)[0].previousVerified,old);
    await setReport({});run();
    assert.equal((await read(output))[id],undefined);
    assert.deepEqual((await read(archive)).products[id].versions,first.versions);
    await setReport({[id]:{name:p.name,volume:p.volume,officialUrl:p.officialUrl,attemptedAt:"2026-12-04T00:00:00Z",status:"formula_analysis_ready_for_review",ingredients:["정제수","글리세린","판테놀","알란토인","부틸렌글라이콜"]}});
    run();
    assert.equal((await read(output))[id],undefined,"older successful report must not clear newer hold");
    await setReport({[id]:{name:p.name,volume:p.volume,officialUrl:p.officialUrl,attemptedAt:"2026-12-05T01:00:00Z",status:"formula_analysis_ready_for_review",ingredients:["정제수","글리세린","판테놀","알란토인","부틸렌글라이콜"]}});
    run();
    assert.equal((await read(output))[id].ingredients.length,5);
    assert.equal((await read(archive)).products[id].currentlyActive,true);
    assert.deepEqual((await read(archive)).products[id].versions,first.versions);
    // An archived baseline is not an authorization to activate a changed formula.
    await setReport({[id]:{name:p.name,volume:p.volume,officialUrl:p.officialUrl,attemptedAt:"2026-12-05T02:00:00Z",status:"full_formula_or_identity_unconfirmed",failureReason:"identity_fields_missing_or_unparseable"}});
    run();
    assert.equal((await read(output))[id],undefined);
    await setReport({[id]:{name:p.name,volume:p.volume,officialUrl:p.officialUrl,attemptedAt:"2026-12-05T03:00:00Z",status:"formula_analysis_ready_for_review",ingredients:["정제수","글리세린","판테놀","알란토인","향료"]}});
    run();
    assert.equal((await read(output))[id],undefined);
    assert.equal((await read(archive)).products[id].latestRecheck.failureReason,"formula_hash_changed");
    await setReport({[id]:{name:p.name,volume:p.volume,officialUrl:p.officialUrl,attemptedAt:"2026-12-05T04:00:00Z",status:"official_source_unavailable"}});
    run();
    assert.equal((await read(output))[id],undefined);
    assert.equal((await read(archive)).products[id].latestRecheck.failureReason,"formula_hash_changed");
  } finally { await rm(dir,{recursive:true,force:true}); }
});

// Snapshot from the already verified main record at the failing publication's base.
// The HTML below is a deliberately incomplete synthetic parser fixture, not a new source review.
test("preserves exact Blanc Nature image-reviewed formula on absence, but archives conflicts and audits every transition", async () => {
  const dir = await mkdtemp(join(tmpdir(), "blancnature-publication-"));
  try {
    const product = {"id":"lookup:blancnature:261","name":"블랑네이처 진정장벽세럼 시카클리어 카밍 세럼","category":"serum","volume":"30ml","officialUrl":"https://www.blancnature.co.kr/product/%EC%A7%84%EC%A0%95%EC%9E%A5%EB%B2%BD%EC%84%B8%EB%9F%BC-%EC%8B%9C%EC%B9%B4%ED%81%B4%EB%A6%AC%EC%96%B4-%EC%B9%B4%EB%B0%8D-%EC%84%B8%EB%9F%BC-30ml/261/","brand":"블랑네이처","brandAlias":"Blanc Nature"};
    const id = product.id;
    const saved = {
  "name": "블랑네이처 진정장벽세럼 시카클리어 카밍 세럼",
  "category": "serum",
  "volume": "30ml",
  "sourceUrl": "https://www.blancnature.co.kr/product/%EC%A7%84%EC%A0%95%EC%9E%A5%EB%B2%BD%EC%84%B8%EB%9F%BC-%EC%8B%9C%EC%B9%B4%ED%81%B4%EB%A6%AC%EC%96%B4-%EC%B9%B4%EB%B0%8D-%EC%84%B8%EB%9F%BC-30ml/261/",
  "checkedAt": "2026-12-06T21:52:34Z",
  "ingredients": [
    "정제수",
    "글리세린",
    "프로판다이올",
    "부틸렌글라이콜",
    "판테놀",
    "1,2-헥산다이올",
    "하이드록시에틸우레아",
    "소듐폴리아크릴로일다이메틸타우레이트",
    "알란토인",
    "소듐시트레이트",
    "다이포타슘글리시리제이트",
    "에틸헥실글리세린",
    "폴리쿼터늄-51",
    "치자추출물",
    "덱스트린",
    "시트릭애씨드",
    "오레가노잎추출물",
    "다이소듐이디티에이",
    "요엽후박나무껍질추출물",
    "소듐하이알루로네이트",
    "광곽향잎추출물",
    "백미꽃추출물",
    "시어버터",
    "카프릴릭/카프릭트라이글리세라이드",
    "올리브오일",
    "하이드로제네이티드레시틴",
    "스쿠알란",
    "토코페롤",
    "쇠비름추출물",
    "병풀추출물",
    "세라마이드엔피",
    "콜레스테롤",
    "하이드록시프로필트라이모늄하이알루로네이트",
    "피토스핑고신",
    "마데카소사이드",
    "하이드롤라이즈드하이알루로닉애씨드",
    "소듐아세틸레이티드하이알루로네이트",
    "하이알루로닉애씨드",
    "하이드롤라이즈드소듐하이알루로네이트",
    "마데카식애씨드",
    "아시아티코사이드",
    "아시아틱애씨드",
    "소듐하이알루로네이트크로스폴리머",
    "포타슘하이알루로네이트"
  ],
  "hydrationSignal": true,
  "evidenceUrl": "https://blancnature.co.kr/web/upload/NNEditor/20251027/fc19c183c378a4f27fc959fdcd3d20b4.jpg"
};
    const parsed = analyzeOfficialFormula("<html><body><p>상품 상세</p></body></html>", product);
    assert.equal(parsed.status, "full_formula_or_identity_unconfirmed");
    assert.equal(parsed.failureReason, "identity_fields_missing_or_unparseable");
    assert.equal(parsed.declarationState, "absent");
    const review = { ...parsed, name: product.name, volume: product.volume, officialUrl: product.officialUrl,
      attemptedAt: new Date(Date.parse(saved.checkedAt) + 60000).toISOString(), formulaChanged: false };
    const output = join(dir, "active.json"), report = join(dir, "report.json"), catalog = join(dir, "catalog.json"), archive = join(dir, "archive.json");
    const read = async path => JSON.parse(await readFile(path, "utf8"));
    const run = async (previous, latest, listing = product, reset = true) => {
      if (reset) await rm(archive, { force: true });
      await writeFile(output, JSON.stringify(previous ? { [id]: previous } : {}));
      await writeFile(catalog, JSON.stringify({ products: [listing] }));
      await writeFile(report, JSON.stringify({ scope: "ingredient_signals_pending_product_fit_review", products: { [id]: latest } }));
      const log = execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, catalog, output],
        { env: { ...process.env, ROUTINE_FORMULA_RECHECK_ARCHIVE: archive }, encoding: "utf8" });
      const transitionLine = log.split("\n").find(line => line.startsWith("FORMULA_PUBLICATION_TRANSITIONS "));
      assert.ok(transitionLine, "publication must log product-level transitions");
      return { active: (await read(output))[id], row: (await read(archive)).products[id],
        audit: JSON.parse(transitionLine.slice("FORMULA_PUBLICATION_TRANSITIONS ".length)) };
    };
    const preserved = await run(saved, review);
    assert.deepEqual(preserved.active, saved);
    assert.deepEqual(preserved.audit.removed, []);
    assert.equal(preserved.audit.retainedParserMisses[0].verificationRefreshed, false);
    assert.equal(preserved.audit.retainedParserMisses[0].id, id);
    assert.deepEqual((await run(saved, { ...review, attemptedAt: new Date(Date.parse(saved.checkedAt) - 60000).toISOString(), formulaChanged: true })).active, saved);
    assert.deepEqual((await run(saved, { ...review, status: "official_source_unavailable" })).active, saved);
    for (const conflicting of [
      { ...review, declarationState: "conflicting" },
      { ...review, failureReason: "identity_fields_mismatch" },
      { ...review, failureReason: "ingredient_image_hash_changed" },
      { ...review, formulaChanged: true },
      { ...review, declarationState: "single", observedIngredientHash: formulaHash(["향료"]) },
      { ...review, declarationState: "unparseable" },
      { ...review, declarationState: undefined },
    ]) {
      const held = await run(saved, conflicting);
      assert.equal(held.active, undefined);
      assert.equal(held.row.currentlyActive, false);
      assert.deepEqual(Object.values(held.row.versions)[0].previousVerified, saved);
      assert.equal(held.audit.removed[0].id, id);
      assert.equal(held.audit.removed[0].archived, true);
      assert.equal(held.audit.removed[0].formulaHash, formulaHash(saved.ingredients));
      assert.ok(held.audit.removed[0].reason);
    }
    assert.equal((await run({ ...saved, evidenceUrl: "https://other.example/label.jpg" }, review)).active, undefined);
    assert.equal((await run({ ...saved, evidenceUrl: undefined }, review)).active, undefined);
    assert.equal((await run(saved, review, { ...product, volume: "50ml" })).active, undefined);
    await run(saved, { ...review, declarationState: "conflicting" });
    assert.equal((await run(null, { ...review, attemptedAt: new Date(Date.parse(saved.checkedAt) + 120000).toISOString() }, product, false)).active, undefined);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
