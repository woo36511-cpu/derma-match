import {getExperienceAdjustment, getCollectedExperienceAdjustment} from "./provisionalCareCandidates";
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
 const fit=inferFit(water,"cream",ctx);
 expect(fit.supportMatches.map(x=>x.goal)).toEqual(["hydration"]);
 expect(fit.informationalMatches.map(x=>x.goal)).toEqual(["oiliness"]);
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

test("legacy survey combination and oily-with-dryness labels survive a level 5 fallback",()=>{
 const skinState={dryness:2,oiliness:2,dehydration:3};
 for(const [skinType,skinPattern] of [["복합성","combination"],["수부지","oily_with_dryness"]]){
  const profile={skinType,skinState};
  const fit=inferFit(water,"cream",{level:5,experienceSkinProfile:profile});
  expect(fit).toMatchObject({band:"balanced",skinPattern,skinPatternBasis:"legacy_survey_type"});
 }
});
test("brief wash tightness does not turn a whole-face oil report into persistent dryness",()=>{
 const observedSkin={observedOil:"whole",drynessArea:"cheeks",drynessTiming:"wash",washOnly:true};
 const ctx={level:7,observedSkin,skinState:{dryness:3,oiliness:9,dehydration:null}};
 const result=inferFit(water,"cream",ctx);
 expect(result.skinPattern).toBe("oily");
 expect(result.supportMatches).toEqual([]);
 expect(inferFit(water,"cream",{...ctx,skinState:{dryness:3,oiliness:9,dehydration:5}}).skinPattern).toBe("oily_with_dryness");
 expect(inferFit(water,"cream",{...ctx,observedSkin:{...observedSkin,observedOil:"none"},skinState:{dryness:3,oiliness:0}}).skinPattern).toBe("unconfirmed");
});
test("partial, invalid or blocked survey cannot become a balanced match through level 5",()=>{
 for(const profile of [
  {skinState:{dryness:6,oiliness:null}},
  {skinState:{dryness:NaN,oiliness:11}},
  {observationAssessment:{status:"partial",resolvedObservations:{observedOil:"tzone"}}},
  {observationAssessment:{canRecommendBasics:false}}
 ]){
  expect(inferFit(water,"cream",{...context,level:5,experienceSkinProfile:profile})).toMatchObject({
   skinPattern:"unconfirmed",match:"unconfirmed",supportMatches:[],primaryGoalMatched:false
  });
 }
 expect(inferFit(water,"cream",{level:8}).skinPatternBasis).toBe("legacy_level");
});
test("all rinse-off subtypes and sunscreen keep their separate evidence requirements",()=>{
 for(const slot of ["cleanser","gel_cleanser","cleansing_milk"]){
  expect(inferFit(water,slot)).toMatchObject({actualCleansingPower:null,match:"unconfirmed",supportMatches:[],primaryGoalMatched:false});
 }
 expect(inferFit(water,"cleansing_balm")).toBeNull();
 const sun=inferFit(water,"sunscreen");
 expect(sun.sunProtection).toBeUndefined();
 expect(sun).toMatchObject({grade:"C",evidenceType:"ingredient_inference",measuredEfficacy:null,
  measuredHydration:null,measuredTexture:null,measuredTolerability:null,clinicalEfficacyValidated:false,approvalEffect:"none"});
});
test("only label amounts are retained and extra derivatives do not imply a stronger effect",()=>{
 const ingredients=["Water","Hydrolyzed Hyaluronic Acid (2ppm)","Sodium Acetylated Hyaluronate","Sodium Hyaluronate Crosspolymer","Sodium Hyaluronate Crosspolymer blend"];
 const f=inferFit(ingredients,"toner");
 expect(f.composition.humectant).toEqual(ingredients.slice(1,4));
 expect(f.disclosedAmounts).toEqual([ingredients[1]]);
 expect(f.supportMatches.map(x=>x.goal)).toEqual(["hydration"]);
 expect(formulaFit.compareFormulaFit({formulaFit:f},{formulaFit:inferFit(["글리세린"],"toner")})).toBe(0);
 expect(inferFit([...Array(8).fill("정제수"),ingredients[1]],"toner").tendency).toBe("unconfirmed");
});
test("primary goal precedes breadth but cannot override caution or a reviewed finish",()=>{
 const ctx={...context,level:8,mainConcern:"oiliness",careNeeds:{hydrationNeed:7,soothingNeed:5,lightTextureNeed:8}};
 const a={id:"a",formulaFit:inferFit(["글리세린","판테놀"],"toner",ctx)};
 const b={id:"b",formulaFit:inferFit([...Array(8).fill("정제수"),"나이아신아마이드"],"toner",ctx)};
 const c={id:"c",formulaFit:inferFit(["글리세린","나이아신아마이드"],"toner",ctx)};
 const rank=rows=>rankBasicCareOptions(rows,ctx).map(x=>x.id);
 expect(rank([a,b,c])).toEqual(["c","a","b"]);
 expect(rank([a,{...c,cautionIngredients:["향료"]}])).toEqual(["a","c"]);
 expect(rank([{...a,manufacturerFinish:"light"},c])).toEqual(["a","c"]);
});
test("a missing trouble score, held product or differing experience parts cannot break ties",()=>{
 const product=(id,fullIngredients)=>({id,fullIngredients,category:"cream",texture:"medium",catalogAudit:{status:"reviewed"}});
 const a=product(1,water),b=product(2,rich);
 const score={evidence:{eligible:true,formulaVerified:true},total:10,moistureDistance:1,parts:{careFit:10}};
 const scores=new Map([[1,score],[2,score]]);
 const order=(ctx,other=b)=>compareDailyFormulaFitTies([a,other],scores,ctx).map(p=>p.id);
 expect(order(context)).toEqual([2,1]);
 for(const extra of [{troubleScore:undefined},{isSensitive:true},{currentFamilies:["acid"]},{reactionProductId:1},{irritated:["x"]},{careNeeds:{barrierCareNeed:7}}])
  expect(order({...context,...extra})).toEqual([1,2]);
 expect(order(context,{...b,catalogAudit:{status:"recheck_hold"}})).toEqual([1,2]);
 scores.set(2,{...score,parts:{careFit:9.9,collectedExperienceFit:0.1}});
 expect(order(context)).toEqual([1,2]);
});
test("reviewed subjective counts keep the 20 response floor and formula identity",()=>{
 const checked="2026-12-25T00:00:00Z",now=Date.parse(checked);
 const candidate={id:"sample",formulaHash:"current",formulaCheckedAt:checked,volume:"50ml",category:"moisturizer"};
 const reviewed={reviewStatus:"reviewed",scope:"subjective_catalog_reference_only",lookupId:candidate.id,
  formulaHash:candidate.formulaHash,volume:candidate.volume,band:"balanced",reviewedAt:checked};
 const value=n=>getExperienceAdjustment({...reviewed,moisturizingFeel:{positive:n,negative:0}},candidate,5,now);
 expect(value(19)).toBe(0);
 expect(value(20)).toBeGreaterThan(0);
 const row={product_id:candidate.id,volume:candidate.volume,category:candidate.category,catalog_formula_hash:"current",
  catalog_formula_checked_at:checked,measurement_version:"survey-8-axis-v1",skin_band:"balanced",refreshed_at:checked,
  moisture_signal:1,light_signal:0,rinse_signal:0};
 const profile={skinState:{dryness:5,oiliness:6,dehydration:10}};
 const adjustment=extra=>getCollectedExperienceAdjustment([{...row,...extra}],candidate,profile,6,now);
 expect(adjustment({})).toBeGreaterThan(0);
 expect(adjustment({catalog_formula_hash:"old"})).toBe(0);
 expect(adjustment({skin_band:"oily_with_dryness"})).toBe(0);
 expect(adjustment({measurement_version:"other"})).toBe(0);
 expect(inferFit(water,"cream",{level:6,experienceSkinProfile:profile})).toMatchObject({
  skinPattern:"oily_with_dryness",measuredHydration:null,measuredEfficacy:null
 });
});

