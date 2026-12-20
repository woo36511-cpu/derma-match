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
import {formulaHash} from './formula-review-safety.mjs';
import {reviewedFormulaOptionEvidence} from './reviewed-formula-option-evidence.mjs';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const [retail,expansion,base,sources]=await Promise.all(['retailRoutineLookup','routineLookupExpansion','routineLookupProducts','listedFormulaSources'].map(n=>read('src/data/'+n+'.json')));
const {ready}=bridge.buildListedBridge(retail,[...expansion.products,...base.products],[...(expansion.discontinued??[]),...(base.discontinued??[])],sources,scopeCheck);

test('reviewed domestic option evidence can continue without an offer size or a second formula record',()=>{
  const id='listed:aaaaaaaaaaaaaaaaaaaaaaaa';
  const lookupId='lookup:example:1';
  const offer={id,name:'Example Serum',brand:'Example',category:'serum',listingUrl:'https://shop.example/offer'};
  const officialUrl='https://brand.example/product/1';
  const canonical={...offer,id:lookupId,volume:'100ml',officialUrl};
  const saved={...canonical,sourceUrl:officialUrl,ingredients:['정제수','글리세린'],checkedAt:'2026-12-01T00:00:00Z'};
  const proof={
    lookupId,referenceOfficialUrl:officialUrl,offerOfficialUrl:officialUrl,domesticVersion:'KR version 2026-12',offerVolume:null,
    ingredientHash:formulaHash(saved.ingredients),checkedAt:'2026-12-02T00:00:00Z',
    basis:'manufacturer_confirms_same_domestic_formula',evidenceUrls:['https://brand.example/formula-confirmation'],
  };
  const source={...offer,sourceMarket:'KR',officialUrl,identityReference:'https://brand.example/offer',sameDomesticFormula:proof};
  const context={source,lookupById:new Map([[lookupId,canonical]]),verified:{[lookupId]:saved},now:Date.parse('2026-12-13T00:00:00Z')};
  const original=structuredClone(offer);
  for(const volume of [undefined,'100ml / 200ml']){
    const result=reviewedFormulaOptionEvidence({...offer,volume},{
      ...context,source:{...source,sameDomesticFormula:{...proof,offerVolume:volume??null}},
    });
    assert.equal(result.status,'reviewed_same_domestic_formula_evidence_available');
    assert.equal(result.volume,volume??null);
    assert.equal(result.listingUrl,offer.listingUrl);
    assert.equal(result.formulaEvidenceReference.ingredientHash,proof.ingredientHash);
    assert.equal(result.ingredients,undefined);
    assert.equal(result.formulaLookupId,undefined);
  }
  assert.deepEqual(offer,original);
  assert.deepEqual(Object.keys(context.verified),[lookupId]);
  assert.equal(bridge.buildListedBridge([offer],[canonical],[],{[id]:source}).ready.length,0);
  assert.equal(reviewedFormulaOptionEvidence(offer,{
    ...context,archive:{[id]:{latestRecheck:{failureReason:'formula_hash_changed'}}},
  }),null);
  assert.equal(reviewedFormulaOptionEvidence(offer,{
    ...context,reports:new Map([[id,{failureReason:'ingredient_declarations_conflicting'}]]),
  }),null);
  assert.equal(reviewedFormulaOptionEvidence(offer,{
    ...context,archive:{[lookupId]:{latestRecheck:{attemptedAt:'2026-12-03T00:00:00Z'}}},
  }),null);
  for(const changed of [
    {...proof,domesticVersion:''},
    {...proof,ingredientHash:'stale-hash'},
    {...proof,basis:'matching_ingredient_order'},
    {...proof,basis:'reviewed_full_declarations_with_shared_version_reference',evidenceUrls:[officialUrl,offer.listingUrl]},
  ]){
    assert.equal(reviewedFormulaOptionEvidence(offer,{...context,source:{...source,sameDomesticFormula:changed}}),null);
  }
  const twoReviewedDeclarations={...proof,basis:'reviewed_full_declarations_with_shared_version_reference',
    evidenceUrls:[officialUrl,offer.listingUrl],versionReference:'https://brand.example/versions/2026-12'};
  assert.ok(reviewedFormulaOptionEvidence(offer,{...context,source:{...source,sameDomesticFormula:twoReviewedDeclarations}}));
  assert.equal(reviewedFormulaOptionEvidence({...offer,sourceMarket:'US'},context),null);
  assert.equal(reviewedFormulaOptionEvidence({...offer,category:'toner'},context),null);
  assert.equal(reviewedFormulaOptionEvidence({...offer,listingUrl:'https://shop.example/renewed'},context),null);
  assert.equal(reviewedFormulaOptionEvidence(offer,{...context,source:{...source,officialUrl:'https://brand.example/renewed'} }),null);
  assert.equal(reviewedFormulaOptionEvidence({...offer,volume:'50ml / 70ml'},context),null);
  assert.equal(reviewedFormulaOptionEvidence(offer,{...context,discontinued:new Set([lookupId])}),null);
});
test('reviewed products with disclosed size traverse exact parser, real publisher, and unchanged qualification gate',async()=>{
  const parserReady=ready.filter(product=>product.volume);
  assert.ok(ready.some(product=>product.id==='listed:cedc9a009b53c9fb125ca0e4'&&product.volume===undefined));
  const dir=await mkdtemp(join(tmpdir(),'listed-formula-'));
  try{
    const report=join(dir,'review.json'),out=join(dir,'verified.json'),archive=join(dir,'archive.json');
    const checkedAt='2026-12-05T12:00:00Z';
    const rows={};
    for(const p of parserReady){
      const html='<table><tr><th>제품명</th><td>'+p.name+'</td></tr><tr><th>용량</th><td>'+p.volume+'</td></tr><tr><th>전성분</th><td>정제수, 글리세린, 판테놀, 알란토인, 베타인</td></tr></table>';
      const result=analyzeOfficialFormula(html,p);
      assert.equal(result.status,'formula_analysis_ready_for_review');
      for(const bad of [html.replace('<td>'+p.volume+'</td>','<td>999ml</td>'),html.replace('전성분','주요성분')])assert.equal(analyzeOfficialFormula(bad,p).status,'full_formula_or_identity_unconfirmed');
      rows[p.id]={...result,name:p.name,volume:p.volume,officialUrl:p.officialUrl,attemptedAt:checkedAt};
    }
    assert.ok(parserReady.length>=7);
    const save=async products=>writeFile(report,JSON.stringify({scope:'ingredient_signals_pending_product_fit_review',checkedAt,products}));
    const run=()=>execFileSync(process.execPath,['scripts/publish-survey-formulas.mjs',report,'src/data/routineLookupExpansion.json',out],{env:{...process.env,ROUTINE_FORMULA_RECHECK_ARCHIVE:archive}});
    await save(rows);run();
    const verified=await read(out);
    assert.deepEqual(Object.keys(verified).sort(),Object.keys(rows).sort());
    for(const p of parserReady){assert.equal(verified[p.id].sourceUrl,p.officialUrl);assert.equal(verified[p.id].volume,p.volume);}
    const listings=qualificationListings(base,expansion,retail,sources);
    const results=evaluateBatch({listings,formulas:verified,approvals:[],evidenceById:{},scopeCheck});
    assert.equal(results.length,parserReady.length);
    assert.ok(results.every(r=>r.status==='hold'));
    const p=parserReady[0];
    await save({...rows,[p.id]:{...rows[p.id],status:'full_formula_or_identity_unconfirmed',attemptedAt:'2026-12-05T13:00:00Z'}});run();
    assert.equal((await read(out))[p.id],undefined);
    assert.equal((await read(archive)).products[p.id].currentlyActive,false);
    await save(rows);run();
    assert.equal((await read(out))[p.id],undefined,'older evidence cannot release a hold');
    await save({...rows,[p.id]:{...rows[p.id],hash:'invalid',attemptedAt:'2026-12-05T14:00:00Z'}});run();
    assert.equal((await read(out))[p.id],undefined,'invalid hash cannot publish');
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('volume hints are research-only and reviewed exact identity may fill missing size without rewriting IDs',()=>{
  const id='listed:aaaaaaaaaaaaaaaaaaaaaaaa';
  const row={id,name:'Example serum 100ml',brand:'Example',category:'serum',listingUrl:'https://shop.example/item/1',sourceMarket:'KR'};
  const source={...row,volume:'100 mL',officialUrl:'https://brand.example/product/1',identityReference:'https://brand.example/product/1'};
  const run=(p,s)=>bridge.buildListedBridge([p],[],[],s?{[id]:s}:{},()=>null);
  assert.equal(bridge.normalizeVolume('100㎖'),'100ml');
  assert.equal(bridge.normalizeVolume(' 50 그램 '),'50g');
  assert.equal(bridge.titleVolumeHint('Example serum 100ml, 1개'),'100ml');
  for(const name of ['Example 100ml + 200ml','Example 100ml x 2','Example 100ml 세트'])assert.equal(bridge.titleVolumeHint(name),null);
  const original=structuredClone(row);
  const missing=run(row,null);
  assert.equal(missing.rows[0].volumeHint,'100ml');
  assert.equal(missing.ready.length,0);
  const matched=run(row,source);
  assert.equal(matched.ready[0].volume,'100ml');
  assert.equal(matched.ready[0].id,id);
  assert.deepEqual(row,original);
  assert.equal(run(row,{...source,volume:'200ml'}).ready.length,0);
  assert.equal(run(row,{...source,identityReference:undefined}).ready.length,0);
  assert.equal(run({...row,volume:'200ml'},source).ready.length,0);
  assert.equal(run({...row,volume:'100㎖'},source).ready[0].volume,'100ml');
  assert.equal(run({...row,volume:'70매'},source).ready.length,0);
});
