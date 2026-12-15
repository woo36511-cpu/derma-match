import officialFormats from '../data/cleanserOfficialFormats.json';
import { classifyCleanser, groupRankedCleansers } from './cleanserTaxonomy';
const cases = [["클렌징밀크","milk"],["클렌징폼","foam"],["버블 폼 클렌저","bubble"],["클렌징 젤","gel"],["젤 투 폼 클렌저","gel_to_foam"],["오일 투 폼","oil_to_foam"],["팩 투 폼 클렌저","pack_to_foam"],["미셀라 클렌징 워터","water"],["클렌징 오일","oil"],["클렌징 크림","cream"],["파우더 워시","powder"],["세안 비누","soap_bar"],["신데트바","syndet_bar"],["스크럽 클렌저","scrub"],["클렌징 티슈","wipe"],["리퀴드 클렌저","liquid"],["약산성 효소 클렌저","unknown"],["클렌징밤","excluded_balm"],["클렌징 밀크 클렌징 오일","unknown"],["아로마티카 포어 클리어링 폼","foam"]];
test.each(cases)('%s -> %s', (name, expected) => {
  expect(classifyCleanser({category:'cleanser',name}).subCategory).toBe(expected);
});
test('legacy categories, conflicts and out-of-scope products',()=>{
  expect(classifyCleanser({category:'cleansing_milk',name:'제품'}).subCategory).toBe('milk');
  expect(classifyCleanser({category:'cleansing_milk',name:'클렌징오일'}).classificationBasis).toBe('conflict');
  expect(classifyCleanser({category:'serum',name:'클렌징폼'})).toBeNull();
});
test('grouping preserves ranking and never promotes or duplicates products',()=>{
  const rows=[{id:1,category:'cleanser',name:'클렌징폼'},{id:2,category:'cleanser',name:'클렌징밀크'},{id:3,category:'cleanser',name:'클렌징폼'},{id:4,category:'cleanser',name:'클렌징밤'}];
  expect(groupRankedCleansers(rows)).toEqual({foam:[rows[0],rows[2]],milk:[rows[1]]});
});

test('official format rows match exact catalog identity only',()=>{
 for(const r of Object.values(officialFormats)){
  const p={id:r.id,name:r.name,category:'cleanser',volume:r.volume,officialUrl:r.sourceUrl};
  expect(classifyCleanser(p)).toEqual({subCategory:r.subCategory,classificationBasis:'official_format_reviewed'});
  expect(classifyCleanser({...p,id:'unrelated'}).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({...p,volume:'999ml'}).classificationBasis).not.toBe('official_format_reviewed');
  expect(classifyCleanser({...p,officialUrl:'https://example.com/product'}).classificationBasis).not.toBe('official_format_reviewed');
 }
});

// Record-only additions must exercise the cleanser audit and actual exact-identity classifier.
test('SKIN1004 official foam records have no performance or approval effect',()=>{
  for(const id of ['lookup:skin1004:272','lookup:skin1004:330']){
    const r=officialFormats[id];
    expect(r.subCategory).toBe('foam');
    expect(r.approvalEffect).toBe('none');
    expect(r.performance).toBeUndefined();
    expect(classifyCleanser({id,name:r.name,volume:r.volume,officialUrl:r.sourceUrl,category:'cleanser'})).toEqual({subCategory:'foam',classificationBasis:'official_format_reviewed'});
  }
});

