// Existing qualification ingredient-name rules, shared without changing their matching semantics.
const normalize = s => String(s).normalize('NFKC').trim();
const bare = s => normalize(s).replace(/\s*\([\d,.\s]+(?:ppm|%)\)\s*$/iu,'');
const ingredientRules = {
  humectants: /^(글리세린|부틸렌글라이콜|프로판다이올|베타인|판테놀|소듐하이알루로네이트|하이알루로닉애씨드)$/u,
  emollients: /^(스쿠알란|미네랄오일|카프릴릭\/카프릭트라이글리세라이드|세테아릴알코올)$/u,
  barrierRelated: /^(세라마이드[\p{L}]+|콜레스테롤|피토스핑고신)$/u,
  soothingRelated: /^(판테놀|알란토인|베타-글루칸|약모밀추출물)$/u,
  toneRelated: /^(나이아신아마이드|트라넥사믹애씨드|알파-알부틴|아스코빅애씨드|소듐아스코빌포스페이트|마그네슘아스코빌포스페이트)$/u,
  cleansingAbsorbents: /^(카올린|벤토나이트|숯가루|일라이트|몬모릴로나이트)$/u,
  cautionSignals: /^(향료|티트리잎오일|4-터피네올|석시닉애씨드|살리실릭애씨드|살리실산|글라이콜릭애씨드|레티놀|레티날|에탄올|변성알코올)$/u,
};
function matchIngredientSignals(ingredients){
 if(!Array.isArray(ingredients)||ingredients.some(x=>typeof x!=="string"||!x.trim()))return {};
 return Object.fromEntries(Object.entries(ingredientRules).map(([k,re]) => [k,ingredients.filter(x => re.test(bare(x)))]));
}
module.exports={matchIngredientSignals};
