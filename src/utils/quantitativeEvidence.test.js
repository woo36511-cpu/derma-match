import {createHash} from 'crypto';
import tiers from './fieldEvidenceTiers';
import facts from './basicCareEvidenceFacts';
import values from './quantitativeFacts';
import comparison from './publicProductComparison';
import quantitative from './publicQuantities';
import {rankBasicCareOptions,selectReviewedBasicCare} from './basicCareApprovedOptions';
import formulas from '../data/verifiedRoutineFormulas.json';
import ledger from '../data/catalogQualificationEvidence.json';
import approvals from '../data/basicCareRecommendationApprovals.json';
import strict from '../data/catalogRecommendationApprovals.json';

const at=Date.parse('2026-12-29T09:40:00+09:00'),date='2026-12-24';
const fp=f=>createHash('sha256').update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest('hex');
const product=(id,label='판테놀(2%)')=>({name:id,ingredients:['정제수',label,'판테놀복합체(5%)'],category:'moisturizer',volume:'30ml',checkedAt:date,sourceUrl:'https://example.org/'+id});
const canonical=(id,f)=>({lookupId:id,formulaHash:fp(f),verification:'reviewed',checkedAt:date,
 sourceUrl:f.sourceUrl,sourceType:'official_domestic_product_page',field:'productPH',quote:'pH 5.5'});
function measured(id,f) {
 return {...canonical(id,f),sourceUrl:'https://example.org/report',sourceType:'same_finished_product_analysis',
  identity:{lookupId:id,formulaHash:fp(f),name:id,category:f.category,volume:f.volume,market:'KR',reviewed:true,
   unresolvedConflict:false,proofUrl:f.sourceUrl,proof:'test',basis:'matched_gtin',observedIngredients:f.ingredients,formulaProofUrl:f.sourceUrl},
  value:{number:6},quote:'test report',analysis:{versionVerified:true,versionProof:'test',versionProofUrl:f.sourceUrl,
   batch:id,method:'meter',institution:'test lab',conditions:'controlled',temperatureC:25,dilution:'neat',preparation:'as sold',limitations:'one batch'}};
}
const grade=(f,claim)=>tiers.assessEvidence({id:f.name,formula:f,hash:fp(f),claim,now:at});
function make(id,claims=[],f=product(id)) {
 const source={id,formula:f,hash:fp(f),now:at};
 const {facts:eligibility,graded}=facts.resolveBasicCareFacts({...source,alternate:{supplementalClaims:claims}});
 expect(eligibility).toEqual({});
 return {id,slot:'cream',publicEvidence:comparison.readPublicComparison(graded,null,'cream',source)};
}
const ids=rows=>rows.map(r=>r.id);
const rank=(rows,pref)=>rankBasicCareOptions(rows,{quantitativePreferences:{cream:pref}});
const ph={field:'productPH',origin:'declared',min:5,max:6};
const amount={field:'ingredientAmount',origin:'declared',name:'판테놀',min:1,max:2,unit:'%',basis:'unspecified'};

