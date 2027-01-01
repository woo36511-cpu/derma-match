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

test("retains a single previously verified direct source only on a non-contradictory parser miss", async () => {
  const dir = await mkdtemp(join(tmpdir(), "direct-formula-recheck-"));
  try {
    const id = "lookup:fixture:987654320";
    const product = { id, name: "테스트 토너", category: "toner", volume: "100ml", officialUrl: "https://fixture.example/product/987654320" };
    const saved = { name: product.name, category: product.category, volume: product.volume,
      sourceUrl: product.officialUrl, evidenceUrl: product.officialUrl, checkedAt: "2026-12-01T00:00:00Z",
      hydrationSignal: true, ingredients: ["정제수", "글리세린", "판테놀", "알란토인", "부틸렌글라이콜"] };
    const review = { name: product.name, volume: product.volume, officialUrl: product.officialUrl,
      attemptedAt: "2026-12-06T00:00:00Z", status: "full_formula_or_identity_unconfirmed",
      failureReason: "complete_ingredient_text_missing", declarationState: "absent", formulaChanged: false };
    const output = join(dir, "active.json"), report = join(dir, "report.json"), catalog = join(dir, "catalog.json"), archive = join(dir, "archive.json");
    await writeFile(catalog, JSON.stringify({ products: [product] }));
    const publish = async (active, latest, history) => {
      await rm(archive, { force: true });
      if (history) await writeFile(archive, JSON.stringify(history));
      await writeFile(output, JSON.stringify(active));
      await writeFile(report, JSON.stringify({ scope: "ingredient_signals_pending_product_fit_review", products: { [id]: latest } }));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, catalog, output],
        { env: { ...process.env, ROUTINE_FORMULA_RECHECK_ARCHIVE: archive } });
      return JSON.parse(await readFile(output, "utf8"))[id];
    };
    assert.deepEqual(await publish({ [id]: saved }, review), saved);
    assert.deepEqual(await publish({ [id]: saved }, { ...review, failureReason: "identity_fields_missing_or_unparseable" }), saved);
    for (const rejected of [
      { ...review, declarationState: "unparseable" },
      { ...review, declarationState: "conflicting" },
      { ...review, failureReason: "identity_fields_mismatch" },
      { ...review, formulaChanged: true },
      { ...review, observedIngredientHash: "different" },
      { ...review, lastAttemptFailureReason: "ingredient_declarations_conflicting" },
      { ...review, attemptedAt: "2027-04-01T00:00:00Z" },
    ]) assert.equal(await publish({ [id]: saved }, rejected), undefined);
    for (const invalid of [
      { ...saved, evidenceUrl: "https://other.example/product/1" },
      { ...saved, evidenceUrl: undefined },
      { ...saved, ingredients: ["정제수", "글리세린"] },
      { ...saved, sourceUrl: "https://fixture.example/product/987654321" },
    ]) assert.equal(await publish({ [id]: invalid }, review), undefined);
    const history = { schemaVersion: 1, purpose: "review_only_not_recommendation", products: {
      [id]: { eligibility: "review_only", versions: {}, latestRecheck: { attemptedAt: "2026-12-02T00:00:00Z" } },
    } };
    assert.equal(await publish({ [id]: saved }, review, history), undefined);
    assert.equal(await publish({}, review, history), undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("keeps two exact CNP alternate official disclosures through parser absence without clearing newer or conflicting holds", async () => {
  const dir = await mkdtemp(join(tmpdir(), "cnp-reviewed-disclosures-"));
  try {
    const ids = ["listed:04e414bd4bd8cd3eb1e85eb2", "listed:c6a1ebe0d2d371d742e35bed"];
    const read = async p => JSON.parse(await readFile(p, "utf8"));
    const saved = await read("src/data/verifiedRoutineFormulas.json");
    const proofs = await read("data/reviewed-retailer-formula-disclosures.json");
    const history = await read("src/data/formulaRecheckArchive.json");
    const catalog = "src/data/routineLookupExpansion.json";
    const output = join(dir, "active.json"), report = join(dir, "report.json"), archive = join(dir, "archive.json");
    const active = Object.fromEntries(ids.map(id => [id, saved[id]]));
    const reviews = Object.fromEntries(ids.map(id => {
      const f = active[id], proof = proofs[id];
      assert.equal(proof.ingredientHash, formulaHash(f.ingredients));
      assert.equal(proof.officialUrl, f.sourceUrl);
      assert.equal(proof.evidenceUrl, f.evidenceUrl);
      assert.equal(proof.checkedAt, f.checkedAt);
      assert.equal(proof.volume, f.volume);
      assert.notEqual(proof.officialUrl, proof.evidenceUrl);
      return [id, { name: f.name, volume: f.volume, officialUrl: f.sourceUrl,
        attemptedAt: "2026-12-29T07:01:14.515Z",
        status: "full_formula_or_identity_unconfirmed", failureReason: "complete_ingredient_text_missing",
        declarationState: "absent", formulaChanged: false, lastFormulaHash: proof.ingredientHash }];
    }));
    const publish = async (existing, selectedReviews, initialHistory) => {
      await writeFile(output, JSON.stringify(existing));
      await writeFile(archive, JSON.stringify(initialHistory));
      await writeFile(report, JSON.stringify({ scope: "ingredient_signals_pending_product_fit_review", products: selectedReviews }));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, catalog, output],
        {env: {...process.env, ROUTINE_FORMULA_RECHECK_ARCHIVE: archive}});
      const result=await read(output), kept=await read(archive);
      for(const id of ids) for(const [hash, version] of Object.entries(history.products[id].versions))
        assert.deepEqual(kept.products[id].versions[hash], version);
      return Object.fromEntries(ids.filter(id => Object.hasOwn(result,id)).map(id=>[id,result[id]]));
    };
    assert.deepEqual(await publish(active, reviews, history), active);
    const [first, second] = ids;
    assert.deepEqual(await publish(active, {
      ...reviews, [first]: {...reviews[first], declarationState:"conflicting"},
      [second]: {...reviews[second], formulaChanged:true}
    }, history), {});
    const recent=structuredClone(history);
    for(const id of ids) recent.products[id].latestRecheck.attemptedAt="2026-12-29T06:00:00Z";
    assert.deepEqual(await publish(active, reviews, recent), {}, "a newer unresolved hold blocks prior proof");
    assert.deepEqual(await publish({}, reviews, history), {}, "retention cannot restore archive-only formulas");
  } finally {
    await rm(dir, {recursive:true,force:true});
  }
});

