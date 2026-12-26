import formulaFit from "./dailyFormulaFit";
import {rankBasicCareOptions} from "./basicCareApprovedOptions";
import {compareDailyFormulaFitTies} from "./recommendationScoring";
const context={level:3,mainConcern:"dehydration",isSensitive:false,troubleScore:0,careNeeds:{hydrationNeed:7,barrierCareNeed:5,soothingNeed:5}};
const rich=["정제수","글리세린","페트롤라툼","판테놀","세라마이드엔피"];
const water=["정제수","글리세린","부틸렌글라이콜","나이아신아마이드","소듐하이알루로네이트"];
const inferFit=(ingredients,slot="cream",ctx=context)=>formulaFit.inferDailyFormulaFit({slot,ingredients,context:ctx});
test("formula direction and relevant active families are distinct from measured properties",()=>{
 expect(inferFit(rich)).toMatchObject({bands:["dry"],match:"inferred_match",tendency:"moisture_sealing_signal",clinicalEfficacyValidated:false,measuredTexture:null,measuredHydration:null,approvalEffect:"none"});
 expect(inferFit(rich).supportMatches.map(x=>x.goal)).toEqual(["hydration","barrier","soothing"]);
 expect(inferFit(water,"cream",{...context,level:8,mainConcern:"oiliness"})).toMatchObject({bands:["balanced","oily"],match:"inferred_match"});
 expect(inferFit(water,"cream",{...context,level:8,mainConcern:"oiliness"}).supportMatches).toContainEqual({goal:"oiliness",label:"유분 관리 관련",ingredients:["나이아신아마이드"]});
 expect(inferFit(water,"toner").match).toBe("inferred_match");
 expect(inferFit(["정제수","새로운 미분류 성분"]).match).toBe("unconfirmed");
 expect(inferFit(["정제수","다이메티콘","글리세린"]).bands).toEqual(["dry","balanced"]);
 expect(inferFit(["정제수","글리세린","판테놀","나이아신아마이드"],"cleanser").supportMatches).toEqual([]);
 expect(inferFit(rich,"cleanser").match).toBe("unconfirmed");
 expect(inferFit([])).toBeNull();
 expect(inferFit(["정제수",null])).toBeNull();
});
test("rank only within evidence and caution boundaries; duplicates do not increase coverage",()=>{
 const a={id:"a",formulaFit:inferFit(water)},b={id:"b",formulaFit:inferFit(rich)};
 expect(rankBasicCareOptions([a,b],context).map(r=>r.id)).toEqual(["b","a"]);
 expect(rankBasicCareOptions([a,{...b,cautionIngredients:["향료"]}],context).map(r=>r.id)).toEqual(["a","b"]);
 expect(inferFit([...rich,"판테놀","판테놀"]).supportMatches).toEqual(inferFit(rich).supportMatches);
 expect(rankBasicCareOptions([{...a,manufacturerFinish:"light"},b],{...context,careNeeds:{lightTextureNeed:9}}).map(r=>r.id)).toEqual(["a","b"]);
});
test("established products only reorder on an exact comparable verified tie, not unknown or different scores",()=>{
 const make=(id,fullIngredients)=>({id,category:"cream",fullIngredients,catalogAudit:{status:"reviewed"},texture:"medium"});
 const a=make(1,water),b=make(2,rich),u=make(3,rich);
 const scores=new Map([[1,{total:10,moistureDistance:1,evidence:{eligible:true,formulaVerified:true}}],[2,{total:10,moistureDistance:1,evidence:{eligible:true,formulaVerified:true}}],[3,{total:10,moistureDistance:1,evidence:{eligible:true,formulaVerified:false}}]]);
 expect(compareDailyFormulaFitTies([a,u,b],scores,context).map(p=>p.id)).toEqual([2,3,1]);
 expect(compareDailyFormulaFitTies([a,b],scores,{...context,isSensitive:true})).toEqual([a,b]);
 scores.set(2,{...scores.get(2),total:11});
 expect(compareDailyFormulaFitTies([a,b],scores,context)).toEqual([a,b]);
});

test("reported dryness and oiliness are separate from the legacy level",()=>{
 const ctx={...context,level:5,mainConcern:"none",experienceSkinProfile:{skinState:{dryness:6,oiliness:8,dehydration:7}}};
 expect(inferFit(water,"cream",ctx)).toMatchObject({band:"balanced",skinPattern:"oily_with_dryness",match:"inferred_match"});
 expect(inferFit(rich,"cream",ctx)).toMatchObject({skinPattern:"oily_with_dryness",match:"different_tendency"});
 expect(inferFit(water,"cream",ctx).supportMatches.map(x=>x.goal)).toEqual(["hydration","oiliness"]);
 expect(inferFit(water,"cream",{...ctx,observedSkin:{observedOil:"tzone"}})).toMatchObject({skinPattern:"combination",match:"inferred_match"});
 expect(inferFit(rich,"cream",{...ctx,level:8,experienceSkinProfile:{skinState:{dryness:8,oiliness:0}}})).toMatchObject({skinPattern:"dry",match:"inferred_match"});
 expect(inferFit(water,"cream",{...ctx,experienceSkinProfile:{skinState:{dryness:null,oiliness:null}}})).toMatchObject({skinPattern:"balanced",skinPatternBasis:"legacy_level"});
});
test("ingredient roles, declared amounts and unclassified labels are independent of estimated performance",()=>{
 const fit=inferFit(["정제수","글리세린 (5%)","세라마이드엔피 (10ppm)","향료","미분류"]);
 expect(fit.composition).toMatchObject({humectant:["글리세린 (5%)"],barrierLipid:["세라마이드엔피 (10ppm)"],cautionSignal:["향료"]});
 expect(fit.disclosedAmounts).toEqual(["글리세린 (5%)","세라마이드엔피 (10ppm)"]);
 expect(fit.unclassifiedLabelCount).toBe(2);
 expect(fit).toMatchObject({grade:"C",measuredHydration:null,measuredTexture:null,measuredTolerability:null,approvalEffect:"none"});
 const rinse=inferFit(["정제수","소듐코코일이세티오네이트","글리세린","판테놀"],"cleanser");
 expect(rinse.composition.surfactant).toEqual(["소듐코코일이세티오네이트"]);
 expect(rinse).toMatchObject({supportMatches:[],match:"unconfirmed",actualCleansingPower:null});
});

test("documented hyaluronate derivatives are matched by exact name, not arbitrary substring",()=>{
 const fit=inferFit(["정제수","하이드롤라이즈드하이알루로닉애씨드","소듐아세틸레이티드하이알루로네이트","소듐하이알루로네이트크로스폴리머","가상하이알루로닉애씨드복합물"],"toner");
 expect(fit.composition.humectant).toEqual(["하이드롤라이즈드하이알루로닉애씨드","소듐아세틸레이티드하이알루로네이트","소듐하이알루로네이트크로스폴리머"]);
 expect(fit.supportMatches.map(x=>x.goal)).toEqual(["hydration"]);
 expect(fit.measuredHydration).toBeNull();
});
