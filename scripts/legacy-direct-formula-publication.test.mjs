import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { formulaHash } from "./formula-review-safety.mjs";

// Exact historical published row (cd3880ae, 2026-12-05), not fresh evidence.
const id = "lookup:bioderma:1263";
const saved = {
  name: "바이오더마 센시비오 미셀라 클렌징 오일", category: "cleanser", volume: "150ml",
  sourceUrl: "https://naosmall.kr/product/detail.html?product_no=1263",
  checkedAt: "2026-12-05T12:30:37.496Z",
  ingredients: ["에틸헥실팔미테이트","유채씨오일","폴리글리세릴-4올리에이트","정제수","소듐피씨에이","프로판다이올","카프릴릭/카프릭트라이글리세라이드","벤조트라이아졸릴도데실p-크레솔","토코페롤","해바라기씨오일","라미나리아 오크롤레우카추출물","스테아릴글리시레티네이트"],
  hydrationSignal: false
};
const review = { name: saved.name, volume: saved.volume, officialUrl: saved.sourceUrl,
  attemptedAt: "2027-01-01T06:45:57.093Z", status: "full_formula_or_identity_unconfirmed",
  failureReason: "identity_fields_missing_or_unparseable", declarationState: "absent",
  formulaChanged: false, lastFormulaHash: formulaHash(saved.ingredients), formulaGuardVersion: 1 };
const emptyArchive = {schemaVersion:1,purpose:"review_only_not_recommendation",products:{}};
test("legacy exact published proof retains only an unchanged active record on benign parser absence", async () => {
  const dir = await mkdtemp(join(tmpdir(), "legacy-direct-proof-"));
  try {
    const output=join(dir,"active.json"), report=join(dir,"report.json"),
      catalog=join(dir,"catalog.json"), archive=join(dir,"archive.json");
    const publish = async (active, result, history=emptyArchive, productId=id) => {
      await writeFile(catalog,JSON.stringify({products:[{id:productId,name:saved.name,
        volume:saved.volume,category:saved.category,officialUrl:saved.sourceUrl}]}));
      await writeFile(output, JSON.stringify(active));
      await writeFile(report, JSON.stringify({scope:"ingredient_signals_pending_product_fit_review",products:{[productId]:result}}));
      await writeFile(archive, JSON.stringify(history));
      execFileSync(process.execPath, ["scripts/publish-survey-formulas.mjs",report,catalog,output],
        {env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
      return {live:JSON.parse(await readFile(output,"utf8")),history:JSON.parse(await readFile(archive,"utf8"))};
    };
    assert.deepEqual((await publish({[id]:saved}, review)).live[id], saved);
    const unsafe = [
      {...review,lastFormulaHash:null},
      {...review,lastFormulaHash:"different"},
      {...review,failureReason:"identity_fields_mismatch"},
      {...review,failureReason:"identity_fields_conflicting"},
      {...review,declarationState:"conflicting"},
      {...review,declarationState:"unparseable"},
      {...review,formulaChanged:true},
      {...review,observedIngredientHash:"different"},
      {...review,lastAttemptFailureReason:"ingredient_declarations_conflicting"},
      {...review,attemptedAt:"2027-04-01T00:00:00Z"}
    ];
    for (const result of unsafe) {
      const rejected=await publish({[id]:saved},result);
      assert.equal(rejected.live[id],undefined);
      assert.ok(Object.values(rejected.history.products[id].versions).some(x=>JSON.stringify(x.previousVerified)===JSON.stringify(saved)));
    }
    const different = {...saved, hydrationSignal: true};
    assert.equal((await publish({[id]:different},review)).live[id],undefined);
    assert.equal((await publish({[id]:{...saved,evidenceUrl:"https://other.example/product/1"}},review)).live[id],undefined);
    const newerHold={...emptyArchive,products:{[id]:{eligibility:"review_only",versions:{},latestRecheck:{
      attemptedAt:"2026-12-06T00:00:00Z",failureReason:"identity_fields_mismatch"}}}};
    assert.equal((await publish({[id]:saved},review,newerHold)).live[id],undefined);
    assert.equal((await publish({},review,newerHold)).live[id],undefined);
    const otherId="lookup:fixture:987654321";
    assert.equal((await publish({[otherId]:saved},review,emptyArchive,otherId)).live[otherId],undefined);
  } finally { await rm(dir,{recursive:true,force:true}); }
});
