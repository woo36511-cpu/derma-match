import {getExperienceQuestionPlan} from "./experienceQuestionPriority";

const now=Date.parse("2026-12-15T12:00:00Z"), checkedAt="2026-12-14", id="lookup:fixture:1", hash="a".repeat(64), sourceUrl="https://example.test/1";
const f={name:"fixture cleanser",volume:"100ml",category:"cleanser",sourceUrl,checkedAt,ingredients:["정제수","글리세린"]};
const p={id,name:f.name,category:f.category,volume:f.volume,officialUrl:sourceUrl,catalogFormula:f};
const fact=value=>({value,sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",checkedAt,quote:"fixture"});
const row={lookupId:id,formulaHash:hash,facts:{texture:fact("light"),fitBand:fact("normal_rinse")}};
const options={now,evidenceById:{[id]:row},alternateById:{},fingerprint:async()=>hash};
test("missing rinse evidence is prioritized; all existing questions remain answerable",async()=>{
 const result=await getExperienceQuestionPlan(p,options);
 expect(result).toEqual({order:["tightness","moisturizingFeel","lightweight"],priority:["tightness"],verified:true});
 const updated={...row,facts:{texture:fact("light"),rinseComfort:fact("reviewed_for_normal_rinse")}};
 expect(await getExperienceQuestionPlan(p,{...options,evidenceById:{[id]:updated}})).toMatchObject({order:["moisturizingFeel","tightness","lightweight"],priority:["moisturizingFeel"]});
});
test("mismatched, conflicting or stale evidence does not deprioritize collection",async()=>{
 for(const o of [{...options,evidenceById:{[id]:{...row,formulaHash:"b".repeat(64)}}},{...options,evidenceById:{[id]:{...row,unresolvedConflict:true}}},{...options,fingerprint:async()=>null}]){
  expect(await getExperienceQuestionPlan(p,o)).toEqual({order:["tightness","moisturizingFeel","lightweight"],priority:["tightness","moisturizingFeel","lightweight"],verified:false});
 }
 const stale={...row,facts:{texture:{...fact("light"),checkedAt:"2025-01-01"}}};
 expect((await getExperienceQuestionPlan(p,{...options,evidenceById:{[id]:stale}})).priority).toHaveLength(3);
});
test("leave-on products never receive cleanser-specific questions",async()=>{
 const result=await getExperienceQuestionPlan({category:"serum"},options);
 expect(result.order).toEqual(["moisturizingFeel","lightweight"]);
});
