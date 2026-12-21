// Versioned internal composition comparison; no approval or medical claims.
 const axisNames=['humectant','emollient','occlusive','barrierLipid','soothingRelated','toneRelated','exfoliatingRelated','surfactant','oilAbsorbent','cautionSignal'];
 const dictionary={
 humectant:/^(글리세린|글리세롤|glycerin|glycerol|부틸렌글라이콜|butylene glycol|프로판다이올|propanediol|펜틸렌글라이콜|pentylene glycol|베타인|betaine|판테놀|panthenol|소듐하이알루로네이트|sodium hyaluronate|하이알루로닉애씨드|hyaluronic acid|트레할로오스|trehalose|소듐pca|sodium pca|소르비톨|sorbitol|우레아|urea|자일리톨|xylitol|글루코오스|glucose)$/iu,
 emollient:/^(스쿠알란|squalane|미네랄오일|mineral oil|카프릴릭\/카프릭트라이글리세라이드|caprylic\/capric triglyceride|세테아릴알코올|cetearyl alcohol|세틸알코올|cetyl alcohol|다이메티콘|dimethicone|시어버터|shea butter|해바라기씨오일|유채씨오일|호호바씨오일|마카다미아씨오일|하이드로제네이티드폴리이소부텐|hydrogenated polyisobutene|에틸헥실팔미테이트|ethylhexyl palmitate|아이소프로필미리스테이트|isopropyl myristate)$/iu,
 occlusive:/^(페트롤라툼|petrolatum|미네랄오일|mineral oil|다이메티콘|dimethicone|시어버터|shea butter|비즈왁스|beeswax|마이크로크리스탈린왁스|microcrystalline wax|파라핀|paraffin)$/iu,
 barrierLipid:/^(세라마이드[\p{L}]+|ceramide [a-z]+|콜레스테롤|cholesterol|피토스핑고신|phytosphingosine|스핑고신|sphingosine)$/iu,
 soothingRelated:/^(판테놀|panthenol|알란토인|allantoin|베타-글루칸|beta-glucan|마데카소사이드|madecassoside|아시아티코사이드|asiaticoside|병풀추출물|centella asiatica extract|약모밀추출물|디포타슘글리시리제이트|dipotassium glycyrrhizate|비스아볼올|bisabolol)$/iu,
 toneRelated:/^(나이아신아마이드|niacinamide|트라넥사믹애씨드|tranexamic acid|알파-알부틴|alpha-arbutin|아스코빅애씨드|ascorbic acid|아스코빌글루코사이드|ascorbyl glucoside)$/iu,
 exfoliatingRelated:/^(살리실릭애씨드|살리실산|salicylic acid|카프릴로일살리실릭애씨드|카프릴로일살리실산|capryloyl salicylic acid|글라이콜릭애씨드|글리콜릭애씨드|glycolic acid|락틱애씨드|lactic acid|만델릭애씨드|mandelic acid|글루코노락톤|gluconolactone|파파인|papain|브로멜라인|bromelain)$/iu,
 surfactant:/코코일|라우로일|미리스토일|코카미도프로필베타인|코코베타인|라우릴베타인|글루코사이드|설포석시네이트|이세티오네이트|글루타메이트|타우레이트|설페이트|코코암포|cocoyl|lauroyl|glucoside|isethionate|glutamate|taurate|sulfate|cocoampho/iu,
 oilAbsorbent:/^(카올린|kaolin|벤토나이트|bentonite|숯가루|charcoal powder|일라이트|illite|몬모릴로나이트|montmorillonite|실리카|silica)$/iu,
 cautionSignal:/^(향료|fragrance|parfum|리모넨|limonene|리날룰|linalool|시트랄|citral|에탄올|ethanol|변성알코올|alcohol denat\.?|레티놀|retinol|레티날|retinal|코직애씨드|kojic acid|바쿠치올|bakuchiol|멘톨|menthol|캄파|camphor|4-터피네올|석시닉애씨드|succinic acid|벤조일퍼옥사이드|benzoyl peroxide|하이드롤라이즈드해면)$/iu};
 const clean=x=>x.normalize('NFKC').trim().toLowerCase().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,'');
