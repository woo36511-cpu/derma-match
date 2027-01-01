import { chooseCompatibleLeaveOn, getRoutineCombinationRisk, getRoutineRiskFamilies, getRoutineStackingRisk } from "./routineCombination";
import { getIngredientFamilies } from "./ingredientCompatibility";
import { buildDynamicRoutine } from "./routineRecommendation";
import { getProductById } from "./productCatalog";

const p = (id, ...fullIngredients) => ({ id, name: "fixture "+id, fullIngredients, ingredients:[], evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true} });
const acid = p("a","살리실릭애씨드"), retinol = p("r","retinol"), benzoyl = p("b","benzoyl peroxide"), vitaminC = p("v","ascorbic acid");
const hydration = p("h","글리세린","히알루론산","판테놀","세라마이드엔피");
test.each([[acid,retinol],[retinol,benzoyl],[acid,benzoyl],[acid,p("a2","glycolic acid")],[retinol,vitaminC]])("a stacking rule is symmetric for separate new products", (a,b) => {
 expect(getRoutineCombinationRisk(a,[b])).toBeTruthy();
 expect(getRoutineCombinationRisk(b,[a])).toBeTruthy();
});
test("shared support ingredients or ordinary niacinamide with vitamin C are not universal conflicts",()=>{
 expect(getRoutineCombinationRisk(hydration,[p("h2","글리세린","히알루론산","판테놀","세라마이드엔피")])).toBeNull();
 expect(getRoutineCombinationRisk(p("n1","niacinamide"),[p("n2","niacinamide")])).toBeNull();
 expect(getRoutineCombinationRisk(p("n1","niacinamide"),[vitaminC])).toBeNull();
});
test("reviewed high-intensity niacinamide profile avoids extra niacinamide in both directions",()=>{
 const high=p(13,"niacinamide"), ordinary=p("n","niacinamide");
 expect(getRoutineCombinationRisk(high,[ordinary])).toBe("reviewed_high_intensity_overlap");
 expect(getRoutineCombinationRisk(ordinary,[high])).toBe("reviewed_high_intensity_overlap");
});
test("do not classify distinct salicylate esters as exfoliants",()=>{
 const esters=p("e","벤질살리실레이트","에틸헥실살리실레이트","부틸옥틸살리실레이트","benzyl salicylate","citric acid");
 expect(getIngredientFamilies(esters)).not.toContain("acid");
 expect(getRoutineCombinationRisk(esters,[retinol])).toBeNull();
 expect(getRoutineRiskFamilies(acid)).toContain("acid");
});
test("choose an alternative instead of presenting an incompatible toner and serum",()=>{
 const selected=chooseCompatibleLeaveOn({toner:[acid,p("t","panthenol")],serum:[retinol],cream:[hydration]});
 expect(selected).toEqual({toner:expect.objectContaining({id:"t"}),serum:retinol,cream:hydration});
});
test("maximize compatible slots and hold an unresolvable slot rather than suggest stacking",()=>{
 const selected=chooseCompatibleLeaveOn({toner:[acid],serum:[retinol],cream:[p("c","retinol"),hydration]});
 expect(selected.cream).toBe(hydration);
 expect(selected.serum).toBe(retinol);
 expect(selected.toner).toBeNull();
 const complete=chooseCompatibleLeaveOn({toner:[acid],serum:[p("s","panthenol")],cream:[p("c","retinol"),hydration]});
 expect(complete).toEqual({toner:acid,serum:expect.objectContaining({id:"s"}),cream:hydration});
});
test("respect already used active products and uncertain routine information",()=>{
 expect(getRoutineCombinationRisk(acid,[],{currentFamilies:["retinoid"]})).toBeTruthy();
 expect(getRoutineCombinationRisk(retinol,[],{rinseOffFamilies:["acid"]})).toBeTruthy();
 expect(getRoutineCombinationRisk(retinol,[],{uncertainActives:["unidentified"]})).toBeTruthy();
 expect(getRoutineCombinationRisk(hydration,[],{currentFamilies:["unknown"]})).toBeNull();
 expect(getRoutineStackingRisk(["vitaminC"],["acid"])).toBeTruthy();
});
test("every actual recommendation bundle and its single-slot replacements avoid known stacking",()=>{
 for (const level of [1,3,5,7,10]) for (const isSensitive of [true,false]) for(const mainConcern of ["none","dehydration","oiliness","closed_comedones"]){
  const context={isSensitive,mainConcern,troubleScore:0,basicOnly:true,careNeeds:{hydrationNeed:5}};
  const routine=buildDynamicRoutine(level,context);
  for(const [slot,selected] of Object.entries(routine.products)){
    if(!selected)continue;
    const others=Object.entries(routine.products).filter(([key])=>key!==slot).map(([,p])=>p);
    expect(getRoutineCombinationRisk(selected,others,context)).toBeNull();
    for(const row of routine.selectionEvidence[slot]?.alternatives??[]){
      const candidate=getProductById(row.productId);
      expect(candidate).toBeTruthy();
      expect(getRoutineCombinationRisk(candidate,others,context)).toBeNull();
    }
  }
 }
});

test("retinoid context excludes incompatible actual cleanser before fixing the routine", () => {
 const context = {isSensitive:false,mainConcern:"none",troubleScore:0,basicOnly:true,currentFamilies:["retinoid"],level:5};
 const rejected = getProductById(61);
 expect(rejected).toBeTruthy();
 expect(getRoutineCombinationRisk(rejected,[],context)).toBeTruthy();
 const routine = buildDynamicRoutine(5,context);
 expect(routine.products.cleanser).toBeTruthy();
 expect(routine.products.cleanser.id).not.toBe(61);
 for (const [slot,product] of Object.entries(routine.products)) {
   const others = Object.entries(routine.products).filter(([s])=>s!==slot).map(([,p])=>p);
   expect(getRoutineCombinationRisk(product,others,context)).toBeNull();
   for (const row of routine.selectionEvidence[slot]?.alternatives??[]) {
     expect(getRoutineCombinationRisk(getProductById(row.productId),others,context)).toBeNull();
   }
 }
});
