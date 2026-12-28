import { getFormulaCombinationResearch, getLayerRiskResearch, getCombinationRolePreference, getToneCombinationRolePreference, getMoisturizerAdjunctResearch } from "./ingredientCombinationResearch";
import { getRoutineStackingRisk } from "./routineCombination";
import { products } from "../data/products";
import { compareCombinationResearchTies } from "./recommendationScoring";
import verifiedFormulas from "../data/verifiedRoutineFormulas.json";

const product=(...fullIngredients)=>({name:"fixture",category:"cream",fullIngredients,evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true}});
const dry={isSensitive:false,mainConcern:"dehydration",careNeeds:{hydrationNeed:8,lightTextureNeed:2}};
test("glycerin and petrolatum co-declaration yields role clue, not clinical efficacy; separated products do not",()=>{
 const p=product("글리세린","페트롤라툼");
 expect(getFormulaCombinationResearch(p)[0]).toMatchObject({id:"glycerol_petrolatum",scope:"same_formula",productEffect:"unconfirmed",eligibilityEffect:"none"});
 expect(getCombinationRolePreference(p,dry,3)).toBe(1);
 expect(getCombinationRolePreference(p,dry,8)).toBe(0);
 expect(getCombinationRolePreference(p,{...dry,pricePreference:"important"},3)).toBe(0);
 expect(getCombinationRolePreference(p,{...dry,isSensitive:true},3)).toBe(0);
 expect(getFormulaCombinationResearch(product("글리세린"))).toEqual([]);
 expect(getFormulaCombinationResearch(product("페트롤라툼"))).toEqual([]);
 expect(getFormulaCombinationResearch({...p,evidence:{fullIngredientsVerified:false}})).toEqual([]);
});
test("lipid composition does not establish ratio, and derivative names do not imply the tested C/E/ferulic solution",()=>{
 expect(getFormulaCombinationResearch(product("세라마이드엔피","콜레스테롤","리놀레익애씨드"))[0]).toMatchObject({id:"barrier_lipid_mixture",rolePreference:false,concentrationMatch:"unconfirmed"});
 expect(getFormulaCombinationResearch(product("아스코빌글루코사이드","토코페릴아세테이트","페룰릭애씨드"))).toEqual([]);
 expect(getFormulaCombinationResearch(product("아스코빅애씨드","토코페롤","페룰릭애씨드"))[0].id).toBe("c_e_ferulic");
});
test("tone evidence requires same formula and verified exact disclosed concentration for tie clue, never product efficacy",()=>{
 const tone={goal:"tone",comfort:"comfortable",special:"none",isSensitive:false,experience:"tolerated"};
 const p=product("나이아신아마이드","트라넥사믹애씨드");
 expect(getFormulaCombinationResearch(p)[0].id).toBe("niacinamide_txa");
 expect(getToneCombinationRolePreference(p,tone)).toBe(0);
 const matched={...p,activeIngredients:[{name:"나이아신아마이드",concentration:2,unit:"%",concentrationVerified:true,sourceType:"official_domestic_product_page"},{name:"트라넥사믹애씨드",concentration:2,unit:"%",concentrationVerified:true,sourceType:"official_domestic_product_page"}]};
 expect(getFormulaCombinationResearch(matched)[0]).toMatchObject({concentrationMatch:"same_disclosed_percent_only",productEffect:"unconfirmed"});
 expect(getToneCombinationRolePreference(matched,tone)).toBe(1);
 expect(getToneCombinationRolePreference(matched,{...tone,special:"unknown"})).toBe(0);
 expect(getToneCombinationRolePreference(matched,{...tone,isSensitive:undefined})).toBe(0);
 expect(getToneCombinationRolePreference(matched,{...tone,highIntensity:true})).toBe(0);
 expect(getToneCombinationRolePreference({...matched,activeIngredients:matched.activeIngredients.map(x=>({...x,concentrationVerified:false}))},tone)).toBe(0);
 expect(getFormulaCombinationResearch(product("niacinamide","N-acetyl glucosamine"))[0].id).toBe("niacinamide_nag");
});
test("separate moisturizer adjunct evidence preserves drug versus cosmetic and product limits",()=>{
 const p={...product("글리세린"),sensitivitySafe:true,careProfile:{hydrationSupport:6,barrierSupport:6}};
 expect(getMoisturizerAdjunctResearch(p,{currentFamilies:["retinoid"]})[0]).toMatchObject({id:"retinoid_moisturizer",productEffect:"unconfirmed"});
 expect(getCombinationRolePreference(p,{currentFamilies:["retinoid"]},5)).toBe(1);
 expect(getMoisturizerAdjunctResearch(p,{currentFamilies:["acid"]})[0].id).toBe("exfoliant_moisturizer");
 expect(getMoisturizerAdjunctResearch({...p,fullIngredients:["레티놀"]},{currentFamilies:["retinoid"]})).toEqual([]);
 expect(getMoisturizerAdjunctResearch({...p,sensitivitySafe:false},{currentFamilies:["retinoid"]})).toEqual([]);
});
test("the risk engine uses cited pair rules symmetrically and retains medical exceptions only as context",()=>{
 for(const [a,b,id] of [["acid","retinoid","exfoliant_retinoid"],["acid","benzoyl","exfoliant_benzoyl"],["retinoid","benzoyl","retinoid_benzoyl"],["acid","acid","duplicate_intensive"],["retinoid","vitaminC","intensive_vitamin_c_unknown"]]){
  expect(getLayerRiskResearch([a],[b]).id).toBe(id);
  expect(getLayerRiskResearch([b],[a]).id).toBe(id);
  expect(getRoutineStackingRisk([a],[b])).toBeTruthy();
 }
 expect(getLayerRiskResearch(["niacinamide"],["vitaminC"])).toBeNull();
 expect(getLayerRiskResearch(["high:niacinamide","niacinamide"],["niacinamide"]).grade).toBe("conservative_policy_not_direct_pair_evidence");
});
test("census of verified formula candidates and runtime products never assigns efficacy or eligibility",()=>{
 const counts={};
 for(const f of Object.values(verifiedFormulas)){
  const category=f.category==="moisturizer"?"cream":f.category;
  for(const m of getFormulaCombinationResearch({category,fullIngredients:f.ingredients,evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true}})){
   counts[m.id]=(counts[m.id]??0)+1;
   expect(m.productEffect).toBe("unconfirmed");
   expect(m.eligibilityEffect).toBe("none");
  }
 }
 for(const p of products)for(const m of getFormulaCombinationResearch(p))expect(m.productEffect).toBe("unconfirmed");
 console.info("combination research census",JSON.stringify({verified:Object.keys(verifiedFormulas).length,counts}));
});

test("actual recommendation tie comparator never displaces higher score or unverified evidence",()=>{
 const basic={...product("글리세린"),id:10001,texture:"rich",sensitivitySafe:false,beginnerFriendly:true};
 const supported={...product("글리세린","페트롤라툼"),id:10002,texture:"rich",sensitivitySafe:false,beginnerFriendly:true};
 const score={total:10,moistureDistance:0,parts:{careFit:10},evidence:{eligible:true,formulaVerified:true}};
 const ranked=[basic,supported];
 const scores=new Map([[basic.id,score],[supported.id,score]]);
 expect(compareCombinationResearchTies(ranked,scores,dry,3)).toEqual([supported,basic]);
 expect(compareCombinationResearchTies(ranked,scores,{...dry,pricePreference:"important"},3)).toEqual(ranked);
 scores.set(supported.id,{...score,total:9});
 expect(compareCombinationResearchTies(ranked,scores,dry,3)).toEqual(ranked);
 scores.set(supported.id,{...score,evidence:{eligible:true,formulaVerified:false}});
 expect(compareCombinationResearchTies(ranked,scores,dry,3)).toEqual(ranked);
});
