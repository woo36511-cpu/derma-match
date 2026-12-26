const {test}=require('node:test');
const assert=require('node:assert/strict');
const {summarize}=require('./catalog-publication-diagnostics.cjs');
test('diagnostic separates additions, changed active rows and archived removals without ingredients',()=>{
 const previous={checkedAt:'2026-12-01',ingredients:['example']};
 const before={a:previous,b:{name:'old'},c:{name:'same'}},after={b:{name:'new'},c:{name:'same'},d:{name:'added'}};
 const archive={products:{a:{eligibility:'review_only',currentlyActive:false,versions:{hash:{previousVerified:previous}},latestRecheck:{reason:'full_formula_or_identity_unconfirmed',failureReason:'identity_fields_missing_or_unparseable'}}}};
 const report={products:{a:{status:'full_formula_or_identity_unconfirmed',declarationState:'absent'}}};
 const result=summarize(before,after,archive,report);
 assert.deepEqual(result.added,['d']);assert.deepEqual(result.changed,['b']);assert.equal(result.before,3);assert.equal(result.after,3);
 assert.equal(result.recheck[0].id,'a');assert.equal(result.recheck[0].archived,true);assert.equal(result.recheck[0].declarationState,'absent');
 assert.ok(!JSON.stringify(result).includes('ingredients'));
});
test('missing or mismatched archive is reported, not converted into verified evidence',()=>{
 const before={a:{name:'old'},b:{name:'other'}};
 const result=summarize(before,{}, {products:{a:{eligibility:'review_only',currentlyActive:false,versions:{hash:{previousVerified:{name:'different'}}}}}}, {});
 assert.deepEqual(result.recheck.map(x=>[x.id,x.archived]),[['a',false],['b',false]]);
});
test('unchanged input has no changes; invalid input fails',()=>{
 assert.deepEqual(summarize({a:{}},{a:{}},{},{}),{before:1,after:1,added:[],changed:[],recheck:[]});
 assert.throws(()=>summarize(null,{},{},{}),/Invalid before/);
});
