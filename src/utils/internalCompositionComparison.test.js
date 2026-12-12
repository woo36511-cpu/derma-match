import {compareInternalCompositionTies} from "./recommendationScoring";
const make=(id,rank)=>({id,category:"cream",texture:"medium",beginnerFriendly:true,sensitivitySafe:false,legacyLookupIds:["lookup:"+id],catalogAudit:{status:"reviewed",careProfileSource:"internal_conservative_assessment"},careProfile:{hydrationSupport:3,lightweightFit:5,soothingSupport:0,congestionSupport:0,barrierSupport:0},evidence:{sources:[{url:"https://example.test/"+id}]},internalComposition:{version:"composition-comparison-v1",grade:"C",approvalEffect:"none",lookupId:"lookup:"+id,category:"moisturizer",sourceUrl:"https://example.test/"+id,referenceFamilies:15,relative:{humectantDiversity:rank}}});
test("composition tie break uses comparable eligible positions only and cannot waive safety",()=>{
 const a=make(1,30),b=make(2,80),u={...make(3,99),internalComposition:undefined},blocked=make(4,100);
 const rows=[a,u,b,blocked],scores=new Map(rows.map(p=>[p.id,{total:5,moistureDistance:1,evidence:{eligible:p.id!==4}}]));
 const ctx={isSensitive:false,troubleScore:0,mainConcern:"dehydration",careNeeds:{hydrationNeed:8}};
 expect(compareInternalCompositionTies(rows,scores,ctx).map(p=>p.id)).toEqual([2,3,1,4]);
 expect(compareInternalCompositionTies(rows,scores,{...ctx,isSensitive:true})).toEqual(rows);
 expect(compareInternalCompositionTies(rows,scores,{...ctx,troubleScore:1})).toEqual(rows);
 scores.set(2,{...scores.get(2),total:6});expect(compareInternalCompositionTies(rows,scores,ctx)).toEqual(rows);
});
