import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import comparison from '../../src/utils/internalCompositionComparison.js';
import {qualificationListings} from './qualificationListings.mjs';
import {evaluateBatch} from './evaluate.mjs';
import {createRequire} from 'node:module';
const {buildInternalComparison}=comparison;
const now=Date.parse('2026-12-12T08:50:00Z'),checkedAt='2026-12-10';
const make=(i,category='moisturizer',ingredients=['정제수','글리세린'])=>{const id='fixture:'+category+':'+i,sourceUrl='https://example.test/'+category+'/'+i;const f={name:'Fixture '+i,category,volume:'50ml',sourceUrl,checkedAt,ingredients};return [id,f,{...f,id,brand:'Fixture',officialUrl:sourceUrl,sourceMarket:'KR'}];};
test('same-category comparison is deterministic, not a potency estimate or approval',()=>{
 const input=Array.from({length:12},(_,i)=>make(i,'moisturizer',i===11?['정제수','글리세린','판테놀','미네랄오일']:['정제수','글리세린']));
 input.push(make(1,'cleanser',['정제수','소듐코코일이세티오네이트']));
 const args={listings:{products:input.map(x=>x[2])},formulas:Object.fromEntries(input.map(([id,f])=>[id,f])),now};
 const before=JSON.stringify(args),r=buildInternalComparison(args);
 assert.equal(r.summary.moisturizer.referenceFamilies,12);
 assert.equal(r.summary.cleanser.referenceFamilies,1);
 assert.equal(r.rows['fixture:moisturizer:11'].relative.humectantDiversity,96);
 assert.equal(r.rows['fixture:cleanser:1'].relative.surfactantDiversity,null);
 assert.equal(r.rows['fixture:moisturizer:0'].relative.occlusiveDiversity,null);
 for(const row of Object.values(r.rows)){assert.equal(row.actualHydration,null);assert.equal(row.actualTexture,null);assert.equal(row.actualIrritation,null);assert.equal(row.approvalEffect,'none');}
 assert.deepEqual(r,buildInternalComparison(args));assert.equal(JSON.stringify(args),before);
});
test('stale, discontinued, wrong formula, off-market and duplicate size families cannot inflate a cohort',()=>{
 const a=make(1),b=make(2),duplicate={...a[1],volume:'100ml',sourceUrl:'https://example.test/size'};
 const listings={products:[a[2],{...a[2],id:'size',volume:duplicate.volume,officialUrl:duplicate.sourceUrl},b[2]],discontinued:[{id:b[0]}]};
 const r=buildInternalComparison({listings,formulas:{[a[0]]:a[1],size:duplicate,[b[0]]:b[1]},now});
 assert.equal(r.summary.moisturizer.productIds,2);assert.equal(r.summary.moisturizer.referenceFamilies,1);
 assert.equal(r.rows[b[0]],undefined);
 assert.equal(buildInternalComparison({listings,formulas:{[a[0]]:{...a[1],volume:'200ml'}},now}).rows[a[0]],undefined);
 assert.equal(buildInternalComparison({listings,formulas:{[a[0]]:{...a[1],checkedAt:'2026-01-01'}},now}).rows[a[0]],undefined);
});
test('actual current catalog composition report preserves evaluation and approval records',()=>{
 const read=n=>JSON.parse(readFileSync(new URL('../../src/data/'+n+'.json',import.meta.url),'utf8'));
 const [base,expansion,retail,sources,formulas,approvals,evidenceById,alternateEvidenceById]=['routineLookupProducts','routineLookupExpansion','retailRoutineLookup','listedFormulaSources','verifiedRoutineFormulas','catalogRecommendationApprovals','catalogQualificationEvidence','basicCareAlternateEvidence'].map(read);
 const scopeCheck=createRequire(import.meta.url)('../../src/utils/getAdultFacialScopeIssue.js');
 const listings=qualificationListings(base,expansion,retail,sources),args={listings,formulas,approvals,evidenceById,alternateEvidenceById,scopeCheck};
 const baseline=JSON.stringify({formulas,approvals,evidenceById,alternateEvidenceById}),before=evaluateBatch(args);
 const report=buildInternalComparison({listings,formulas,scopeCheck,excludedIds:before.filter(x=>x.status==='excluded').map(x=>x.lookupId)});
 assert.deepEqual(before,evaluateBatch(args));assert.equal(JSON.stringify({formulas,approvals,evidenceById,alternateEvidenceById}),baseline);
 assert.equal(report.approvalEffect,'none');assert.ok(Object.keys(report.rows).length>0);
 assert.ok(Object.values(report.rows).every(x=>x.approvalEffect==='none'&&x.actualIrritation===null));
 console.log('INTERNAL_COMPOSITION_ACTUAL '+JSON.stringify({counts:Object.fromEntries(Object.entries(report.summary).map(([k,v])=>[k,{ids:v.productIds,families:v.referenceFamilies}])),rows:Object.keys(report.rows).length,skipped:report.skipped.length,ready:before.filter(x=>x.status==='ready_for_integration').map(x=>x.lookupId),approvalEffect:'none'}));
});