test("same current domestic Bioderma 1437 disclosure retains exact formula and historical evidence", async () => {
  const dir=await mkdtemp(join(tmpdir(),"bioderma-1437-recheck-"));
  try {
    const id="lookup:bioderma:1437";
    const saved=JSON.parse(await readFile("src/data/verifiedRoutineFormulas.json","utf8"))[id];
    const all=JSON.parse(await readFile("src/data/routineLookupExpansion.json","utf8"));
    const product=all.products.find(p=>p.id===id);
    const history=JSON.parse(await readFile("src/data/formulaRecheckArchive.json","utf8")).products[id];
    const proof=JSON.parse(await readFile("data/reviewed-retailer-formula-disclosures.json","utf8"))[id];
    assert.equal(saved.ingredients.length,22);
    assert.equal(formulaHash(saved.ingredients),"cbd7e68c628b734b376b83fc6ff0b3744410fd23f67f5ba649cb32655ede7478");
    const older=history.versions[history.latestRecheck.previousEvidenceHash].previousVerified;
    assert.deepEqual(older.ingredients,saved.ingredients);
    assert.equal(older.sourceUrl,saved.sourceUrl);
    assert.ok(Date.parse(older.checkedAt)<Date.parse(saved.checkedAt));
    assert.equal(saved.evidenceUrl,proof.evidenceUrl);
    assert.equal(proof.officialUrl,product.officialUrl);
    assert.equal(proof.ingredientHash,formulaHash(saved.ingredients));
    const output=join(dir,"active.json"),report=join(dir,"report.json"),catalog=join(dir,"catalog.json"),archive=join(dir,"archive.json");
    const miss={name:product.name,volume:product.volume,officialUrl:product.officialUrl,attemptedAt:"2026-12-29T08:30:00Z",status:"full_formula_or_identity_unconfirmed",failureReason:"identity_fields_missing_or_unparseable",declarationState:"absent",formulaChanged:false};
    await writeFile(catalog,JSON.stringify({products:[product]}));
    const publish=async (active,review,row=history)=>{
      await writeFile(output,JSON.stringify(active));
      await writeFile(archive,JSON.stringify({schemaVersion:1,purpose:"review_only_not_recommendation",products:{[id]:row}}));
      await writeFile(report,JSON.stringify({scope:"ingredient_signals_pending_product_fit_review",products:{[id]:review}}));
      execFileSync(process.execPath,["scripts/publish-survey-formulas.mjs",report,catalog,output],{env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
      const retained=JSON.parse(await readFile(archive,"utf8")).products[id];
      assert.deepEqual(retained.versions[history.latestRecheck.previousEvidenceHash].previousVerified,older);
      return JSON.parse(await readFile(output,"utf8"))[id];
    };
    assert.deepEqual(await publish({[id]:saved},miss),saved);
    assert.equal(await publish({[id]:saved},{...miss,declarationState:"conflicting"}),undefined);
    assert.equal(await publish({[id]:saved},{...miss,formulaChanged:true}),undefined);
    assert.equal(await publish({[id]:saved},{...miss,declarationState:"unparseable"}),undefined);
    assert.equal(await publish({[id]:saved},miss,{...history,latestRecheck:{...history.latestRecheck,attemptedAt:miss.attemptedAt}}),undefined);
    assert.equal(await publish({},miss),undefined);
  } finally { await rm(dir,{recursive:true,force:true}); }
});


test("two current NAOS Korean serum declarations retain exact ordered formulas and original evidence", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bioderma-serum-retention-"));
  try {
    const ids = ["lookup:bioderma:1332", "lookup:bioderma:1439"];
    const expected = [
      [26, "967c0fd9b293e75f8a1d508c3b658fc65ff93bb05423e79a1545dff40f6ca46a"],
      [33, "82e5a49f1c3ec7423903a254de9e606f05e17dcab9a52ffce492d0368e5cee82"],
    ];
    const active = JSON.parse(await readFile("src/data/verifiedRoutineFormulas.json", "utf8"));
    const history = JSON.parse(await readFile("src/data/formulaRecheckArchive.json", "utf8")).products;
    const proof = JSON.parse(await readFile("data/reviewed-retailer-formula-disclosures.json", "utf8"));
    const catalogSource = JSON.parse(await readFile("src/data/routineLookupExpansion.json", "utf8"));
    const products = catalogSource.products.filter(p => ids.includes(p.id));
    assert.equal(products.length, 2);
    for (const [index, id] of ids.entries()) {
      const saved = active[id], row = history[id], prior = row.versions[row.latestRecheck.previousEvidenceHash].previousVerified;
      assert.equal(saved.ingredients.length, expected[index][0]);
      assert.equal(formulaHash(saved.ingredients), expected[index][1]);
      assert.deepEqual(saved.ingredients, prior.ingredients);
      assert.equal(saved.sourceUrl, prior.sourceUrl);
      assert.equal(saved.volume, prior.volume);
      assert.equal(saved.hydrationSignal, prior.hydrationSignal);
      assert.equal(saved.evidenceUrl, proof[id].evidenceUrl);
      assert.equal(proof[id].ingredientHash, expected[index][1]);
      assert.ok(Date.parse(saved.checkedAt) > Date.parse(prior.checkedAt));
    }
    const saved = Object.fromEntries(ids.map(id => [id, active[id]]));
    const archived = Object.fromEntries(ids.map(id => [id, history[id]]));
    const report = join(dir, "report.json"), catalog = join(dir, "catalog.json"),
      output = join(dir, "active.json"), archive = join(dir, "archive.json");
    await writeFile(catalog, JSON.stringify({ products }));
    const reviews = Object.fromEntries(products.map(p => [p.id, {
      name: p.name, volume: p.volume, officialUrl: p.officialUrl,
      attemptedAt: new Date(Date.parse(active[p.id].checkedAt) + 1000).toISOString(),
      status: "full_formula_or_identity_unconfirmed",
      failureReason: "identity_fields_missing_or_unparseable", declarationState: "absent", formulaChanged: false
    }]));
    const publish = async (rows, observed, prior = archived) => {
      await writeFile(output, JSON.stringify(rows));
      await writeFile(archive, JSON.stringify({ schemaVersion: 1, purpose: "review_only_not_recommendation", products: prior }));
      await writeFile(report, JSON.stringify({ scope: "ingredient_signals_pending_product_fit_review", products: observed }));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, catalog, output],
        { env: { ...process.env, ROUTINE_FORMULA_RECHECK_ARCHIVE: archive } });
      const after = JSON.parse(await readFile(archive, "utf8")).products;
      for (const id of ids) for (const [hash, version] of Object.entries(archived[id].versions))
        assert.deepEqual(after[id].versions[hash], version);
      return JSON.parse(await readFile(output, "utf8"));
    };
    assert.deepEqual(await publish(saved, reviews), saved);
    for (const change of [{ declarationState: "conflicting" }, { formulaChanged: true }, { failureReason: "identity_fields_mismatch" }]) {
      const id = ids[0];
      assert.deepEqual(await publish(saved, { ...reviews, [id]: { ...reviews[id], ...change } }), { [ids[1]]: saved[ids[1]] });
    }
    assert.deepEqual(await publish({}, reviews), {});
    const id = ids[0];
    const newerHold = { ...archived, [id]: { ...archived[id], latestRecheck: { ...archived[id].latestRecheck, attemptedAt: reviews[id].attemptedAt } } };
    assert.deepEqual(await publish(saved, reviews, newerHold), { [ids[1]]: saved[ids[1]] });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("four current domestic Bioderma toner and cream disclosures preserve exact historical formula evidence and block later conflicting holds", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bioderma-toner-cream-recheck-"));
  try {
    const read = async p => JSON.parse(await readFile(p, "utf8"));
    const saved = await read("src/data/verifiedRoutineFormulas.json");
    const proofs = await read("data/reviewed-retailer-formula-disclosures.json");
    const history = await read("src/data/formulaRecheckArchive.json");
    const catalog = await read("src/data/routineLookupExpansion.json");
    const expected = {"1262":[28,"7379a113427bb4ec27f34cde525ef92a50c0edfdc4d58b3332db7f849d9ca497"],"1271":[24,"35df8d98631e86790f39b0369a0b2691b530529bc8d96d88ccc19520c334aa27"],"1272":[18,"e6312ceedd5e319ad62a2f8551e491aa404949afcab94dc788bdc904b4370deb"],"1305":[18,"e6312ceedd5e319ad62a2f8551e491aa404949afcab94dc788bdc904b4370deb"]};
    const ids = Object.keys(expected).map(sku => "lookup:bioderma:" + sku);
    const products = catalog.products.filter(p => ids.includes(p.id));
    assert.equal(products.length, ids.length);
    const active = Object.fromEntries(ids.map(id => [id, saved[id]]));
    const reviews = Object.fromEntries(products.map(product => {
      const id = product.id, f = saved[id], proof = proofs[id], row = history.products[id];
      const older = row.versions[row.latestRecheck.previousEvidenceHash].previousVerified;
      const [count, hash] = expected[id.split(":").at(-1)];
      assert.equal(f.ingredients.length, count);
      assert.equal(formulaHash(f.ingredients), hash);
      assert.equal(proof.ingredientHash, hash);
      assert.deepEqual(older.ingredients, f.ingredients);
      assert.equal(older.sourceUrl, f.sourceUrl);
      assert.equal(older.volume, f.volume);
      assert.ok(Date.parse(older.checkedAt) < Date.parse(f.checkedAt));
      assert.equal(proof.officialUrl, product.officialUrl);
      assert.equal(proof.volume, product.volume);
      assert.equal(proof.evidenceUrl, f.evidenceUrl);
      assert.equal(proof.checkedAt, f.checkedAt);
      return [id, {name: product.name, volume: product.volume, officialUrl: product.officialUrl,
        attemptedAt: new Date(Date.parse(f.checkedAt) + 60000).toISOString(),
        status: "full_formula_or_identity_unconfirmed", failureReason: "identity_fields_missing_or_unparseable",
        declarationState: "absent", formulaChanged: false, lastFormulaHash: hash}];
    }));
    const output = join(dir,"active.json"), report = join(dir,"report.json"), archive = join(dir,"archive.json"), lookup = join(dir,"lookup.json");
    await writeFile(lookup, JSON.stringify({products}));
    const publish = async (existing, selected, initialHistory = history) => {
      await writeFile(output, JSON.stringify(existing));
      await writeFile(archive, JSON.stringify(initialHistory));
      await writeFile(report, JSON.stringify({scope:"ingredient_signals_pending_product_fit_review", products:selected}));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs",report,lookup,output],
        {env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
      const result = await read(output), retained = await read(archive);
      for(const id of ids) for(const [hash, row] of Object.entries(history.products[id].versions)) {
        assert.deepEqual(retained.products[id].versions[hash],row);
      }
      return Object.fromEntries(ids.filter(id => Object.hasOwn(result,id)).map(id => [id,result[id]]));
    };
    assert.deepEqual(await publish(active,reviews),active);
    const [a,b,c,d] = ids;
    assert.deepEqual(await publish(active,{
      ...reviews, [a]:{...reviews[a],declarationState:"conflicting"},
      [b]:{...reviews[b],formulaChanged:true},
      [c]:{...reviews[c],failureReason:"identity_fields_mismatch"},
      [d]:{...reviews[d],declarationState:"unparseable"}
    }),{});
    const recent = structuredClone(history);
    for(const id of ids) recent.products[id].latestRecheck.attemptedAt = reviews[id].attemptedAt;
    assert.deepEqual(await publish(active,reviews,recent),{});
    assert.deepEqual(await publish({},reviews),{});
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test("three current domestic Bioderma micellar water disclosures preserve exact historical formula evidence and block later conflicting holds", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bioderma-micellar-water-recheck-"));
  try {
    const read = async p => JSON.parse(await readFile(p, "utf8"));
    const saved = await read("src/data/verifiedRoutineFormulas.json");
    const proofs = await read("data/reviewed-retailer-formula-disclosures.json");
    const history = await read("src/data/formulaRecheckArchive.json");
    const catalog = await read("src/data/routineLookupExpansion.json");
    const expected = Object.fromEntries(["1228","1257","1365"].map(sku=>[sku,[10,"371926934fc9944fac715d14a5d88826bc7d275e0c73a948504b07c886cb5368"]]));
    const ids = Object.keys(expected).map(sku => "lookup:bioderma:" + sku);
    const products = catalog.products.filter(p => ids.includes(p.id));
    assert.equal(products.length, ids.length);
    const active = Object.fromEntries(ids.map(id => [id, saved[id]]));
    const reviews = Object.fromEntries(products.map(product => {
      const id = product.id, f = saved[id], proof = proofs[id], row = history.products[id];
      const older = row.versions[row.latestRecheck.previousEvidenceHash].previousVerified;
      const [count, hash] = expected[id.split(":").at(-1)];
      assert.equal(f.ingredients.length, count);
      assert.equal(formulaHash(f.ingredients), hash);
      assert.equal(proof.ingredientHash, hash);
      assert.deepEqual(older.ingredients, f.ingredients);
      assert.equal(older.sourceUrl, f.sourceUrl);
      assert.equal(older.volume, f.volume);
      assert.ok(Date.parse(older.checkedAt) < Date.parse(f.checkedAt));
      assert.equal(proof.officialUrl, product.officialUrl);
      assert.equal(proof.volume, product.volume);
      assert.equal(proof.evidenceUrl, f.evidenceUrl);
      assert.equal(proof.checkedAt, f.checkedAt);
      return [id, {name: product.name, volume: product.volume, officialUrl: product.officialUrl,
        attemptedAt: new Date(Date.parse(f.checkedAt) + 60000).toISOString(),
        status: "full_formula_or_identity_unconfirmed", failureReason: "identity_fields_missing_or_unparseable",
        declarationState: "absent", formulaChanged: false, lastFormulaHash: hash}];
    }));
    const output = join(dir,"active.json"), report = join(dir,"report.json"), archive = join(dir,"archive.json"), lookup = join(dir,"lookup.json");
    await writeFile(lookup, JSON.stringify({products}));
    const publish = async (existing, selected, initialHistory = history) => {
      await writeFile(output, JSON.stringify(existing));
      await writeFile(archive, JSON.stringify(initialHistory));
      await writeFile(report, JSON.stringify({scope:"ingredient_signals_pending_product_fit_review", products:selected}));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs",report,lookup,output],
        {env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
      const result = await read(output), retained = await read(archive);
      for(const id of ids) for(const [hash, row] of Object.entries(history.products[id].versions)) {
        assert.deepEqual(retained.products[id].versions[hash],row);
      }
      return Object.fromEntries(ids.filter(id => Object.hasOwn(result,id)).map(id => [id,result[id]]));
    };
    assert.deepEqual(await publish(active,reviews),active);
    const [a,b,c] = ids;
    assert.deepEqual(await publish(active,{
      ...reviews, [a]:{...reviews[a],declarationState:"conflicting"},
      [b]:{...reviews[b],formulaChanged:true},
      [c]:{...reviews[c],failureReason:"identity_fields_mismatch"}
    }),{});
    const recent = structuredClone(history);
    for(const id of ids) recent.products[id].latestRecheck.attemptedAt = reviews[id].attemptedAt;
    assert.deepEqual(await publish(active,reviews,recent),{});
    assert.deepEqual(await publish(active,Object.fromEntries(ids.map(id=>[id,{...reviews[id],declarationState:"unparseable"}]))),{});
    assert.deepEqual(await publish({},reviews),{});
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test("eight current domestic Bioderma cleanser toner serum and cream disclosures preserve exact historical formula evidence and block later conflicting holds", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bioderma-four-groups-recheck-"));
  try {
    const read = async p => JSON.parse(await readFile(p, "utf8"));
    const saved = await read("src/data/verifiedRoutineFormulas.json");
    const proofs = await read("data/reviewed-retailer-formula-disclosures.json");
    const history = await read("src/data/formulaRecheckArchive.json");
    const catalog = await read("src/data/routineLookupExpansion.json");
    const expected = {"1204":[29,"fefc8552972013677c209d6c3313261b3a88ee92b3d6b4333c8669efc2cba164"],"1398":[15,"c3bafa1a1b6927a2c4596d91bad009edb75c0136320e71a384d7b3fc20a4fced"],"1400":[28,"7027c2ed144c46d6a86d37eba3db047c111bddd450427e54caab5cd969e01300"],"1401":[18,"2f32af61015df20c26950802c4f86e582d75d589d5f426c7e0100514b874c5ea"],"1422":[28,"dbf8353ad8a5475ab6eff8c2f94ccea26a50c46e6fec99ab5175cb5d62839f0b"],"1425":[18,"2f32af61015df20c26950802c4f86e582d75d589d5f426c7e0100514b874c5ea"],"1435":[28,"dbf8353ad8a5475ab6eff8c2f94ccea26a50c46e6fec99ab5175cb5d62839f0b"],"1462":[17,"b7e972fa5ae5ff8547142cf69faf0f5b89597015769707ef7e717a9057b561fc"]};
    const ids = Object.keys(expected).map(sku => "lookup:bioderma:" + sku);
    const products = catalog.products.filter(p => ids.includes(p.id));
    assert.equal(products.length, ids.length);
    const active = Object.fromEntries(ids.map(id => [id, saved[id]]));
    const reviews = Object.fromEntries(products.map(product => {
      const id = product.id, f = saved[id], proof = proofs[id], row = history.products[id];
      const older = row.versions[row.latestRecheck.previousEvidenceHash].previousVerified;
      const [count, hash] = expected[id.split(":").at(-1)];
      assert.equal(f.ingredients.length, count);
      assert.equal(formulaHash(f.ingredients), hash);
      assert.equal(proof.ingredientHash, hash);
      assert.deepEqual(older.ingredients, f.ingredients);
      assert.equal(older.sourceUrl, f.sourceUrl);
      assert.equal(older.volume, f.volume);
      assert.ok(Date.parse(older.checkedAt) < Date.parse(f.checkedAt));
      assert.equal(proof.officialUrl, product.officialUrl);
      assert.equal(proof.volume, product.volume);
      assert.equal(proof.evidenceUrl, f.evidenceUrl);
      assert.equal(proof.checkedAt, f.checkedAt);
      return [id, {name: product.name, volume: product.volume, officialUrl: product.officialUrl,
        attemptedAt: new Date(Date.parse(f.checkedAt) + 60000).toISOString(),
        status: "full_formula_or_identity_unconfirmed", failureReason: "identity_fields_missing_or_unparseable",
        declarationState: "absent", formulaChanged: false, lastFormulaHash: hash}];
    }));
    const output = join(dir,"active.json"), report = join(dir,"report.json"), archive = join(dir,"archive.json"), lookup = join(dir,"lookup.json");
    await writeFile(lookup, JSON.stringify({products}));
    const publish = async (existing, selected, initialHistory = history) => {
      await writeFile(output, JSON.stringify(existing));
      await writeFile(archive, JSON.stringify(initialHistory));
      await writeFile(report, JSON.stringify({scope:"ingredient_signals_pending_product_fit_review", products:selected}));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs",report,lookup,output],
        {env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
      const result = await read(output), retained = await read(archive);
      for(const id of ids) for(const [hash, row] of Object.entries(history.products[id].versions)) {
        assert.deepEqual(retained.products[id].versions[hash],row);
      }
      return Object.fromEntries(ids.filter(id => Object.hasOwn(result,id)).map(id => [id,result[id]]));
    };
    assert.deepEqual(await publish(active,reviews),active);
    const [a,b,c,d,...remaining] = ids;
    assert.deepEqual(await publish(active,{
      ...reviews, [a]:{...reviews[a],declarationState:"conflicting"},
      [b]:{...reviews[b],formulaChanged:true},
      [c]:{...reviews[c],failureReason:"identity_fields_mismatch"},
      [d]:{...reviews[d],declarationState:"unparseable"}, ...Object.fromEntries(remaining.map(id=>[id,{...reviews[id],formulaChanged:true}]))
    }),{});
    const recent = structuredClone(history);
    for(const id of ids) recent.products[id].latestRecheck.attemptedAt = reviews[id].attemptedAt;
    assert.deepEqual(await publish(active,reviews,recent),{});
    assert.deepEqual(await publish({},reviews),{});
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test("does not restore the exact domestic Paula Skin Recovery 190ml conflict from a later automated same-formula result", async () => {
  const dir = await mkdtemp(join(tmpdir(), "paulas-skin-recovery-1250-hold-"));
  try {
    const id = "listed:2b284ea5085328917b1903a8";
    const unrelated = "listed:4a21f63da476ecfc6e94e8ec";
    const active = JSON.parse(await readFile("src/data/verifiedRoutineFormulas.json", "utf8"));
    const history = JSON.parse(await readFile("src/data/formulaRecheckArchive.json", "utf8"));
    const hold = history.products[id];
    const saved = hold.versions[hold.latestRecheck.previousEvidenceHash].previousVerified;
    assert.equal(hold.currentlyActive, false);
    assert.equal(hold.latestRecheck.failureReason, "ingredient_declarations_conflicting");
    assert.equal(Object.hasOwn(active, id), false);
    assert.equal(formulaHash(saved.ingredients), "64e1e7d75bcc3e43780c2f2a3920b2628ddfec1c0815032f6e9c1dbe7f49c7c0");
    const output = join(dir, "active.json"), report = join(dir, "report.json"), archive = join(dir, "archive.json");
    const sameDisclosure = {
      name: saved.name, volume: saved.volume, officialUrl: saved.sourceUrl,
      attemptedAt: "2027-01-02T00:00:00Z", status: "formula_analysis_ready_for_review",
      ingredients: saved.ingredients, hash: formulaHash(saved.ingredients), declarationState: "single",
      observedIngredientHash: formulaHash(saved.ingredients), formulaChanged: false,
    };
    for (const review of [sameDisclosure, {...sameDisclosure, attemptedAt:"2026-12-31T23:45:50Z"}, {...sameDisclosure, declarationState:"absent", status:"full_formula_or_identity_unconfirmed", failureReason:"complete_ingredient_text_missing", ingredients:undefined, hash:undefined, observedIngredientHash:undefined}]) {
      await writeFile(output, JSON.stringify({ [unrelated]: active[unrelated] }));
      await writeFile(archive, JSON.stringify(history));
      await writeFile(report, JSON.stringify({scope:"ingredient_signals_pending_product_fit_review", products:{[id]:review}}));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs", report, "src/data/routineLookupExpansion.json", output], {env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
      assert.deepEqual(JSON.parse(await readFile(output,"utf8")), {[unrelated]:active[unrelated]});
      assert.deepEqual(JSON.parse(await readFile(archive,"utf8")).products[id], hold);
    }
  } finally { await rm(dir, {recursive:true,force:true}); }
});

import "./legacy-direct-formula-publication.test.mjs";
