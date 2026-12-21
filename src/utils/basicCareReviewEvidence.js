// Deterministic review of already verified domestic evidence; no invented scores.
const functional=require('./qualificationFunctionalReview.js');
const current=(x,now)=>{const t=Date.parse(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+'T00:00:00+09:00':x);return Number.isFinite(t)&&t<=now&&now-t<=90*86400000;};
const https=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
const conflict=e=>e?.unresolvedConflict===true||e?.observations?.unresolvedConflict===true||e?.observations?.unresolvedVersionConflict===true||Object.values(e?.facts??{}).some(x=>x?.unresolvedConflict===true);
const verified=(id,f,hash,e,k,now)=>{
 const x=e?.facts?.[k];
 return f&&e?.lookupId===id&&e?.formulaHash===hash&&https(f.sourceUrl)&&!conflict(e)&&current(f.checkedAt,now)&&x?.sourceUrl===f.sourceUrl&&x.sourceType==='official_domestic_product_page'&&x.verification==='reviewed'&&current(x.checkedAt,now)&&typeof x.quote==='string'&&x.quote.trim()?x:null;
};
const slotCaution=/향료|fragrance|parfum|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|limonene|linalool|에탄올|변성알코올|alcohol denat|레티놀|레티날|retinoid|retinol|retinal|살리실|salicyl|글라이콜릭애씨드|락틱애씨드|만델릭|글루코노락톤|벤조일퍼옥사이드|트라넥사믹|알파-알부틴|아스코빅애씨드|멘톨|캄파|파파인|브로멜라인|4-터피네올|석시닉애씨드|하이드롤라이즈드해면|스피큘|spicule|t-부틸알코올|tert-butyl alcohol|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질|장미꽃).*(?:오일|oil)/iu;
const special=/클렌징\s*밤|cleansing\s*balm|패드|마스크|필링|스크럽|딥\s*클렌징|모공|미백|주름\s*개선|레티|여드름|트러블|팩\s*투\s*폼|팩\s*겸용|팩으로|스킨\s*팩|클레이|떡솝|미스트|버블|스팟|메이크업|리무버|스피큘|spicule|리들\s*샷|reedle\s*shot|\b(?:AHA|BHA|PHA|LHA)\b/iu;
const rinse=/헹구|헹굼|헹궈|헹굴|씻어|씻음|씻기|rinse/iu;
const noRinse=/헹굴\s*필요\s*(?:없|없이)|헹구지\s*(?:않|말)|(?:물|미온수|온수)\s*없이|씻어내지\s*(?:않|말)|no\s*rinse|without\s*rinsing/iu;
const surfactant=/코코일|라우로일|미리스토일|코카미도프로필베타인|코코베타인|라우릴베타인|글루코사이드|설포석시네이트|이세티오네이트|글루타메이트|타우레이트|설페이트|코코암포|아미노프로필/iu;
const humectant=/^(글리세린|프로판다이올|부틸렌글라이콜|판테놀|베타인|소듐하이알루로네이트)$/u;
const clean=x=>String(x).normalize('NFKC').trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,'');
function deriveCategoryReview({id,formula:f,hash,evidence:e,functionalReviewRecord,now=Date.now()}){
 if(!['cleanser','toner','serum'].includes(f?.category)||!Array.isArray(f.ingredients)||!f.ingredients.length||f.ingredients.some(x=>typeof x!=='string'||!x.trim()||slotCaution.test(x))||functional.additionalActiveReview(f.ingredients))return null;
 const facts=Object.fromEntries(['facialUse','useDirections','role','routineFormat','precautions'].map(k=>[k,verified(id,f,hash,e,k,now)]));
 const v=k=>facts[k]?.value;
 const o=e?.observations??{};
 const claims=[f.name,o.officialCaution,o.officialCautionQuote,o.internalCaution,o.caution,o.officialClaim,o.officialFormat,o.descriptiveTexture,...functional.functionalClaimText(o),facts.role?.quote,facts.useDirections?.quote,v('useDirections')].filter(Boolean).join(' ');
 if(Object.values(facts).some(x=>!x)||v('facialUse')!=='face'||v('role')!==(f.category==='cleanser'?'cleansing':'hydration')||typeof v('useDirections')!=='string'||!v('useDirections').trim()||v('precautions')!=='ordinary_use_precautions'||!/이상|자극|상처|붉|가려|irritation|discontinue|wound/iu.test(facts.precautions.quote)||special.test(claims)||functional.functionalGap(functional.classifyFunctional({id,hash,evidence:e,reviewRecord:functionalReviewRecord})))return null;
 const format=v('routineFormat'),directions=v('useDirections'),isCleanser=f.category==='cleanser';
 if(isCleanser){
  if(!['foam','gel'].includes(format)||!(format==='foam'?/폼|거품|foam/iu:/젤|gel/iu).test(f.name)||/밀크|오일|워터|미셀라|milk|oil|micellar/iu.test(f.name)||!rinse.test(directions)||!/미온수|온수|물|water/iu.test(directions)||noRinse.test(directions)||!f.ingredients.some(x=>surfactant.test(x)))return null;
 }else if(format!=='leave_on'||rinse.test(directions)||f.hydrationSignal!==true||!f.ingredients.some(x=>humectant.test(clean(x))))return null;
 const reviewedAt=[f.checkedAt,...Object.values(facts).map(x=>x.checkedAt)].sort((a,b)=>Date.parse(a)-Date.parse(b))[0];
 return {lookupId:id,formulaHash:hash,sourceUrl:f.sourceUrl,reviewedAt,ordinaryUseConfirmed:true,unresolvedCautions:false,format,rinseOff:isCleanser,basis:'derived_reviewed_official_facts_v1',reviewNote:'기존 검증된 공식 사용법·용도·제형 형태·주의사항 및 전성분의 보수적 규칙 검토. 개인 내약성이나 실측 효능 검증이 아님.'};
}
const targetBands={dry:['dry'],normal:['balanced'],combination:['balanced'],oily:['oily'],normal_dry:['dry','balanced'],normal_combination:['balanced'],combination_oily:['balanced','oily']};
const targetScopeBySlot={cream:'general_adult_verified_target_basic_moisturizing_only',cleanser:'general_adult_verified_target_basic_rinse_off_cleansing_only',toner:'general_adult_verified_target_basic_toner_hydration_only',serum:'general_adult_verified_target_basic_serum_hydration_only',sunscreen:'general_adult_verified_target_basic_sunscreen_only'};
function band(level){return !Number.isFinite(level)||level<1||level>10?null:level<=4?'dry':level<=6?'balanced':'oily';}
function targetReview({id,formula:f,hash,evidence:e,now=Date.now()}){
 const t=verified(id,f,hash,e,'skinTarget',now),tex=verified(id,f,hash,e,'texture',now);
 if(!t||!Object.hasOwn(targetBands,t.value))return null;
 const bands=targetBands[t.value].filter(b=>b!=='oily'||f.category==='cleanser'||tex?.value==='light');
 return {formulaHash:hash,sourceUrl:t.sourceUrl,checkedAt:t.checkedAt,quote:t.quote,target:t.value,bands,textureBasis:bands.includes('oily')&&f.category!=='cleanser'?{value:tex.value,sourceUrl:tex.sourceUrl,checkedAt:tex.checkedAt,quote:tex.quote}:null};
}
const dailyScopeBySlot={cream:'general_adult_daily_formula_moisturizing',cleanser:'general_adult_daily_formula_rinse_off',toner:'general_adult_daily_formula_toner',serum:'general_adult_daily_formula_serum',sunscreen:'general_adult_daily_formula_sunscreen'};
function matchingTargetRecord(r,level){const b=band(level);return b!==null&&(Object.values(targetScopeBySlot).includes(r.scope)?r.skinTargetReview?.bands?.includes(b)===true:Object.values(dailyScopeBySlot).includes(r.scope)?r.dailyReview?.version==='daily_basic_minimum_v1':b==='dry');}
module.exports={deriveCategoryReview,targetReview,band,targetScopeBySlot,dailyScopeBySlot,matchingTargetRecord,slotCaution};
