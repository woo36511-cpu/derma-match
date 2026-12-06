import {relatedBasicCareApprovalConflict} from "./relatedBasicCareApprovalConflict";
import formulas from "../data/verifiedRoutineFormulas.json";
import approvals from "../data/catalogRecommendationApprovals.json";

const id="lookup:sample:500";
const f={name:"샘플 보습 크림",category:"moisturizer",volume:"500ml",ingredients:["정제수","글리세린"]};
const p={brand:"샘플"};
const old={lookupId:"lookup:sample:200",name:f.name,brand:p.brand,category:"cream",volume:"200ml",fullIngredients:[...f.ingredients],catalogAudit:{status:"recheck_hold"}};
const check=(a,formula=f)=>relatedBasicCareApprovalConflict({lookupId:id,formula,listing:p,approvals:a});
test("same product different volume cannot bypass an unresolved hold, even if the formula changed",()=>{
 expect(check([old])).toBe("related_recheck_hold");
 expect(check([old],{...f,ingredients:["정제수","판테놀"]})).toBe("related_recheck_hold");
 expect(check([{...old,lookupId:"lookup:other:200",brand:"다른 브랜드"}])).toBeNull();
 expect(check([{...old,name:"다른 크림"}])).toBeNull();
});
test("same named reviewed formulation is not a new recommendation solely because volume changed",()=>{
 const reviewed={...old,catalogAudit:{status:"reviewed"}};
 expect(check([reviewed])).toBe("related_existing_formula");
 expect(check([reviewed],{...f,ingredients:["정제수","판테놀"]})).toBeNull();
});
test("current Bioderma 500ml cannot bypass the related 200ml hold while that hold exists",()=>{
 const current=formulas["lookup:bioderma:1301"];
 const held=approvals.filter(x=>x.lookupId==="lookup:bioderma:1391"&&x.catalogAudit?.status==="recheck_hold");
 const live=held.flatMap(a=>current?[relatedBasicCareApprovalConflict({lookupId:"lookup:bioderma:1301",formula:current,listing:{brand:"바이오더마"},approvals:[a],formulas})]:[]);
 expect(live.every(x=>x==="related_recheck_hold")).toBe(true);
 console.log("RELATED_HOLD_AUDIT "+JSON.stringify({id:"lookup:bioderma:1301",related:"lookup:bioderma:1391",checked:live.length,blocked:live.filter(Boolean).length}));
});
