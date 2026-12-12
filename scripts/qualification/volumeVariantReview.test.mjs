
import test from 'node:test';
import assert from 'node:assert/strict';
import {fingerprint} from './evaluate.mjs';
import {buildVolumeVariantReviewGroups} from './volumeVariantReview.mjs';
const now=Date.parse('2026-12-12T07:00:00Z');
const a={name:'Fixture',category:'moisturizer',volume:'50ml',sourceUrl:'https://example.test/1',checkedAt:'2026-12-10',ingredients:['정제수','글리세린']};
const b={...a,volume:'100ml',sourceUrl:'https://example.test/2'};
const listing=(id,f)=>({id,brand:'Fixture',name:f.name,category:f.category,volume:f.volume,officialUrl:f.sourceUrl,sourceMarket:'KR'});
const fact=(f,value)=>({sourceUrl:f.sourceUrl,sourceType:'official_domestic_product_page',verification:'reviewed',checkedAt:'2026-12-10',quote:'Synthetic only',value});
const args={listings:{products:[listing('a',a),listing('b',b)]},formulas:{a,b},evidenceById:{a:{lookupId:'a',formulaHash:fingerprint(a),facts:{role:fact(a,'hydration')}}},now};
test('same declaration different size creates one research group, never approval or data mutation',()=>{
 const before=JSON.stringify(args),r=buildVolumeVariantReviewGroups(args);
 assert.equal(r.candidateGroups,1);assert.equal(r.candidateIds,2);
 assert.equal(r.groups[0].work[1].missing[0].field,'role');
 assert.equal(r.groups[0].status,'manufacturer_same_formulation_confirmation_required');
 assert.equal(r.approvalEffect,'none');assert.equal(JSON.stringify(args),before);
});
test('conflicts or explicit safety holds prevent evidence reuse work',()=>{
 const hold=buildVolumeVariantReviewGroups({...args,results:[{lookupId:'b',status:'hold',gaps:['functional_source_conflict_review']}]});
 assert.equal(hold.groups[0].work.length,0);
 const conflict=buildVolumeVariantReviewGroups({...args,evidenceById:{...args.evidenceById,b:{lookupId:'b',formulaHash:fingerprint(b),facts:{role:fact(b,'other')}}}});
 assert.deepEqual(conflict.groups[0].conflicts,['role']);assert.equal(conflict.groups[0].work.length,0);
 const different=buildVolumeVariantReviewGroups({...args,formulas:{a,b:{...b,ingredients:['정제수','향료']}}});
 assert.equal(different.candidateGroups,0);
});
