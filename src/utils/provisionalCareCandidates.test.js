import { createHash } from "crypto";
import { canShowProvisional,findProvisionalCareCandidates,getCollectedExperienceAdjustment } from "./provisionalCareCandidates";
const id="lookup:fixture:1";
const now=Date.parse("2026-12-04T12:00:00Z");
const f={name:"기본 보습 크림",category:"moisturizer",volume:"40ml",sourceUrl:"https://example.com/product",ingredients:["정제수","글리세린","스쿠알란","판테놀","잔탄검"],checkedAt:"2026-12-04",hydrationSignal:true};
const fingerprint=x=>createHash("sha256").update(JSON.stringify([x.name,x.category,x.volume,x.sourceUrl,x.ingredients])).digest("hex");
const fact=value=>({value,sourceUrl:f.sourceUrl,quote:"공식 확인",sourceType:"official_domestic_product_page",verification:"reviewed",checkedAt:"2026-12-04"});
const row={lookupId:id,formulaHash:fingerprint(f),facts:{facialUse:fact("face"),useDirections:fact("얼굴에 펴 바름")}};
const listing={id,name:f.name,category:f.category,volume:f.volume,officialUrl:f.sourceUrl};
const context={isSensitive:false,observedSkin:{surfaceObservation:"normal"},careNeeds:{hydrationNeed:7},ownedProductIds:new Set(),suppressedSlots:new Set()};
const args={listings:{products:[listing]},formulas:{[id]:f},approvals:[],evidence:{[id]:row},context,level:3,now,fingerprint};
const run=patch=>findProvisionalCareCandidates({...args,...patch});
test("separate C candidate without approved score or false safety claim",async()=>{const [p]=await run();expect(p).toMatchObject({id,grade:"C",approvalEffect:"none",texture:null,hydrationLevel:null,sensitivitySafe:false});});
test("missing or changed formula hash fails closed",async()=>{expect(await run({evidence:{[id]:{...row,formulaHash:"0".repeat(64)}}})).toEqual([]);expect(await run({formulas:{[id]:{...f,ingredients:[...f.ingredients].reverse()}}})).toEqual([]);});
test("never bypass an existing recheck hold or reviewed approval",async()=>{for(const status of ["recheck_hold","reviewed"])expect(await run({approvals:[{lookupId:id,catalogAudit:{status}}]})).toEqual([]);});
test("sensitive, unknown, irritated, injured, oily, or suppressed contexts excluded",async()=>{for(const patch of [{isSensitive:true},{isSensitive:undefined},{irritated:["a"]},{observedSkin:{surfaceObservation:"broken"}},{reactionProductId:id},{suppressedSlots:new Set(["cleanser","toner","serum","cream","sunscreen"])}])expect(canShowProvisional({...context,...patch},3)).toBe(false);expect(canShowProvisional(context,8)).toBe(true);expect(await run({level:8})).toEqual([]);});
test("no replacement of retained product and no display for irritation review",async()=>{expect(await run({retained:[{category:"cream"}]})).toEqual([]);expect(await run({slotReviews:{cream:{irritation:true}}})).toEqual([]);});
test("explicit facial use and directions required",async()=>{expect(await run({evidence:{[id]:{...row,facts:{useDirections:fact("얼굴에 바름")}}}})).toEqual([]);});
test("caution ingredients cannot enter pilot even with matching hash",async()=>{let changed={...f,ingredients:[...f.ingredients,"향료"]};expect(await run({formulas:{[id]:changed},evidence:{[id]:{...row,formulaHash:fingerprint(changed)}}})).toEqual([]);});
test("explicit catalogue exclusion, non-KR, wrong volume or source rejected",async()=>{for(const patch of [{isAvailable:false,availabilityReason:"current_product_identity_not_verified"},{sourceMarket:"US"},{volume:"50ml"},{officialUrl:"https://other.example"}])expect(await run({listings:{products:[{...listing,...patch}]}})).toEqual([]);});
test("previous adverse feedback or already owned is excluded",async()=>{expect(await run({context:{...context,ownedProductIds:new Set([id])}})).toEqual([]);expect(await run({context:{...context,personalProductFeedback:{avoided:new Set([id])}}})).toEqual([]);});