test('exact reviewed listed official pages classify without a formula or officialUrl, and never override conflicting identity',()=>{
  for(const id of ['listed:52e0a1810f6e917ff126a6a1','listed:cf4e3d5264c40fd92538148e']){
    const r=officialFormats[id];
    const p={id,name:r.name,volume:r.volume,listingUrl:r.sourceUrl,category:'cleanser'};
    expect(classifyCleanser(p)).toEqual({subCategory:r.subCategory,classificationBasis:'official_format_reviewed'});
    expect(classifyCleanser({...p,listingUrl:'https://example.com/retailer'}).subCategory).toBe('unknown');
    expect(classifyCleanser({...p,volume:'400ml'}).subCategory).toBe('unknown');
    expect(classifyCleanser({...p,id:'listed:unrelated',legacyLookupIds:[id]}).subCategory).toBe('unknown');
    expect(classifyCleanser({...p,officialUrl:'https://example.com/different'}).subCategory).toBe('unknown');
    expect(r.approvalEffect).toBe('none');
    expect(r.performance).toBeUndefined();
  }
});

// A marketed tteoksop form must remain distinct from soap chemistry and foaming action.
test('tteoksop names are candidates, not verified soap or performance',()=>{
  expect(classifyCleanser({category:'cleanser',name:'아렌시아 떡솝 클렌저'})).toEqual({subCategory:'tteoksop',classificationBasis:'name_candidate'});
  expect(classifyCleanser({category:'cleanser',name:'찹쌀떡솝 클렌저'}).subCategory).toBe('tteoksop');
  expect(classifyCleanser({category:'cleanser',name:'떡솝 클렌징밤'}).subCategory).toBe('excluded_balm');
  expect(classifyCleanser({category:'cleanser',name:'팩솝 클렌저'}).subCategory).toBe('unknown');
  expect(classifyCleanser({category:'cleanser',name:'떡솝 클렌징 폼'}).classificationBasis).toBe('conflict');
  expect(classifyCleanser({category:'serum',name:'떡솝'})).toBeNull();
});
test('four exact domestic tteoksop records only affect descriptive classification',()=>{
  for(const id of ["lookup:arencia:42","lookup:arencia:48","lookup:arencia:78","listed:ef30bf3596567d1f5c2109cf"]){
    const r=officialFormats[id];
    const p={id,name:r.name,volume:r.volume,category:'cleanser',officialUrl:r.sourceUrl};
    expect(classifyCleanser(p)).toEqual({subCategory:'tteoksop',classificationBasis:'official_format_reviewed'});
    expect(classifyCleanser({...p,volume:'15g'}).classificationBasis).toBe('name_candidate');
    expect(classifyCleanser({...p,id:'unrelated'}).classificationBasis).toBe('name_candidate');
    expect(r.approvalEffect).toBe('none');expect(r.performance).toBeUndefined();
  }
});


