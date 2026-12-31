import { COMBINATION_RESEARCH_GAPS, getDeclaredResearchIngredientKeys, getFormulaCombinationResearch, getLayerRiskResearch, getCombinationRolePreference, getToneCombinationRolePreference, getMoisturizerAdjunctResearch } from "./ingredientCombinationResearch";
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

test("expanded research matches exact ingredients without granting efficacy or routine synergy",()=>{
 const find=(p,id)=>getFormulaCombinationResearch(p).find(x=>x.id===id);
 expect(find(product("글리세린","나이아신아마이드"),"niacinamide_glycerol")).toMatchObject({rolePreference:false,productEffect:"unconfirmed",eligibilityEffect:"none"});
 expect(find(product("아스코빅애씨드","마데카소사이드"),"ascorbic_madecassoside")).toBeTruthy();
 expect(find(product("아스코빌글루코사이드","병풀추출물"),"ascorbic_madecassoside")).toBeUndefined();
 expect(find(product("레티날","바쿠치올"),"retinal_bakuchiol_vigna")).toBeUndefined();
 expect(find(product("알파알부틴","코직애씨드"),"alpha_arbutin_kojic")).toMatchObject({rolePreference:false,concentrationMatch:"unconfirmed"});
 expect(getDeclaredResearchIngredientKeys(["판테놀 (100ppm)","다이포타슘글리시리제이트"])).toEqual(["panthenol","dipotassium_glycyrrhizate"]);
 const p={...product("세라마이드엔피","나이아신아마이드"),sensitivitySafe:true,careProfile:{hydrationSupport:6,barrierSupport:6}};
 expect(getMoisturizerAdjunctResearch(p,{currentFamilies:["retinoid","benzoyl"]}).map(x=>x.id)).toContain("acne_therapy_ceramide_niacinamide");
 expect(getMoisturizerAdjunctResearch(p,{currentFamilies:["retinoid"]}).map(x=>x.id)).not.toContain("acne_therapy_ceramide_niacinamide");
 for(const gap of COMBINATION_RESEARCH_GAPS)expect(gap).toMatchObject({rankEffect:"none",eligibilityEffect:"none"});
});

test("complete ledger pair inventory distinguishes observed raw strings from research-group matches",()=>{
 const names=new Set(), pairs=new Map(), associated=new Set(), groups={};
 let matched=0, screened=0, leaveOn=0;
 const active=/판테놀|나이아신|세라마이드|마데카소사이드|글리시리제이트|레티[놀날닐]|바쿠치올|펩타이드|알부틴|코직|아스코빅|아스코빌|트라넥|살리실|글라이콜릭|락틱애씨드|히알루론|페룰/u;
 const key=(a,b)=>JSON.stringify([a,b]); // already sorted
 for(const f of Object.values(verifiedFormulas)){
  screened++;
  const ns=[...new Set(f.ingredients.map(x=>String(x).normalize("NFKC").trim()).filter(Boolean))].sort();
  ns.forEach(x=>names.add(x));
  for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++){
   const k=key(ns[i],ns[j]);pairs.set(k,(pairs.get(k)||0)+1);
  }
  const category=f.category==="moisturizer"?"cream":f.category;
  if(["toner","serum","cream","sunscreen"].includes(category))leaveOn++;
  const hits=getFormulaCombinationResearch({category,fullIngredients:f.ingredients,evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true}});
  if(hits.length)matched++;
  for(const h of hits){
   groups[h.id]=(groups[h.id]||0)+1;
   expect(h.productEffect).toBe("unconfirmed");
   expect(h.eligibilityEffect).toBe("none");
   const relevant=ns.map(n=>[n,getDeclaredResearchIngredientKeys([n]).filter(k=>h.ingredients.includes(k))]).filter(([,ks])=>ks.length);
   for(let i=0;i<relevant.length;i++)for(let j=i+1;j<relevant.length;j++)
    if(relevant[i][1].some(x=>relevant[j][1].some(y=>x!==y)))associated.add(key(relevant[i][0],relevant[j][0]));
  }
 }
 for(const k of associated)expect(pairs.has(k)).toBe(true);
 expect(screened).toBe(Object.keys(verifiedFormulas).length);
 expect(matched).toBeLessThanOrEqual(leaveOn);
 const priority=[...pairs].filter(([k])=>!associated.has(k)&&JSON.parse(k).every(n=>active.test(n))).sort((a,b)=>b[1]-a[1]).slice(0,20);
 console.info("combination coverage audit",JSON.stringify({screened,leaveOn,matched,noMatchingGroup:screened-matched,normalizedRawStrings:names.size,observedRawPairs:pairs.size,groupAssociatedRawPairs:associated.size,noMatchedGroupRawPairs:pairs.size-associated.size,groups,priority}));
 // Association is not pair-specific study coverage, and no match is not evidence of safety.
});