test("toner and serum require face use and humectants but not cream emollients",async()=>{
  for(const category of ["toner","serum"]){
    const formula={...f,category,ingredients:["정제수","글리세린","판테놀","잔탄검","부틸렌글라이콜"]};
    const result=await run({formulas:{[id]:formula},listings:{products:[{...listing,category}]},evidence:{[id]:{...row,formulaHash:fingerprint(formula)}}});
    expect(result[0].slot).toBe(category);
  }
});
test("cleanser requires verified cleansing role and rinse instructions",async()=>{
  const formula={...f,category:"cleanser",hydrationSignal:false};
  const evidence={...row,formulaHash:fingerprint(formula),facts:{...row.facts,role:fact("cleansing"),useDirections:fact("물로 헹구세요")}};
  const patch={formulas:{[id]:formula},listings:{products:[{...listing,category:"cleanser"}]}};
  expect((await run({...patch,evidence:{[id]:evidence}}))[0].slot).toBe("cleanser");
  expect(await run({...patch,evidence:{[id]:{...evidence,facts:row.facts}}})).toEqual([]);
});
test("sunscreen requires verified SPF and PA plus UV role",async()=>{
  const formula={...f,category:"sunscreen"};
  const evidence={...row,formulaHash:fingerprint(formula),facts:{...row.facts,role:fact("uv_protection"),sunProtection:fact({spf:"50+",pa:"++++"})}};
  const patch={formulas:{[id]:formula},listings:{products:[{...listing,category:"sunscreen"}]}};
  expect((await run({...patch,evidence:{[id]:evidence}}))[0].sunProtection).toEqual({spf:"50+",pa:"++++"});
  expect(await run({...patch,evidence:{[id]:{...evidence,facts:row.facts}}})).toEqual([]);
});
test("reviewed aggregate only affects comparison with enough reports and matching identity",async()=>{
  const a={lookupId:id,formulaHash:row.formulaHash,volume:f.volume,band:"dry",reviewedAt:"2026-12-04",reviewStatus:"reviewed",scope:"subjective_catalog_reference_only",moisturizingFeel:{positive:20,negative:0}};
  expect((await run({experience:[a]}))[0].experienceAdjustment).toBeGreaterThan(0);
  for(const patch of [{formulaHash:"bad"},{band:"oily"},{reviewStatus:"unreviewed"},{moisturizingFeel:{positive:19,negative:0}}])expect((await run({experience:[{...a,...patch}]}))[0].experienceAdjustment).toBe(0);
});

test("live consented aggregate requires exact catalog hash, reference date, version, skin band and freshness",()=>{
  const p={id,volume:f.volume,category:f.category,formulaHash:row.formulaHash,formulaCheckedAt:f.checkedAt};
  const profile={skinState:{dryness:8,oiliness:2},measurementVersion:"adaptive-skin-axes-v3"};
  const x={product_id:id,volume:f.volume,category:f.category,catalog_formula_hash:row.formulaHash,catalog_formula_checked_at:f.checkedAt,measurement_version:profile.measurementVersion,skin_band:"dry",moisture_signal:1,light_signal:0,rinse_signal:0,refreshed_at:new Date(now).toISOString()};
  expect(getCollectedExperienceAdjustment([x],p,profile,3,now)).toBeGreaterThan(0);
  for(const patch of [{catalog_formula_hash:"bad"},{volume:"50ml"},{catalog_formula_checked_at:"2026-12-03"},{measurement_version:"survey-8-axis-v1"},{skin_band:"oily"},{refreshed_at:"2026-12-03"},{moisture_signal:2}])expect(getCollectedExperienceAdjustment([{...x,...patch}],p,profile,3,now)).toBe(0);
  expect(getCollectedExperienceAdjustment([x,x],p,profile,3,now)).toBe(0);
  expect(getCollectedExperienceAdjustment([x],p,{},3,now)).toBe(0);
});
test("live loader failure does not remove verified provisional candidates",async()=>{
  expect((await run({loadExperience:async()=>{throw Error("unavailable");}}))[0]).toMatchObject({id,experienceAdjustment:0});
});

test("verified listed candidate uses only its exact live cohort and cannot bypass approval",async()=>{
  const listed="listed:4a1746fcbf0c2a0dbbe98e18";
  const profile={skinState:{dryness:8,oiliness:2},measurementVersion:"adaptive-skin-axes-v3"};
  const aggregate={product_id:listed,volume:f.volume,category:f.category,catalog_formula_hash:row.formulaHash,catalog_formula_checked_at:f.checkedAt,measurement_version:profile.measurementVersion,skin_band:"dry",moisture_signal:1,light_signal:1,rinse_signal:0,refreshed_at:new Date(now).toISOString()};
  const loadExperience=jest.fn().mockResolvedValue([aggregate]);
  const patch={listings:{products:[{...listing,id:listed}]},formulas:{[listed]:f},evidence:{[listed]:{...row,lookupId:listed}},skinProfile:profile,loadExperience};
  expect((await run(patch))[0]).toMatchObject({id:listed,grade:"C",approvalEffect:"none",experienceAdjustment:0.25});
  expect(loadExperience).toHaveBeenCalledWith([listed]);
  expect((await run({...patch,loadExperience:async()=>[{...aggregate,product_id:id}]}))[0].experienceAdjustment).toBe(0);
  expect(await run({...patch,approvals:[{lookupId:listed,catalogAudit:{status:"recheck_hold"}}]})).toEqual([]);
});


test("provisional comparison preserves the latest stock rule and rejects explicit safety conflict or reserved basic identity",async()=>{
 for(const patch of [{isAvailable:false},{isAvailable:false,availabilityReason:"out_of_stock"}])expect(await run({listings:{products:[{...listing,...patch}]}})).toHaveLength(1);
 expect(await run({listings:{products:[{...listing,isAvailable:false,availabilityReason:"official_discontinued"}]}})).toEqual([]);
 for(const flagged of [{...row,observations:{confirmedAdverseReaction:true}},{...row,unresolvedVersionConflict:true},{...row,facts:{...row.facts,facialUse:{...row.facts.facialUse,unresolvedConflict:true}}}]){
  expect(await run({evidence:{[id]:flagged}})).toEqual([]);
 }
 expect(await run({approvals:[{lookupId:id,status:"reviewed_basic"}]})).toEqual([]);
});