test('unit normalization only for unambiguous labels, never infer active fraction or order',()=>{
 expect(values.parseLabel('세라마이드엔피(101.8ppm)')).toEqual({name:'세라마이드엔피',scope:'individual',number:101.8,unit:'ppm',percent:0.01018,basis:'unspecified'});
 expect(values.parseLabel('판테놀(50,000 ppm)').percent).toBe(5);
 expect(values.parseLabel('판테놀(100 ppb)').percent).toBe(0.00001);
 expect(values.parseLabel('효모/세라마이드엔피발효추출여과물(200,000ppm)').scope).toBe('material');
 expect(values.parseLabel('판테놀복합체(3%)').scope).toBe('material');
 for(const s of ['판테놀','판테놀(0%)','A(101%)','A(1,00ppm)','A(10ppt)','A(5-10%)','A(-1%)','A(1e3ppm)','팥추출물(10,000 ppm, 사포닌 500 ppb)'])expect(values.parseLabel(s)).toBeNull();
 for(const s of ['pH 5.5 제품','5.5','pH -1','pH 15','pH 6~4','약산성 보장'])expect(values.parsePH(s)).toBeNull();
 expect(values.parsePH('약산성').min).toBeNull();
});
test('declared quantities require a current exact formula, analytical results require batch and method',()=>{
 const f=product('a'),c=canonical('a',f),m=measured('a',f);
 const copy={...f,evidenceUrl:'https://example.org/retailer'};
 expect(make('a',[],copy).publicEvidence.quantitative.amounts[0]).toMatchObject({sourceUrl:copy.evidenceUrl,tier:'B',origin:'declared'});
 expect(grade(f,c)).toMatchObject({tier:'A',use:'declared_quantity',value:{min:5.5,max:5.5}});
 for(const edit of [{formulaHash:'old'},{lookupId:'b'},{checkedAt:'2026-01-01'},{checkedAt:'2027-01-01'},{sourceUrl:'https://example.org/other'},{verification:'pending'},{unresolvedConflict:true},{value:{min:6,max:6}},{field:'ingredientAmount',quote:'판테놀(20%)'}])expect(grade(f,{...c,...edit}).accepted).toBe(false);
 for(const edit of [{analysis:null},{analysis:{...m.analysis,temperatureC:null}},{analysis:{...m.analysis,dilution:''}},{analysis:{...m.analysis,batch:''}},{analysis:{...m.analysis,versionVerified:false}},{identity:{...m.identity,observedIngredients:['정제수']}},{value:{number:NaN}}])expect(grade(f,{...m,...edit}).accepted).toBe(false);
 const analysis={...m,field:'ingredientAmount',value:{name:'판테놀',number:1.9,unit:'%',basis:'w/w'}};
 expect(grade(f,analysis)).toMatchObject({tier:'S',use:'analytical_measurement',value:{percent:1.9}});
 expect(grade(f,{...analysis,value:{...analysis.value,name:'판테놀복합체'}}).accepted).toBe(false);
 const q=make('a',[m,c,analysis]).publicEvidence.quantitative;
 expect(q.ph.map(x=>x.origin).sort()).toEqual(['declared','measured']);
 expect(q.amounts.filter(x=>x.value.name==='판테놀')).toHaveLength(2);
 expect(make('a',[c,{...c,quote:'pH 7'}]).publicEvidence.quantitative.ph).toEqual([]);
});
test('preference is a range, never a higher-is-better score; unknowns and safety order stay fixed',()=>{
 const a=make('a',[],product('a','판테놀(9%)')),b=make('b',[],product('b','판테놀복합체(2%)')),c=make('c');
 expect(ids(rank([c,b,a],amount))).toEqual(['c','b','a']);
 for(const change of [{origin:'measured'},{basis:'w/w'},{max:-1},{name:'판테놀복합체'}])expect(ids(rank([c,b,a],{...amount,...change}))).toEqual(['a','b','c']);
 for(const change of [{cautionIngredients:['향료']},{slot:'toner'},{eligible:false},{formulaFit:{match:'different_tendency'}}])expect(ids(rank([a,b,{...c,...change}],amount))).toEqual(['a','b','c']);
});
test('pH: incomparable dilution, source kind, partial ranges and unknown descriptions cannot resolve ties',()=>{
 const p=(id,quote)=>make(id,[{...canonical(id,product(id)),quote}]);
 const a=p('a','pH 7'),b=p('b','pH 5.2~5.8');
 expect(ids(rank([a,b],ph))).toEqual(['b','a']);
 for(const quote of ['약산성','pH 4.5~5.5','pH 5.5±1'])expect(ids(rank([a,p('b',quote)],ph))).toEqual(['a','b']);
 const m=measured('a',product('a')),n=measured('b',product('b'));
 const x=make('a',[{...m,value:{number:7}}]),meas={...ph,origin:'measured'};
 expect(ids(rank([x,make('b',[n])],meas))).toEqual(['b','a']);
 expect(ids(rank([x,b],ph))).toEqual(['a','b']);
 expect(ids(rank([x,make('b',[{...n,analysis:{...n.analysis,dilution:'10%'}}])],meas))).toEqual(['a','b']);
});
function trial(id,n,field='hydrationMeasurement',change={},conditions={}) {
 const f=product(id),m=measured(id,f),metric=field==='hydrationMeasurement'?'hydration_gain':'mean_patch_index';
 const protocol={metric,headToHeadVerified:true,interpretationReviewed:true,primaryEndpoint:true,reportUrl:m.sourceUrl,
  reportId:'r1',protocolId:'p1',site:'forearm',dose:'2mg/cm2',dilution:'neat',frequency:'once',timepoint:'24h',
  instrument:'fixture',environment:'20C 50% RH',control:'untreated',baseline:'paired',statistic:'mean',scale:'fixture units',
  analysisSet:'paired adults',comparisonProof:'reviewed table 1',...conditions};
 const {versionVerified,versionProof,versionProofUrl,batch,institution,conditions:environment,limitations}=m.analysis;
 return {...m,field,sourceType:'same_finished_product_study',value:{measurement:n,unit:'units'},
  study:{versionVerified,versionProof,versionProofUrl,batch,institution,conditions:environment,limitations,
   method:field==='hydrationMeasurement'?'corneometer':'patch test',population:'healthy adults',sampleSize:30,endpoint:metric,duration:'24h',comparison:protocol,...change}};
}
test('only reviewed head-to-head primary endpoints inside ties, no cross-study numeric ranking',()=>{
 const a=make('a',[trial('a',1)]),b=make('b',[trial('b',4)]),hydration={mainConcern:'dehydration'};
 const order=x=>ids(rankBasicCareOptions([a,x],hydration));
 expect(order(b)).toEqual(['b','a']);
 expect(ids(rankBasicCareOptions([a,b],{}))).toEqual(['a','b']);
 const t=trial('b',4);
 for(const k of Object.keys(t.study.comparison))expect(order(make('b',[trial('b',4,undefined,{}, {[k]:'different'})]))).toEqual(['a','b']);
 for(const change of [{sampleSize:29},{temperatureC:25},{batch:''},{duration:'2 weeks'},{method:'another'},{conditions:'different'},{institution:'other'},{population:'children'},{comparison:null},{versionVerified:false}])expect(order(make('b',[trial('b',4,undefined,change)]))).toEqual(['a','b']);
 for(const other of [{...t,value:{measurement:4,unit:'%'}},{...t,sourceUrl:'https://example.org/another'},trial('b',2,'irritationMeasurement')])expect(order(make('b',[other]))).toEqual(['a','b']);
 expect(order(make('b',[trial('b',4,undefined,{}, {extraHumidity:'30%'})]))).toEqual(['a','b']);
 expect(order(make('b',[t,trial('b',0)]))).toEqual(['a','b']);
 expect(make('b',[t,trial('b',4,undefined,{duration:'8h'})]).publicEvidence.studies).toHaveLength(2);
 expect(order(make('b',[t,t]))).toEqual(['b','a']);
});
test('lower patch index only with requested identical study, zero is data and never personal safety',()=>{
 const field='irritationMeasurement',a=make('a',[trial('a',1,field)]),b=make('b',[trial('b',0,field)]);
 const out=rank([a,b],{field});
 expect(ids(out)).toEqual(['b','a']);
 expect(out[0].publicEvidence.confidence.measuredPersonalFit).toBe(false);
 expect(out[0]).not.toHaveProperty('sensitivitySafe');
 expect(ids(rank([a,make('b',[trial('b',-1,field)])],{field}))).toEqual(['a','b']);
});
const real=(id,e=ledger[id])=>quantitative.readQuantities({id,formula:formulas[id],hash:fp(formulas[id]),evidence:e,now:at});
test('real observations remain descriptions and limited summaries, never a target, test result or eligibility grant',()=>{
 expect(real('lookup:etude:42427').ph[0]).toMatchObject({origin:'declared',value:{min:5.5}});
 expect(real('listed:77ea9bfb9f41f9efec8b17a0').ph[0].value.min).toBeNull();
 const id='listed:120274d081f27744b043c0f5';
 expect(real(id).notes[0]).toMatchObject({endpoint:'irritation',reportedValue:0,sampleSize:31,comparable:false});
 expect(real('lookup:aestura:1117').notes[0]).toMatchObject({endpoint:'hydration',sampleSize:31,comparable:false});
 expect(real('lookup:avene:3282770138801').notes[0].sampleSize).toBeNull();
 expect(real(id,{...ledger[id],observations:{...ledger[id].observations,study:'revised'}}).notes).toEqual([]);
 expect(real(id,{...ledger[id],formulaHash:'wrong'}).notes).toEqual([]);
});
test('live selector: Torriden declaration reaches goal explanation, same membership, no safety or approval mutation',async()=>{
 const before=JSON.stringify({ledger,approvals,strict,formulas});
 const id='lookup:torriden:2393';
 const inputs={safety:{blocked:false},routineReview:{safetyBlocked:false},retained:[],slotReviews:{},
  context:{level:3,mainConcern:'dehydration',isSensitive:false,troubleScore:0,careNeeds:{barrierCareNeed:7}}};
 const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
 const select=context=>selectReviewedBasicCare({inputs:{...inputs,context},confirmation,fingerprint:async f=>fp(f),now:at});
 const rows=await select(inputs.context),t=rows.find(x=>x.id===id);
 expect(t).toMatchObject({formulaHash:fp(formulas[id]),hydrationLevel:null,tolerability:'unconfirmed',sensitivitySafe:false,
  formulaFit:{measuredEfficacy:null,clinicalEfficacyValidated:false}});
 expect(t.publicEvidence.quantitative.amounts[0]).toMatchObject({origin:'declared',value:{percent:0.01018},relatedGoals:['barrier']});
 expect(t.publicEvidence.studies).toEqual([]);
 const changed=await select({...inputs.context,quantitativePreferences:{cream:amount}});
 expect(ids(changed).sort()).toEqual(ids(rows).sort());
 const pairs=[];
 for(const slot of new Set(rows.map(r=>r.slot))) {
  const local=rows.filter(r=>r.slot===slot);
  const targets=local.flatMap(r=>r.publicEvidence.quantitative.amounts.filter(x=>x.value.scope==='individual').map(x=>x.value));
  for(const {name,percent} of targets) {
   const ranked=rankBasicCareOptions(local,{...inputs.context,quantitativePreferences:{[slot]:{...amount,name,min:percent,max:percent}}});
   ranked.forEach((r,i)=>{
    const old=local.findIndex(x=>x.id===r.id);
    if(old<i||old===i)return;
    pairs.push({slot,name,percent,product:r.name,id:r.id,from:old+1,to:i+1});
    expect(r.quantitativeComparison.reason).toBe('in_requested_range');
   });
  }
 }
 expect(pairs.some(x=>x.id==='listed:a8a520b920a6fb8ec55c4eda' && x.percent===0.002)).toBe(true);
 console.log('RANGE_REPLAY',JSON.stringify(pairs.slice(0,5)));
 expect(ids(changed.filter(r=>r.slot!=='cream'))).toEqual(ids(rows.filter(r=>r.slot!=='cream')));
 expect(await select({...inputs.context,isSensitive:true})).toEqual([]);
 expect(JSON.stringify({ledger,approvals,strict,formulas})).toBe(before);
},30000);
