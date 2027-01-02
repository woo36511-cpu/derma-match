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
    ["listed:6ecd42abffa6a7ad7fc98a7d", {"name":"퓨리토 오트 인 젠틀 익스폴레이팅 페이스 클렌저","heading":"오트 인 젠틀 익스폴레이팅 페이스 클렌저","volume":"150 mL","manufacturer":"한국콜마(주)","ingredients":["글리세린","소듐코코일이세티오네이트","귀리씨수(92,000 ppm)","정제수","스위트아몬드씨드케이크","하이드록시프로필스타치포스페이트","소듐메틸코코일타우레이트","1,2-헥산다이올","귀리커넬가루(21,000 ppm)","옥수수전분","카올린","소듐클로라이드","부틸렌글라이콜","헥토라이트","에틸헥실글리세린","변성알코올","셀룰로오스","소듐코코일글라이시네이트","소듐라우로일글루타메이트","해바라기씨오일","옥수수배아오일","카프릴릭/카프릭트라이글리세라이드","글리세릴베헤네이트/에이코사디오에이트","글리세릴스테아레이트","글리세릴스테아레이트에스이","폴리글리세릴-10베헤네이트/에이코사디오에이트","황벽나무껍질추출물","덱스트린","카카오씨추출물","귀리커넬추출물(22 ppm)","다이포타슘글리시리제이트","스쿠알란","판테놀","소듐하이알루로네이트크로스폴리머","소듐벤조에이트","락토바실러스발효물","포타슘솔베이트","소듐파이테이트","다이프로필렌글라이콜","시트릭애씨드","펜틸렌글라이콜","쌀전분","귀리펩타이드(0.1 ppm)","밀펩타이드(0.1 ppm)","콩폴리펩타이드(0.1 ppm)","트라이프로필렌글라이콜","다이메틸아이소소바이드","소듐디엔에이","베타-글루칸","펜타에리스리틸테트라-다이-t-부틸하이드록시하이드로신나메이트"]}],
    ["listed:2b62882fc63c04dbcc79bd05", {"name":"퓨리토 오트 인 카밍 젤 크림","heading":"오트 인 카밍 젤 크림","volume":"100 mL","manufacturer":"(주)엠엘에스","ingredients":["귀리씨수(77%)","부틸렌글라이콜","글리세린","2,3-부탄다이올","1,2-헥산다이올","정제수","암모늄아크릴로일다이메틸타우레이트/브이피코폴리머","스쿠알란","하이드록시아세토페논","카보머","다이포타슘글리시리제이트","판테놀","트로메타민","에틸헥실글리세린","이눌린라우릴카바메이트","소듐서팩틴","베타-글루칸"]}],
    ["listed:c7fa8bd286012d5700efd9a4", {"name":"퓨리토 원더 릴리프 센텔라 크림 언센티드","heading":"원더 릴리프 센텔라 크림 언센티드","volume":"50 mL / 15 mL","manufacturer":"옥시젠디벨롭먼트(주)","ingredients":["정제수","카프릴릭/카프릭트라이글리세라이드","마카다미아씨오일","스쿠알란","부틸렌글라이콜","세테아릴알코올","글리세린","병풀추출물(29,891 ppm)","나이아신아마이드","1,2-헥산다이올","포타슘세틸포스페이트","세라마이드엔피","마데카식애씨드","아시아티코사이드","아시아틱애씨드","베헤닉애씨드","베타인","트로메타민","시어버터","하이드로제네이티드레시틴","팔미틱애씨드","스테아릭애씨드","카프릴릴글라이콜","칸디다 봄비콜라/글루코오스/메틸레이프씨데이트발효물","카보머","잔탄검","하이드록시에틸셀룰로오스","쌀배아오일","코코넛야자오일","소듐카보머","아데노신","피토스핑고신","미리스틱애씨드","아라키딕애씨드","흰목이버섯추출물","들깨추출물","소듐하이알루로네이트","베타-글루칸"]}],
    ]);
    // Historical exact-layout test data is independent of the staged active registry.
    // Held IDs must still exercise parser and publisher safety without being reactivated.
    const savedFormulas={
      ...(await read('scripts/fixtures/exact-reviewed-formula-declarations.json')).products,
      ...(await read('scripts/fixtures/exact-offer-formula-declarations.json')).products,
    };
    const offerLayouts=new Map((await read('scripts/formula-extraction/reviewed-products.json'))
      .filter(rule=>['phymongsheOffer','wellageOffer'].includes(rule.adapter)).map(rule=>[rule.id,rule]));
    // These exact domestic SKUs expose their full lists outside the generic
    // three-row disclosure. Exercise the observed markup in the publisher test.
    const tirtirLayouts=new Map([
      ['listed:23950c7ee5affa8c72eb1875','(주)코스메카코리아'],
      ['listed:302aedba03a115ed2b23d617','한국콜마(주)'],
      ['listed:87509a2bbe515c1afc5ec6f1','(주)나우코스'],
      ['listed:e972964b67202a31dd74ff30','한국콜마(주)'],
      ['listed:ed135ebf4001a0c2321dc758','(주)코스메카코리아'],
      ['listed:ef724275c097013ff9dd05af','(주)에코먼트'],
    ]);
    const kopherLayouts=new Map([
      ['listed:448902b325999e9466252262',{name:'코페르 글로우 케어 B3 토너',metric:'200mL',dual:'200mL / 6.76 FL. OZ.',label:'용량 및 중량'}],
      ['listed:a6d543b36c3f02cd26ae2f41',{name:'코페르 루미너스 듀이 세럼',metric:'29g',dual:'29g / 1.02 oz.',label:'용량 및 중량'}],
      ['listed:af79771b62531b11cf43fa2f',{name:'코페르 큐리페어 밸런스 에멀전',metric:'200mL',dual:'200mL / 6.76 FL. OZ.',label:'용량 및 중량'}],
      ['listed:f43f0f24c13dc2fd3def5313',{name:'코페르 큐리페어 하이드레이팅 클렌징 밀크',metric:'200mL',dual:'200 mL / 6.76 fl. oz.',label:'용량 또는 중량'}],
    ]);
    for(const p of parserReady){
      const generic='<table><tr><th>제품명</th><td>'+p.name+'</td></tr><tr><th>용량</th><td>'+p.volume+'</td></tr><tr><th>전성분</th><td>정제수, 글리세린, 판테놀, 알란토인, 베타인</td></tr></table>';
      const exact=puritoFixtures.get(p.id);
      const row=(k,v)=>'<tr><th>'+k+'</th><td>'+v+'</td></tr>';
      const label=exact?'화장품법에 따라 기재•표시하여야 하는 모든 성분':'전성분';
      const declaredSize=exact?exact.volume:p.volume;
      let html=exact?'<h1>'+exact.heading+'</h1><table class="product-single__abstract-data">'+
        row('제품명',exact.name)+row('용량 및 중량',declaredSize)+row('제조국','대한민국')+
        row('화장품책임판매업자 및 화장품제조업자','하이네이처(주) / '+exact.manufacturer)+
        row(label,exact.ingredients.join(', '))+'</table>':generic;
      const manufacturer=tirtirLayouts.get(p.id);
      const ultraV=p.id==='listed:ad2c21b50aca72b095d2b402';
      const kopher=kopherLayouts.get(p.id);
      const natureLayouts=new Map([
        ['listed:c5fbfbab9ee2b2819a452f7d',['루트베리어 하이드로 토너','용량/사이즈','b']],
        ['listed:26dcabf5db4dd8d196f5c1a5',['루트베리어 리페어 세럼','용량 또는 중량','p']],
        ['listed:362e13595101911d2e2eb6e0',['루트베리어 컴포트 크림','용량/사이즈','b']],
      ]);
      const nature=natureLayouts.get(p.id);
      const offer=offerLayouts.get(p.id);
      const original=savedFormulas[p.id];
      const originalIngredients=original?.ingredients;
      if(manufacturer||ultraV||kopher||nature||offer){
        assert.ok(original,p.id);
        assert.equal(original.sourceUrl,p.officialUrl,p.id);
        assert.equal(original.volume,p.volume,p.id);
        assert.equal(formulaHash(originalIngredients),original.ingredientHash,p.id);
      }
      if(manufacturer){
        const canonical=new URL(p.officialUrl).pathname.replace(/category\/\d+\/display\/1\/$/u,'');
        const salesName=p.sourceProductId==='2032'
          ? '비타 글루타치온 3X 클렌징 오일 투 폼' : p.name.replace(/^티르티르 /u,'');
        html=`<meta property="og:url" content="https://tirtir.co.kr${canonical}">
          <table>${row('상품명',salesName)}${row('제품명',p.name)}${row('용량 및 중량',p.volume)}
          ${row('제조국','대한민국')}${row('책임판매업자 및 제조자','(주)티르티르 / '+manufacturer)}</table>
          <div id="info_accordion"><div class="accordion_title"><p class="accordion_title_text">전성분</p></div>
          <div class="accordion_content"><div class="accordion_content_text">${originalIngredients.join(', ')}</div></div></div>`;
      } else if(ultraV){
        html=`<link rel="canonical" href="https://uvdrk.co.kr/goods/goods_view.php?goodsNo=1000000043">
          <div class="item_detail_tit"><h3>리뉴덤 플러스 50ml</h3></div>
          <table class="left_table_type"><tr><th>용량 및 중량</th><td>${p.volume}</td><th>제품 주요 사양</th><td>모든 피부타입</td></tr>
          <tr><th>제조업자 및 제조판매업자</th><td>제조업자:(주)뉴앤뉴 / 제조판매업자:(주)유브이디알케이</td>
          <th>제조국</th><td>대한민국</td></tr>
          <tr><th>전성분</th><td colspan="3">${originalIngredients.slice(0,29).join(', ')}</td></tr>
          <tr><th></th><td colspan="3">${originalIngredients.slice(29).join(', ')}</td></tr></table>`;
      }
      if(kopher){
        const canonical=p.officialUrl.replace(/category\/\d+\/display\/1\/$/u,'');
        html=`<meta property="og:url" content="${canonical}"><table>${row('용량',kopher.metric)}</table>
          <table>${row('제품명',kopher.name)}${row(kopher.label,kopher.dual)}
          ${row('화장품책임판매업자','(주)베스트이노베이션')}
          <tr><td colspan="2" class="kp-ing"><h3>전성분</h3><p>${originalIngredients.join(', ')}</p></td></tr></table>`;
      }
      if(nature){
        const [name,sizeLabel,tag]=nature;
        assert.equal(p.sourceProductId,sources[p.id].sourceProductId,p.id);
        const title=p.sourceProductId==='15350'?'[NEW] '+name:name;
        const button='<a href="javascript:void(0)" onclick="NR.openPop(\'.popup-product-compose\')">전성분 상세보기</a>';
        html=`<meta property="og:url" content="${p.officialUrl}"><meta property="og:title" content="${title}">
          <table class="product-table">${row('용량/사이즈',p.volume)}</table>
          <div class="product-detail-noticeinfo"><table class="deliverinfo-table">
          ${row('상품명',name)}${row('제조국','한국')}${row('화장품제조업자','코스맥스')}${row('화장품책임판매업자','네이처리퍼블릭')}
          ${row(sizeLabel,p.volume)}${row('전성분',button)}</table></div>
          <div class="popup-window popup-product-compose"><div class="popup-content"><p class="title">${title}</p>
          <div class="product-compose"><${tag}>${originalIngredients.join(',')}</${tag}></div></div></div>`;
      }
      if(offer){
        const canonical=offer.url.replace(/category\/\d+\/display\/1\/$/u,'')
          .replace('https://m.','https://').replace('https://www.','https://');
        const phy=offer.adapter==='phymongsheOffer';
        const full=originalIngredients.join(', ');
        html=`<meta property="og:url" content="${canonical}"><table>
          ${row('상품명',offer.offer)}${row('제품명',offer.legal)}${row('용량',p.volume)}
          ${row('제조국','한국')}${row(phy?'화장품책임판매업자':'책임판매업자',offer.seller)}
          ${phy?row(label,full):row('상품간략설명',full)}</table>`+
          (phy?'':`<div class="prod_info_wrap"><h1>전성분</h1><p>${full}</p></div>`);
      }
      if(exact||manufacturer||ultraV||kopher||nature||offer) assert.equal(analyzeOfficialFormula(generic,p).status,'full_formula_or_identity_unconfirmed',p.id);
      const result=analyzeOfficialFormula(html,p);
      assert.equal(result.status,'formula_analysis_ready_for_review',p.id);
      if(exact) assert.deepEqual(result.ingredients,exact.ingredients,p.id);
      if(manufacturer||ultraV||kopher||nature||offer){
        assert.deepEqual(result.ingredients,originalIngredients,p.id);
        assert.equal(result.hash,formulaHash(originalIngredients),p.id);
      }
      for(const bad of [html.replace('<td>'+(kopher?.metric??declaredSize)+'</td>','<td>999ml</td>'),html.replace(label,'주요성분')])assert.equal(analyzeOfficialFormula(bad,p).status,'full_formula_or_identity_unconfirmed',p.id);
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