test("an inferred oil signal cannot win a dry-concern tie or activate a goal by itself",()=>{
 const ctx={level:6,skinState:{dryness:6,oiliness:8,dehydration:5}};
 for(const mainConcern of ["dehydration","none","oiliness"]){
  const make=(id,extra)=>({id,formulaFit:inferFit(["정제수","글리세린",...extra],"toner",{...ctx,mainConcern})});
  const a=make("a",[]),b=make("b",["나이아신아마이드 (2%)"]);
  const explicit=mainConcern==="oiliness";
  expect(b.formulaFit.informationalMatches).toHaveLength(explicit?0:1);
  expect(rankBasicCareOptions([b,a],ctx).map(x=>x.id)).toEqual(explicit?["b","a"]:["a","b"]);
  expect(b.formulaFit.disclosedAmounts).toEqual(["나이아신아마이드 (2%)"]);
  expect(b.formulaFit.measuredEfficacy).toBeNull();
 }
 const only=inferFit(["나이아신아마이드"],"toner",{...ctx,mainConcern:"dehydration"});
 expect(only).toMatchObject({match:"unconfirmed",supportMatches:[],primaryGoalMatched:false});
 expect(only.informationalMatches).toHaveLength(1);
});
test("v2 observations preserve T-zone and brief wash responses without inventing moisture goals",()=>{
 const fitForObservation=(oiliness,skinType)=>inferFit(water,"toner",{...context,level:5,experienceSkinProfile:{
  surveyVersion:"observed-skin-v2",skinType,skinState:{dryness:3,oiliness,dehydration:null}
 }});
 expect(fitForObservation(0,"건성 성향")).toMatchObject({skinPattern:"unconfirmed",supportMatches:[],informationalMatches:[]});
 expect(fitForObservation(5,"복합성 성향").skinPattern).toBe("combination");
 expect(fitForObservation(9,"유분·당김 동반").skinPattern).toBe("oily");
});
test("irritation and incomplete adaptive profiles suppress both scoring and display-only signals",()=>{
 for(const observationAssessment of [{typeComplete:false},{currentIrritation:true}]){
  const profile={skinState:{dryness:8,oiliness:7},observationAssessment};
  expect(inferFit(water,"toner",{...context,experienceSkinProfile:profile})).toMatchObject({
   match:"unconfirmed",supportMatches:[],informationalMatches:[],primaryGoalMatched:false
  });
 }
});
test("moving a label past the eighth position cannot create a quantitative measurement",()=>{
 const name="Sodium Acetylated Hyaluronate (20ppm)";
 const front=inferFit([...Array(7).fill("정제수"),name],"serum");
 const back=inferFit([...Array(8).fill("정제수"),name],"serum");
 expect(front.tendency).toBe("humectant_forward_signal");
 expect(back.tendency).toBe("unconfirmed");
 for(const f of [front,back]){
  expect(f.composition.humectant).toEqual([name]);
  expect(f.disclosedAmounts).toEqual([name]);
  expect(f.measuredHydration).toBeNull();
 }
});