test('reviewed transition format reaches the exact official identity gate',()=>{
  const r=officialFormats['listed:c2bb5076259a77f5b5de3386'];
  const p={id:r.id,name:r.name,volume:r.volume,listingUrl:r.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual({subCategory:'pack_to_foam',classificationBasis:'official_format_reviewed'});
  for(const invalid of [{id:'listed:unrelated'},{volume:'150g'},{listingUrl:'https://example.com/retailer'},{officialUrl:'https://example.com/other'}]){
    expect(classifyCleanser({...p,...invalid})).toEqual({subCategory:'pack_to_foam',classificationBasis:'name_candidate'});
  }
  expect(classifyCleanser({...p,category:'cleansing_oil'}).classificationBasis).toBe('conflict');
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
  expect(r.approvalEffect).toBe('none');expect(r.performance).toBeUndefined();
});

test('official pre-foamed and pack-to-foam directions resolve previously unconfirmed formats without approval effects',()=>{
  for(const [id,subCategory] of [['lookup:aestura:1007','bubble'],['lookup:aromatica:2421','pack_to_foam']]){
    const row=officialFormats[id];
    const p={id,name:row.name,volume:row.volume,officialUrl:row.sourceUrl,category:'cleanser'};
    expect(classifyCleanser(p)).toEqual({subCategory,classificationBasis:'official_format_reviewed'});
    expect(classifyCleanser({...p,id:'unrelated'})).toEqual({subCategory:'unknown',classificationBasis:'unconfirmed'});
    expect(classifyCleanser({...p,volume:'999ml'}).classificationBasis).not.toBe('official_format_reviewed');
    expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
    expect(row.approvalEffect).toBe('none');
    expect(row.performance).toBeUndefined();
  }
});

test('Illiyoon two independently reviewed bubble cleanser sizes retain separate exact identities',()=>{
  for(const [id,name,volume,prdSeq] of [
    ['lookup:aestura:1152','에스트라 일리윤 베리어 리커버리 버블 클렌저','150ml','1152'],
    ['lookup:aestura:1153','에스트라 일리윤 베리어 리커버리 버블클렌저','400ml','1153'],
  ]){
    const p={id,name,volume,officialUrl:'https://www.aestura.com/web/product/view.do?prdSeq='+prdSeq,category:'cleanser'};
    expect(classifyCleanser(p)).toEqual({subCategory:'bubble',classificationBasis:'official_format_reviewed'});
    expect(classifyCleanser({...p,volume:volume==='150ml'?'400ml':'150ml'}).classificationBasis).not.toBe('official_format_reviewed');
    expect(classifyCleanser({...p,officialUrl:'https://www.aestura.com/web/product/view.do?prdSeq='+(prdSeq==='1152'?'1153':'1152')}).classificationBasis).not.toBe('official_format_reviewed');
    expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
    expect(officialFormats[id].approvalEffect).toBe('none');
    expect(officialFormats[id].performance).toBeUndefined();
  }
});

test('reviewed micellar lotion and mousse use exact identity and do not affect approval',()=>{
  for(const [id,subCategory] of [["lookup:embryolisse:15","water"],["lookup:neogen:1127","bubble"]]){
    const r=officialFormats[id];
    const p={id,name:r.name,volume:r.volume,officialUrl:r.sourceUrl,category:'cleanser'};
    expect(classifyCleanser(p)).toEqual({subCategory,classificationBasis:'official_format_reviewed'});
    for(const invalid of [{id:'unrelated'},{volume:'999ml'},{officialUrl:'https://example.com/other'},{name:'다른 클렌저'}]){
      expect(classifyCleanser({...p,...invalid}).classificationBasis).not.toBe('official_format_reviewed');
    }
    expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
    expect(r.approvalEffect).toBe('none');
    expect(r.performance).toBeUndefined();
  }
});

test('Dr.Different pump foam directions are exact variant metadata, not efficacy',()=>{
  for(const [id,other] of [['lookup:drdifferent:28','lookup:drdifferent:29'],['lookup:drdifferent:29','lookup:drdifferent:28']]){
    const r=officialFormats[id],o=officialFormats[other];
    const p={id,name:r.name,volume:r.volume,officialUrl:r.sourceUrl,category:'cleanser'};
    expect(classifyCleanser(p)).toEqual({subCategory:'bubble',classificationBasis:'official_format_reviewed'});
    for(const invalid of [{id:other},{name:o.name},{officialUrl:o.sourceUrl},{volume:'100ml'}]){
      expect(classifyCleanser({...p,...invalid})).toEqual({subCategory:'unknown',classificationBasis:'unconfirmed'});
    }
    expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
    expect(r.approvalEffect).toBe('none');
    expect(r.performance).toBeUndefined();
  }
});

test('Sensibio H2O 500ml standard bottle reviewed format is not pump or other size evidence',()=>{
  const r=officialFormats['lookup:bioderma:1257'];
  const p={id:r.id,name:r.name,volume:r.volume,officialUrl:r.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual({subCategory:'water',classificationBasis:'official_format_reviewed'});
  for(const invalid of [{id:'lookup:bioderma:unreviewed'},{name:'바이오더마 센시비오 H2O (펌프형)'},{volume:'250ml'},{officialUrl:'https://naosmall.kr/product/detail.html?product_no=1228'}]){
    expect(classifyCleanser({...p,...invalid})).toEqual({subCategory:'unknown',classificationBasis:'unconfirmed'});
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
  expect(r.approvalEffect).toBe('none');
  expect(r.performance).toBeUndefined();
});

test('three exact domestic cream and bubble formats do not infer performance',()=>{
  for(const [id,subCategory] of [["lookup:ariul:437","cream"],["lookup:belif:800","bubble"],["lookup:bonajour:94","bubble"]]){
    const r=officialFormats[id];
    const p={id,name:r.name,volume:r.volume,officialUrl:r.sourceUrl,category:'cleanser'};
    expect(classifyCleanser(p)).toEqual({subCategory,classificationBasis:'official_format_reviewed'});
    for(const invalid of [{id:'unrelated'},{name:'다른 클렌저'},{volume:'999ml'},{officialUrl:'https://example.com/other'}]){
      expect(classifyCleanser({...p,...invalid}).classificationBasis).not.toBe('official_format_reviewed');
    }
    expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
    expect(r.approvalEffect).toBe('none');
    expect(r.performance).toBeUndefined();
  }
});
test('confirmed balm-to-foam and English cleanser balm are excluded, but pump foam with night in its name is not',()=>{
  expect(classifyCleanser({id:'lookup:drceuracle:1529',category:'cleanser',name:'닥터슈라클 히알 리유쓰 멜팅 포밍 밤'}).subCategory).toBe('excluded_balm');
  expect(classifyCleanser({category:'cleanser',name:'Makeup Removing Cleanser Balm'}).subCategory).toBe('excluded_balm');
  const r=officialFormats['lookup:belif:800'];
  expect(classifyCleanser({id:r.id,category:'cleanser',name:r.name,volume:r.volume,officialUrl:r.sourceUrl}).subCategory).toBe('bubble');
});


test('Dewytree 60-pad official wipe format is exact descriptive metadata only',()=>{
  const r=officialFormats['lookup:dewytree:1121'];
  const p={id:r.id,name:r.name,volume:r.volume,officialUrl:r.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual({subCategory:'wipe',classificationBasis:'official_format_reviewed'});
  for(const invalid of [{id:'unrelated'},{name:'다른 클렌저'},{volume:'30매'},{officialUrl:'https://example.com/other'}]){
    expect(classifyCleanser({...p,...invalid}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
  expect(r.approvalEffect).toBe('none');expect(r.performance).toBeUndefined();
});


test('Sidmool Calendula 315g pump foam is exact descriptive metadata only',()=>{
  const r=officialFormats['lookup:sidmool:77008'];
  const p={id:r.id,name:r.name,volume:r.volume,officialUrl:r.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual({subCategory:'bubble',classificationBasis:'official_format_reviewed'});
  for(const invalid of [{id:'unrelated'},{name:'다른 클렌저'},{volume:'315ml'},{officialUrl:'https://www.sidmool.com/shop/shopdetail.html?branduid=77009'}]){
    expect(classifyCleanser({...p,...invalid})).not.toEqual({subCategory:'bubble',classificationBasis:'official_format_reviewed'});
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
  expect(r.approvalEffect).toBe('none');expect(r.performance).toBeUndefined();
});


test('Etude SoonJung 150ml whip pump foam is exact descriptive metadata only',()=>{
  const r=officialFormats['lookup:etude:42402'];
  const p={id:r.id,name:r.name,volume:r.volume,officialUrl:r.sourceUrl,category:'cleanser'};
  expect(classifyCleanser(p)).toEqual({subCategory:'bubble',classificationBasis:'official_format_reviewed'});
  for(const invalid of [{id:'unrelated'},{name:'다른 클렌저'},{volume:'250ml'},{officialUrl:'https://example.com/other'}]){
    expect(classifyCleanser({...p,...invalid})).toEqual({subCategory:'unknown',classificationBasis:'unconfirmed'});
  }
  expect(classifyCleanser({...p,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
  expect(r.approvalEffect).toBe('none');expect(r.performance).toBeUndefined();
});
