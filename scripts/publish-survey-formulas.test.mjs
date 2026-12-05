import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

test("unconfirmed formula is archived losslessly but never becomes active from archive alone", async () => {
  const dir=await mkdtemp(join(tmpdir(),"formula-recheck-"));
  try {
    const id="lookup:fixture:987654321", p={id,name:"테스트 토너",category:"toner",volume:"100ml",officialUrl:"https://fixture.example/product/987654321"};
    const old={name:p.name,category:p.category,volume:p.volume,sourceUrl:p.officialUrl,checkedAt:"2026-12-01T00:00:00Z",ingredients:["정제수","글리세린"]};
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
  } finally { await rm(dir,{recursive:true,force:true}); }
});
