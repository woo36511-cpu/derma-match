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


test("real Bioderma 500ml formula code requires manual review against approved 200ml without altering either identity",()=>{
 const id="lookup:bioderma:1300",approvedId="lookup:bioderma:1406",current=formulas[id];
 const reviewed=approvals.find(x=>x.lookupId===approvedId&&x.catalogAudit?.status==="reviewed");
 expect(current.volume).toBe("500ml");
 expect(reviewed.volume).toBe("200ml");
 expect(current.ingredients.at(-1)).toBe("세라마이드이오피 (BI 669 V4)");
 expect(formulas[approvedId].ingredients.at(-1)).toBe("세라마이드이오피");
 const snapshot=JSON.stringify({current,reviewed,previous:formulas[approvedId]});
 const check=formula=>relatedBasicCareApprovalConflict({lookupId:id,formula,listing:{brand:"바이오더마"},approvals:[reviewed],formulas});
 expect(check(current)).toBe("related_formula_code_review");
 expect(check(formulas["lookup:bioderma:1336"])).toBe("related_existing_formula");
 const changed={...current,ingredients:["판테놀",...current.ingredients.slice(1)]};
 expect(check(changed)).toBeNull();
 const concentration={...current,ingredients:[...current.ingredients.slice(0,-1),"세라마이드이오피 (100 ppm)"]};
 expect(check(concentration)).toBeNull();
 const version={...current,ingredients:[...current.ingredients.slice(0,-1),"세라마이드이오피 (BI 669 V5)"]};
 expect(check(version)).toBe("related_formula_code_review");
 expect(JSON.stringify({current,reviewed,previous:formulas[approvedId]})).toBe(snapshot);
});

test("a related unresolved hold takes precedence regardless of approval ordering",()=>{
 const reviewed={...old,lookupId:"lookup:sample:100",catalogAudit:{status:"reviewed"}};
 expect(check([reviewed,old])).toBe("related_recheck_hold");
 expect(check([old,reviewed])).toBe("related_recheck_hold");
});

test("a BI-looking suffix outside Bioderma is not treated as a recognized formula code",()=>{
 const candidate={...f,ingredients:["정제수","글리세린 (BI 669 V4)"]};
 const reviewed={...old,catalogAudit:{status:"reviewed"}};
 expect(check([reviewed],candidate)).toBeNull();
});
