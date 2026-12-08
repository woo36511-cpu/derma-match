import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import bridge from '../src/utils/listedFormulaBridge.js';
import scopeCheck from '../src/utils/getAdultFacialScopeIssue.js';
import {analyzeOfficialFormula} from './review-official-catalog-formulas.mjs';
import {qualificationListings} from './qualification/qualificationListings.mjs';
import {evaluateBatch} from './qualification/evaluate.mjs';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const [retail,expansion,base,sources]=await Promise.all(['retailRoutineLookup','routineLookupExpansion','routineLookupProducts','listedFormulaSources'].map(n=>read('src/data/'+n+'.json')));
const {ready}=bridge.buildListedBridge(retail,[...expansion.products,...base.products],[...(expansion.discontinued??[]),...(base.discontinued??[])],sources,scopeCheck);
test('seven listed products traverse exact parser, real publisher, and unchanged qualification gate',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'listed-formula-'));
  try{
    const report=join(dir,'review.json'),out=join(dir,'verified.json'),archive=join(dir,'archive.json');
    const checkedAt='2026-12-05T12:00:00Z';
    const rows={};
    for(const p of ready){
      const html='<table><tr><th>제품명</th><td>'+p.name+'</td></tr><tr><th>용량</th><td>'+p.volume+'</td></tr><tr><th>전성분</th><td>정제수, 글리세린, 판테놀, 알란토인, 베타인</td></tr></table>';
      const result=analyzeOfficialFormula(html,p);
      assert.equal(result.status,'formula_analysis_ready_for_review');
      for(const bad of [html.replace('<td>'+p.volume+'</td>','<td>999ml</td>'),html.replace('전성분','주요성분')])assert.equal(analyzeOfficialFormula(bad,p).status,'full_formula_or_identity_unconfirmed');
      rows[p.id]={...result,name:p.name,volume:p.volume,officialUrl:p.officialUrl,attemptedAt:checkedAt};
    }
    assert.ok(ready.length>=7);
    const save=async products=>writeFile(report,JSON.stringify({scope:'ingredient_signals_pending_product_fit_review',checkedAt,products}));
    const run=()=>execFileSync(process.execPath,['scripts/publish-survey-formulas.mjs',report,'src/data/routineLookupExpansion.json',out],{env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
    await save(rows);run();
    const verified=await read(out);
    assert.deepEqual(Object.keys(verified).sort(),Object.keys(rows).sort());
    for(const p of ready){assert.equal(verified[p.id].sourceUrl,p.officialUrl);assert.equal(verified[p.id].volume,p.volume);}
    const listings=qualificationListings(base,expansion,retail,sources);
    const results=evaluateBatch({listings,formulas:verified,approvals:[],evidenceById:{},scopeCheck});
    assert.equal(results.length,ready.length);
    assert.ok(results.every(r=>r.status==='hold'));
    const p=ready[0];
    await save({...rows,[p.id]:{...rows[p.id],status:'full_formula_or_identity_unconfirmed',attemptedAt:'2026-12-05T13:00:00Z'}});run();
    assert.equal((await read(out))[p.id],undefined);
    assert.equal((await read(archive)).products[p.id].currentlyActive,false);
    await save(rows);run();
    assert.equal((await read(out))[p.id],undefined,'older evidence cannot release a hold');
    await save({...rows,[p.id]:{...rows[p.id],hash:'invalid',attemptedAt:'2026-12-05T14:00:00Z'}});run();
    assert.equal((await read(out))[p.id],undefined,'invalid hash cannot publish');
  }finally{await rm(dir,{recursive:true,force:true});}
});