function classifyCompositionIngredients(ingredients){
 const names=[...new Set(ingredients.map(clean))];
 return Object.fromEntries(axisNames.map(k=>[k,names.filter(n=>dictionary[k].test(n))]));
}
function buildInternalComparison({listings,formulas,scopeCheck=()=>null,excludedIds=[],now=Date.now()}={}){
 const version='composition-comparison-v1',categories=['cleanser','toner','serum','moisturizer'];
 const date=x=>Date.parse(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+'T00:00:00+09:00':x);
 const byId=new Map(),excluded=new Set([...(listings?.discontinued??[]).map(p=>p.id),...excludedIds]),rows={},skipped=[],cohorts={};
 for(const p of listings?.products??[]){if(byId.has(p.id))throw Error('Duplicate listing ID');byId.set(p.id,p);}
 for(const [id,f] of Object.entries(formulas??{}).sort(([a],[b])=>a.localeCompare(b))){
  const p=byId.get(id);
  if(!f||!categories.includes(f.category)){skipped.push({id,reason:'outside_core_categories'});continue;}
  if(!p||excluded.has(id)||scopeCheck(p)||(p.sourceMarket&&p.sourceMarket!=='KR')||p.name!==f.name||p.category!==f.category||!f.volume||p.volume!==f.volume||p.officialUrl!==f.sourceUrl||!/^https:\/\//u.test(f.sourceUrl??'')||!Number.isFinite(date(f.checkedAt))||date(f.checkedAt)>now||now-date(f.checkedAt)>90*86400000||!Array.isArray(f.ingredients)||!f.ingredients.length||f.ingredients.some(i=>typeof i!=='string'||!i.trim())){skipped.push({id,reason:'current_identity_or_scope_unverified'});continue;}
  const names=[...new Set(f.ingredients.map(clean))],signals=classifyCompositionIngredients(f.ingredients);
  const recognized=new Set(Object.values(signals).flat());
  const axes={humectantDiversity:signals.humectant.length,emollientDiversity:signals.emollient.length,occlusiveDiversity:signals.occlusive.length,barrierLipidDiversity:signals.barrierLipid.length,soothingRelatedDiversity:signals.soothingRelated.length,toneRelatedDiversity:signals.toneRelated.length,exfoliatingRelatedDiversity:signals.exfoliatingRelated.length,surfactantDiversity:signals.surfactant.length,oilAbsorbentDiversity:signals.oilAbsorbent.length};
  // Counts describe recognized distinct labels, NOT concentration, strength or clinical benefit.
  const familySignature=JSON.stringify([p.brand,f.name,f.category,f.ingredients]);
  const row={id,name:f.name,brand:p.brand,category:f.category,volume:f.volume,sourceUrl:f.sourceUrl,checkedAt:f.checkedAt,ingredientCount:f.ingredients.length,recognizedLabelCount:recognized.size,unclassifiedLabelCount:names.length-recognized.size,grade:'C',signals,axes,relative:{},actualHydration:null,actualTexture:null,actualIrritation:null,actualCleansingPower:null,clinicalEfficacyValidated:false,approvalEffect:'none'};
  rows[id]=row;const c=cohorts[f.category]??=(new Map());if(!c.has(familySignature))c.set(familySignature,axes);
 }
 const summary={};
 for(const category of categories){
  const c=[...(cohorts[category]?.values()??[])],group=Object.values(rows).filter(r=>r.category===category);
  const applicable=category==='cleanser'?['surfactantDiversity','humectantDiversity','oilAbsorbentDiversity']:['humectantDiversity','emollientDiversity','occlusiveDiversity','barrierLipidDiversity','soothingRelatedDiversity','toneRelatedDiversity','exfoliatingRelatedDiversity'];
  // Empirical midrank among same-category distinct declared product families.
  // No numeric rank for an axis without a recognized ingredient or adequate comparison population.
  const hist=Object.fromEntries(applicable.map(k=>{const h={};for(const v of c)h[v[k]]=(h[v[k]]??0)+1;return [k,h]}));
  for(const row of group)for(const k of applicable){const n=row.axes[k];const h=hist[k],lower=Object.entries(h).reduce((s,[v,count])=>s+(Number(v)<n?count:0),0);row.relative[k]=n>0&&c.length>=10?Math.round(100*(lower+(h[n]??0)/2)/c.length):null;}
  summary[category]={productIds:group.length,referenceFamilies:c.length,axisDistributions:hist};
 }
 return {version,rows,summary,skipped,interpretation:'C-grade declared ingredient composition diversity only; not potency, measured hydration, texture, tolerability, cleansing performance or evidence of safety. Zero matched labels is not absence of function.',approvalEffect:'none'};
}
module.exports={buildInternalComparison,classifyCompositionIngredients,normalizeCompositionIngredient:clean};