test("active-focused research distinguishes exact vitamin E and vitamin C forms and preserves high-risk rules",()=>{
 const find=(p,id)=>getFormulaCombinationResearch(p).find(x=>x.id===id);
 const b3b5e="niacinamide_panthenol_tocopheryl_acetate";
 expect(find(product("나이아신아마이드","판테놀","토코페릴아세테이트"),b3b5e)).toMatchObject({rolePreference:false,productEffect:"unconfirmed"});
 expect(find(product("나이아신아마이드","판테놀","토코페롤"),b3b5e)).toBeUndefined();
 expect(find(product("niacinamide","panthenol","palmitoylethanolamide"),"panthenol_niacinamide_pea")).toBeTruthy();
 const p=product("나이아신아마이드","마그네슘아스코빌포스페이트","하이알루로닉애씨드");
 expect(find(p,"niacinamide_map_hyaluronic_acid")).toMatchObject({rolePreference:false,eligibilityEffect:"none"});
 expect(find(product("나이아신아마이드","소듐아스코빌포스페이트","소듐하이알루로네이트"),"niacinamide_map_hyaluronic_acid")).toBeUndefined();
 expect(getToneCombinationRolePreference(p,{goal:"tone",comfort:"comfortable",special:"none",isSensitive:false})).toBe(0);
 expect(getLayerRiskResearch(["acid"],["benzoyl"]).id).toBe("exfoliant_benzoyl");
});


test("panthenol niacinamide and exact ceramide NP study never implies efficacy or rank gain",()=>{
 const id="panthenol_niacinamide_ceramide_np";
 for(const alias of ["세라마이드엔피","세라마이드3","Ceramide NP","Ceramide 3"]){
  expect(getFormulaCombinationResearch(product("판테놀","나이아신아마이드",alias)).find(x=>x.id===id)).toMatchObject({rolePreference:false,productEffect:"unconfirmed",eligibilityEffect:"none",concentrationMatch:"unconfirmed"});
 }
 expect(getFormulaCombinationResearch(product("판테놀","나이아신아마이드","세라마이드에이피")).some(x=>x.id===id)).toBe(false);
 expect(getFormulaCombinationResearch(product("판테놀","나이아신아마이드","세라마이드")).some(x=>x.id===id)).toBe(false);
 expect(getCombinationRolePreference(product("판테놀","나이아신아마이드","세라마이드엔피"),dry,3)).toBe(0);
});

test("new medical-context active research remains non-transferable and does not change routine ranking or safety rules",()=>{
 const ids=["niacinamide_beta_arbutin_hydroquinone_safety","multi_active_tone_proprietary_hq_comparison","niacinamide_panthenol_tocopheryl_acetate_tretinoin_adjunct"];
 const gaps=COMBINATION_RESEARCH_GAPS.filter(x=>ids.includes(x.id));
 expect(gaps.map(x=>x.id)).toEqual(ids);
 for(const gap of gaps)expect(gap).toMatchObject({rankEffect:"none",eligibilityEffect:"none",checkedAt:"2026-12-30"});
 const p=product("나이아신아마이드","알부틴","트라넥사믹애씨드","아스코빅애씨드","판테놀","토코페릴아세테이트");
 expect(getFormulaCombinationResearch(p).some(x=>ids.includes(x.id))).toBe(false);
 expect(getToneCombinationRolePreference(p,{goal:"tone",comfort:"comfortable",special:"none",isSensitive:false,experience:"tolerated"})).toBe(0);
 expect(getLayerRiskResearch(["acid"],["retinoid"]).id).toBe("exfoliant_retinoid");
});


test("retinal and azelaic concentrate trial remains formula-specific and never overrides ranking or existing exfoliant risk",()=>{
 const id="retinal_azelaic_anhydrous_concentrate";
 expect(COMBINATION_RESEARCH_GAPS.find(x=>x.id===id)).toMatchObject({rankEffect:"none",eligibilityEffect:"none",scope:"specific_same_concentrate_mixed_with_moisturizer",checkedAt:"2026-12-31"});
 const p=product("레티날","아젤라익애씨드");
 expect(getFormulaCombinationResearch(p).some(x=>x.id===id)).toBe(false);
 expect(getCombinationRolePreference(p,dry,3)).toBe(0);
 expect(getToneCombinationRolePreference(p,{goal:"tone",comfort:"comfortable",special:"none",isSensitive:false})).toBe(0);
 expect(getLayerRiskResearch(["acid"],["retinoid"]).id).toBe("exfoliant_retinoid");
});
