import {compareMoisturizerRecommendations} from "./compareMoisturizerRecommendations";
import {getProductById} from "./productCatalog";
const medium=getProductById(72),rich=getProductById(73);
const newLight={id:"lookup:aestura:1117",name:"에스트라 아토베리어365 로션",volume:"150ml",manufacturerFinish:"light"};
const unknown={id:"new:unknown",name:"미확인",manufacturerFinish:null};
const routine={products:{cream:rich},selectionEvidence:{cream:{alternatives:[{productId:72}]}}};
test("new and established products share a preference comparison; same-attribute ties keep established order",()=>{
 const rows=compareMoisturizerRecommendations({routine,newOptions:[newLight,unknown],context:{finishPreference:"light"}});
 expect(medium.texture).toBe("medium");expect(rich.texture).toBe("rich");
 expect(rows.map(r=>r.id)).toEqual([newLight.id,73,72,unknown.id]);
 expect(rows[0].finishBasis).toBe("manufacturer_description");expect(rows[1].finishBasis).toBe("internal_reviewed_profile");
 expect(rows.at(-1).comparison).toBe("not_comparable");
 const reverse=compareMoisturizerRecommendations({routine,newOptions:[newLight],context:{finishPreference:"rich"}});
 expect(reverse[0].id).toBe(73);
 // Explicit synthetic tie: preserve established candidate order; no newcomer bonus.
 const tie=compareMoisturizerRecommendations({routine:{products:{cream:{...medium,texture:"light"}}},newOptions:[newLight],context:{finishPreference:"light"}});
 expect(tie.map(r=>r.id)).toEqual([72,newLight.id]);
});
test("without preference keep actual routine ranking; avoid excluded or held products and do not show duplicate",()=>{
 const rows=compareMoisturizerRecommendations({routine,newOptions:[newLight,{...newLight,id:72}]});
 expect(rows.map(x=>x.id)).toEqual([73,72,newLight.id]);
 const avoided=compareMoisturizerRecommendations({routine,newOptions:[newLight],context:{personalProductFeedback:{avoided:new Set([72,newLight.id])}}});
 expect(avoided.map(x=>x.id)).toEqual([73]);
 expect(compareMoisturizerRecommendations({routine,newOptions:[]})).toEqual([]);
});

test("uses the full eligible candidate list, preserving its original order when no preference is selected",()=>{
 const source={products:{cream:rich},selectionEvidence:{cream:{alternatives:[],comparisonCandidateIds:[73,72]}}};
 const rows=compareMoisturizerRecommendations({routine:source,newOptions:[newLight],context:{level:3}});
 expect(rows.map(x=>x.id)).toEqual([73,72,newLight.id]);
 expect(rows[0].overallFit).not.toBeNull();expect(rows[0].ingredientSignals.length).toBeGreaterThan(0);
 expect(rows[2].overallFit).toBeNull();expect(rows[2].hydrationSupport).toBeNull();
});
