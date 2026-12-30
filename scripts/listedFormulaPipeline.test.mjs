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
    // Reviewed Purito products require the actual Korean statutory identity
    // fields; a generic three-row mock is deliberately insufficient.
    const puritoFixtures = new Map([
    ['listed:086400a1745c1b1811423eeb', { name: '퓨리토 원더 릴리프 센텔라 토너 언센티드', heading: '원더 릴리프 센텔라 토너 언센티드', volume: '200 mL / 30 mL', manufacturer: '옥시젠디벨롭먼트(주)', ingredients: ["정제수","부틸렌글라이콜","펜틸렌글라이콜","다이프로필렌글라이콜","1,2-헥산다이올","병풀추출물(6,000 ppm)","소듐하이알루로네이트","판테놀","마데카소사이드","아시아티코사이드","마데카식애씨드","아시아틱애씨드","트레할로오스","카보머","알란토인","알지닌","에틸헥실글리세린","다이소듐이디티에이","쇠비름추출물"] }],
    ['listed:8664c330f89ee9f6ac14078e', { name: '퓨리토 오트 피디알엔 젠틀 리파이닝 토너', heading: '오트 피디알엔 젠틀 리파이닝 토너', volume: '200 mL', manufacturer: '나우코스(주)', ingredients: ["귀리씨수(80%)","정제수","메도우폼씨오일","부틸렌글라이콜","1,2-헥산다이올","하이드록시아세토페논","하이드로제네이티드레시틴","폴리글리세릴-3메틸글루코오스다이스테아레이트","폴리글리세릴-10올리에이트","글리세린","판테놀","다이포타슘글리시리제이트","귀리추출물(130 ppm)","베타-글루칸(40 ppm)","소듐파이테이트","소듐디엔에이(5 ppm)","에틸헥실글리세린","알지닌","시트릭애씨드"] }],
    ]);
    for(const p of parserReady){
      const generic='<table><tr><th>제품명</th><td>'+p.name+'</td></tr><tr><th>용량</th><td>'+p.volume+'</td></tr><tr><th>전성분</th><td>정제수, 글리세린, 판테놀, 알란토인, 베타인</td></tr></table>';
      const exact=puritoFixtures.get(p.id);
      const row=(k,v)=>'<tr><th>'+k+'</th><td>'+v+'</td></tr>';
      const label=exact?'화장품법에 따라 기재•표시하여야 하는 모든 성분':'전성분';
      const declaredSize=exact?exact.volume:p.volume;
      const html=exact?'<h1>'+exact.heading+'</h1><table class="product-single__abstract-data">'+
        row('제품명',exact.name)+row('용량 및 중량',declaredSize)+row('제조국','대한민국')+
        row('화장품책임판매업자 및 화장품제조업자','하이네이처(주) / '+exact.manufacturer)+
        row(label,exact.ingredients.join(', '))+'</table>':generic;
      if(exact) assert.equal(analyzeOfficialFormula(generic,p).status,'full_formula_or_identity_unconfirmed',p.id);
      const result=analyzeOfficialFormula(html,p);
      assert.equal(result.status,'formula_analysis_ready_for_review',p.id);
      if(exact) assert.deepEqual(result.ingredients,exact.ingredients,p.id);
      for(const bad of [html.replace('<td>'+declaredSize+'</td>','<td>999ml</td>'),html.replace(label,'주요성분')])assert.equal(analyzeOfficialFormula(bad,p).status,'full_formula_or_identity_unconfirmed',p.id);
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
