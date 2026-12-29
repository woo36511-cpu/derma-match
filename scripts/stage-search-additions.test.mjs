import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAdditions } from './stage-search-additions.mjs';

const product=n=>({id:'lookup:sample:'+n,brand:'예시',category:'serum',name:'예시 세럼 '+n,
  volume:'30ml',officialUrl:'https://sample.kr/product/detail.html?product_no='+n});
const fixture=(...entries)=>{
  const before={market:'KR',provenance:'official_listing_identity_only',checkedAt:'2026-12-06',
    brands:{sample:{name:'예시'}},products:[{...product(1),aliases:['기존 별칭']} ]};
  const staged=structuredClone(before);
  staged.checkedAt='2026-12-29';
  staged.products.push(...entries);
  return {before,staged,base:{market:'KR',products:[]},retail:[],sources:{},strict:[],basic:{records:[]}};
};
test('append only: preserve every previous row, alias, date, brand and the input',()=>{
  const args=fixture(product(2));const previous=structuredClone(args.before);
  args.staged.products[0]={...product(1),name:'새 이름',image:'https://sample.kr/new.jpg'};
  args.staged.brands.sample.name='changed';
  const {result,added}=searchAdditions(args);
  assert.deepEqual(added,[product(2)]);
  assert.deepEqual(result,{...previous,products:[...previous.products,product(2)]});
  assert.deepEqual(args.before,previous);
});
test('defer existing canonical pages, aliases, sources, IDs, and both approval ledgers',()=>{
  const args=fixture({...product(2),officialUrl:'https://m.sample.kr/product/new/1/'},
    {...product(3),name:'기존 별칭'},product(4),product(5),product(6),product(7),product(8),product(9));
  args.base.products.push(product(4));
  args.retail.push({...product(5),id:'listed:retail',officialUrl:null,listingUrl:'https://other.kr/5',name:'예시세럼5'});
  args.sources.other={officialUrl:'https://www.sample.kr/product/detail.html?product_no=6'};
  args.strict=[{lookupId:product(7).id}];
  args.basic.records=[{sourceUrl:product(8).officialUrl}];
  const {added,deferred}=searchAdditions(args);
  assert.deepEqual(added,[product(9)]);
  assert.equal(deferred.length,7);
});
test('do not pick an arbitrary winner among conflicting new identities or URLs',()=>{
  const args=fixture(product(2),{...product(3),name:'예시세럼2'},product(4),{...product(5),officialUrl:product(4).officialUrl});
  const {result,added}=searchAdditions(args);
  assert.equal(added.length,0);assert.equal(result,args.before);
});
test('preserve exclusions, market scope and search-only fields',()=>{
  const rows=[{sourceMarket:'US'},{name:'클렌징 밤',category:'cleanser'},{name:'베이비 크림'},
    {name:'바디로션'},{name:'테스트 향수'},{category:'lipstick'},{status:'reviewed_basic'},
    {formulaHash:'test'},{ingredients:['정제수']},{name:'사은품'},{officialUrl:'http://sample.kr'},
    {officialUrl:'https://user@sample.kr/p'},{volume:'0ml'},{image:'data:bad'}];
  const args=fixture(...rows.map((p,i)=>({...product(20+i),...p})),product(2),product(3),product(4));
  args.before.discontinued=args.staged.discontinued=[{id:product(2).id,officialUrl:'https://sample.kr/product/alt/3/'}];
  args.base.discontinued=[{id:product(4).id}];
  assert.equal(searchAdditions(args).added.length,0);
});
test('never roll back a removal or changed discontinuation list; malformed snapshots fail closed',()=>{
  for(const mutate of [a=>a.staged.products.shift(),a=>a.staged.discontinued=[product(1)],
    a=>a.staged.products.push(product(2)),a=>a.staged.market='US',a=>delete a.basic.records]){
    const args=fixture(product(2));mutate(args);assert.throws(()=>searchAdditions(args));
  }
});
test('add only metadata for a new brand whose approved domestic row survives',()=>{
  const args=fixture({...product(2),id:'lookup:next:2'}, {...product(3),id:'lookup:other:3'});
  args.staged.brands.next={name:'예시',officialCatalogUrl:'https://sample.kr/category/serum/1/'};
  args.staged.brands.other={name:'예시',officialCatalogUrl:'https://other.kr/'};
  args.staged.brands.empty={name:'제품 없음'};
  const {result,added}=searchAdditions(args);
  assert.deepEqual(Object.keys(result.brands),['sample','next']);assert.equal(added.length,1);
});
test('public Wellage 1942 is retained independently of staff 1943 or staff-only aliases',()=>{
  const name='웰라쥬 리얼 히알루로닉 크림 클렌징 폼';
  const publicProduct={...product(1942),id:'lookup:wellage:1942',name,category:'cleanser',brand:'웰라쥬',
    volume:'150ml',officialUrl:'https://www.wellage.co.kr/product/detail.html?product_no=1942'};
  const staff={...publicProduct,id:'lookup:wellage:1943',officialUrl:'https://www.wellage.co.kr/product/detail.html?product_no=1943'};
  const args=fixture(publicProduct,staff,{...product(7),name:'[임 직 원] 클렌징 폼'},
    {...product(8),officialUrl:'https://sample.kr/product/'+encodeURIComponent('직원-전용')+'/8/'},
    {...product(9),aliases:['staff only']});
  const {added,deferred}=searchAdditions(args);
  assert.deepEqual(added,[publicProduct]);
  assert.deepEqual(deferred.map(x=>x.reason),Array(4).fill('staff_only_offer'));
});
