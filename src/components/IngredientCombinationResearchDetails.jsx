import { getFormulaCombinationResearch, getMoisturizerAdjunctResearch } from "../utils/ingredientCombinationResearch";

export function IngredientCombinationResearchDetails({product,context={},reviewedFormula=false}) {
 const candidate=reviewedFormula?{...product,evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true}}:product;
 const records=[...getFormulaCombinationResearch(candidate),...getMoisturizerAdjunctResearch(candidate,context)];
 if(!records.length)return null;
 return <div className="space-y-2 text-xs border-t border-line pt-2">
   <p className="font-semibold">성분 배합·병용 연구 (이 제품 자체의 시험 결과 아님)</p>
   {records.map(rule=><div key={rule.id}>
     <p>{rule.finding}</p><p className="text-slate-600">{rule.limitation}</p>
     {rule.sources.map((url,index)=><a key={url} href={url} className="underline mr-2" target="_blank" rel="noreferrer">연구 근거 {index+1}</a>)}
   </div>)}
 </div>;
}
