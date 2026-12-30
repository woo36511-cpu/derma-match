import { IngredientCombinationResearchDetails } from "./IngredientCombinationResearchDetails";
import { getRoutineCombinationRisk } from "../utils/routineCombination";
import React, { useState, useEffect } from "react";
import { compareBasicCareRecommendations } from "../utils/compareMoisturizerRecommendations";
import { rankBasicCareOptions, canOfferBasicCare, selectReviewedBasicCare, hasReviewedBasicCareRecords, availableBasicCareSlots } from "../utils/basicCareApprovedOptions";
import { basicCareSlots } from "../utils/basicCareSlotPolicy";

const confirmation={adult:true,sensitive:false,activeSkinProblem:false,irritated:false,
 barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
const tendencyLabels={moisture_sealing_signal:"보습막 관련 성분 중심",mixed_moisture_signal:"수분·유분 보습 성분 혼합",humectant_forward_signal:"수분 성분 중심",lipid_signal:"유분 보습 성분 중심",unconfirmed:"피부 유형별 배합 경향 미확인",rinse_off_unconfirmed:"세안 후 피부 적합성 미확인"};
const matchLabels={inferred_match:"현재 피부 유형과 방향 일치 추정",different_tendency:"다른 피부 유형 방향의 배합 신호",unconfirmed:"개인 적합성 미확인"};
const skinPatternLabels={dry:"건조함 중심",balanced:"중성 성향",oily:"유분 중심",combination:"복합성 성향",oily_with_dryness:"유분·건조함 동반",unconfirmed:"피부 성향 미확인"};
const roleLabels={humectant:"수분 보유 관련",emollient:"유연제 관련",occlusive:"수분 증발 억제 관련",barrierLipid:"장벽 지질 관련",soothingRelated:"진정 관련",toneRelated:"피부톤 관련",exfoliatingRelated:"각질 관리 관련",surfactant:"세정 관련 후보",oilAbsorbent:"유분 흡착 관련",cautionSignal:"개인별 주의 신호"};
function QuantitativeDetails({data:q,comparison}) {
 if(!q || !(comparison||q.amounts.length||q.ph.length||q.notes.length||q.conflicts.length))return null;
 const scope={individual:'개별 성분',material:'복합 원료·추출물 등',unspecified:'성분 범위 미분류'};
 const source=x=><a className="underline" href={x.sourceUrl} target="_blank" rel="noreferrer">{x.origin==='measured'?'완제품 분석 실측':'제품 표시'}</a>;
 return <details>
  <summary>함량·pH·시험 근거</summary>
  {q.amounts.map((x,i)=><p key={'a'+i}>{source(x)} · {scope[x.value.scope]} · {x.value.name} {x.value.number}{x.value.unit}
   {x.analysis&&' · '+[x.value.basis,x.analysis.batch,x.analysis.method,x.analysis.conditions,x.analysis.limitations].join(' · ')}
   {x.relatedGoals.length>0&&' · 설문 고민 관련 성분(추정)'}</p>)}
  {q.ph.map((x,i)=><p key={'p'+i}>{source(x)} · pH {x.value.description??(x.value.min===x.value.max?x.value.min:[x.value.min,x.value.max].join('~'))}
   {x.analysis&&' · '+[x.analysis.batch,x.analysis.temperatureC+'℃',x.analysis.dilution,x.analysis.preparation,x.analysis.method,x.analysis.limitations].join(' · ')}</p>)}
  {q.notes.map((x,i)=><p key={'n'+i}><a className="underline" href={x.sourceUrl} target="_blank" rel="noreferrer">제조사 {x.endpoint==='hydration'?'보습':'자극'} 시험 요약</a>
   {' · '+[x.institution,x.population,x.sampleSize&&x.sampleSize+'명',x.site,x.method,x.timepoint,x.reportedValue==null?'수치 미확인':x.reportedValue+' '+x.unit,x.limitations].filter(Boolean).join(' · ')} · 순위 제외</p>)}
  {q.conflicts.length>0&&<p>서로 다른 수치가 확인된 항목은 비교에서 제외했어요.</p>}
  {comparison&&<p>{comparison.reason==='reviewed_head_to_head'?'같은 시험에서 직접 비교한 결과로 동점 순서를 정했어요.':comparison.reason==='in_requested_range'?'요청한 수치 범위에 들어요.':'요청한 수치 범위를 벗어나요.'}</p>}
  <p>표시 함량과 pH로 개인별 효과나 저자극 여부를 판단할 수 없어요.</p>
 </details>;
}
function RangePreference({rows,onApply}) {
 const counts=new Map();
 for(const row of rows) {
  const q=row.publicEvidence?.quantitative;
  if(!q)continue;
  const names=q.amounts.filter(x=>x.origin==='declared'&&x.value.scope==='individual').map(x=>x.value.name);
  if(q.ph.some(x=>x.origin==='declared'&&Number.isFinite(x.value.min)))names.push('pH');
  for(const name of new Set(names))counts.set(name,(counts.get(name)??0)+1);
 }
 const choices=[...counts.keys()].filter(k=>counts.get(k)>1).sort();
 const [name,setName]=useState('');
 const [min,setMin]=useState(''), [max,setMax]=useState('');
 if(!choices.length)return null;
 const valid=choices.includes(name)&&min!==''&&max!==''&&+min>=0&&+min<=+max&&+max<=(name==='pH'?14:100);
 const apply=()=>onApply({origin:'declared',min:+min,max:+max,...(name==='pH'?{field:'productPH'}:
  {field:'ingredientAmount',name,unit:'%',basis:'unspecified'})});
 return <details className="text-xs">
  <summary>표시 수치로 동점 후보 정렬</summary>
  <p>같은 항목이 확인된 동점 후보끼리만 정렬해요. 함량은 %로 환산해 입력해 주세요.</p>
  <select aria-label="표시 항목" value={name} onChange={e=>{setName(e.target.value);setMin('');setMax('');onApply(null);}}>
   <option value="">항목 선택</option>{choices.map(k=><option key={k} value={k}>{k}{k==='pH'?'':' (%)'}</option>)}
  </select>
  <input className="w-20" type="number" step="any" aria-label="최솟값" value={min} onChange={e=>{setMin(e.target.value);onApply(null);}}/>
  <input className="w-20" type="number" step="any" aria-label="최댓값" value={max} onChange={e=>{setMax(e.target.value);onApply(null);}}/>
  <button type="button" disabled={!valid} onClick={apply}>범위 적용</button>
  <button type="button" onClick={()=>{setName('');setMin('');setMax('');onApply(null);}}>초기화</button>
 </details>;
}
function PublicEvidenceDetails({evidence,comparison}){
 if(!evidence)return null;
 const targetLabels={dry:"건성",normal:"중성",oily:"지성",combination:"복합성",normal_dry:"중성·건성",normal_combination:"중성·복합성",combination_oily:"복합성·지성"};
 return <div className="text-xs space-y-1">
  <QuantitativeDetails data={evidence.quantitative} comparison={comparison}/>
  {evidence.confidence&&<p>추가 근거 · {evidence.confidence.texture==="reviewed_description"?"제형 설명 확인":"제형 미확인"} · {evidence.confidence.skinTarget==="reviewed_description"?"대상 피부 설명 확인":"대상 피부 미확인"} · 개인 적합성 실측 아님</p>}
  {evidence.texture&&<p><a className="underline" href={evidence.texture.sourceUrl} target="_blank" rel="noreferrer">{evidence.texture.tier==="B"?"검수된 판매처 제형 설명":"제조사 제형 설명"}</a> · 실측 아님</p>}
  {evidence.skinTarget&&<p><a className="underline" href={evidence.skinTarget.sourceUrl} target="_blank" rel="noreferrer">공개 대상 피부: {targetLabels[evidence.skinTarget.value]}</a> · 개인 적합성 보장 아님</p>}
  {evidence.studies?.map((x,i)=><details key={i}><summary>완제품 공개 시험: {x.study.endpoint} · {x.value.measurement} {x.value.unit}</summary><p>{x.study.institution} · {x.study.sampleSize}명 · {x.study.population} · {x.study.duration}</p>{x.protocol&&<p>시험 부위 {x.protocol.conditions.site} · 판독 시점 {x.protocol.conditions.timepoint} · 대조군 {x.protocol.conditions.control}</p>}<p>방법: {x.study.method} · 조건: {x.study.conditions}</p><p>한계: {x.study.limitations} · <a className="underline" href={x.sourceUrl} target="_blank" rel="noreferrer">출처</a> · 다른 시험과 직접 순위 비교하지 않음</p></details>)}
  {evidence.observations?.length>0&&<p>공개 후기 관찰 자료 있음 (개인 사용 경험, 순위·실측에 미반영)</p>}
 </div>;
}
function FormulaFitDetails({fit}){
 if(!fit)return null;
 return <div className="text-xs space-y-1">
  <p>전성분 기반 추정 (C등급) · {tendencyLabels[fit.tendency]} · {matchLabels[fit.match]}</p>
  {fit.skinPattern&&<p>설문에서 추정한 성향 · {skinPatternLabels[fit.skinPattern]??"미확인"}</p>}
  {fit.supportMatches.map(x=><p key={x.goal}>{x.label} 성분 · {x.ingredients.join(", ")}</p>)}
  {fit.informationalMatches?.map(x=><p key={x.goal}>{x.label} 성분 · {x.ingredients.join(", ")} (참고용, 순위에 미반영)</p>)}
  {fit.composition&&<details><summary>전성분 분류 근거</summary>
   {Object.entries(fit.composition).filter(([,names])=>names.length).map(([role,names])=><p key={role}>{roleLabels[role]}: {names.join(", ")}</p>)}
   {fit.disclosedAmounts?.length>0&&<p>제품에 표시된 함량 · {fit.disclosedAmounts.join(", ")}</p>}
   <p>분류표에서 미분류된 성분 {fit.unclassifiedLabelCount}개 · 미분류는 기능이 없다는 뜻이 아니에요.</p>
  </details>}
  <p>{fit.tendency==="rinse_off_unconfirmed"?"성분 분류만으로 실제 세정력과 씻은 뒤 당김은 알 수 없어요.":"성분명과 표시 순서로 추정했어요. 실제 보습력·사용감·자극·효능은 측정하지 않았어요."}</p>
 </div>;
}
const labels={cleanser:"세안",toner:"토너",serum:"세럼",cream:"보습",sunscreen:"자외선 차단"};
export function BasicCareApprovalOptions({safety,context,routineReview,retained,slotReviews,onRegister,routine}){
 const [confirmed,setConfirmed]=useState(false);
 const [ranges,setRanges]=useState({});
 const [options,setOptions]=useState([]);
 const [finishPreference,setFinishPreference]=useState("");
 const inputs={safety,context,routineReview,retained,slotReviews};
 const eligible=hasReviewedBasicCareRecords&&availableBasicCareSlots(undefined,context).some(slot=>canOfferBasicCare(inputs,slot));
 useEffect(()=>{
  let active=true;
  setRanges({});
  setOptions([]);
  if(eligible&&confirmed)selectReviewedBasicCare({inputs:{safety,context,routineReview,retained,slotReviews},confirmation:{...confirmation,dry:Number.isFinite(context?.level)&&context.level<=4}})
   .then(rows=>{if(active)setOptions(rows);}).catch(()=>{if(active)setOptions([]);});
  else if(!eligible)setConfirmed(false);
  return()=>{active=false;};
 },[eligible,confirmed,safety,context,routineReview,retained,slotReviews]);
 if(!eligible)return null;
 const currentProposals={...routine?.products,...Object.fromEntries(Object.entries(slotReviews??{}).filter(([,row])=>row.alternative).map(([slot,row])=>[slot,row.alternative]))};
 const visible=confirmed?options.filter(x=>canOfferBasicCare(inputs,x.slot??"cream")&&!routineReview.personalProductFeedback?.avoided?.has(x.id)&&!context.ownedProductIds?.has(x.id)&&!getRoutineCombinationRisk({...x,evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true}},Object.entries(currentProposals).filter(([slot])=>slot!==(x.slot??"cream")).map(([,p])=>p),context)):[];
 const slots=basicCareSlots.filter(slot=>visible.some(x=>(x.slot??"cream")===slot));
 return <section className="max-w-3xl mx-auto space-y-3 rounded-2xl border p-4" aria-label="추가 기본관리 추천">
  <h3 className="font-semibold">추가 기본관리 추천</h3>
  <p className="text-sm">안전 조건을 충족하고 확인된 공개 정보와 현행 전성분에 기반한 제한적 성인 기본관리 후보입니다. 기존 추천과 함께 쓸 때의 성분 중복을 확인하고 같은 단계에서 한 가지 대체 후보로만 비교해요. 여러 단계의 비교 후보를 한꺼번에 시작하지 않아요. 추가 정보 부족만으로 일반 기본관리 후보에서 제외하지 않으며, 실제 사용 제한은 지켜요. 사용감과 개인 내약성은 보장하지 않아요.</p>
  <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={confirmed}
   onChange={e=>{setOptions([]);setConfirmed(e.target.checked);}} />
   <span>성인이고 현재 치료가 필요한 피부 문제, 민감함, 자극·손상, 알려진 알레르기 또는 과거 제품 이상반응이 없습니다. 하나라도 해당하거나 확실하지 않으면 선택하지 않겠습니다.</span>
  </label>
  {slots.some(slot=>slot!=="cleanser")&&<label className="block text-sm">제형 선호 <select className="rounded border p-1" value={finishPreference} onChange={e=>setFinishPreference(e.target.value)}><option value="">설문 기준</option><option value="light">가벼움</option><option value="medium">중간</option><option value="rich">리치함</option></select></label>}
  {slots.map(slot=>{
   const baseRows=visible.filter(x=>(x.slot??"cream")===slot);
   const rows=ranges[slot]?rankBasicCareOptions(baseRows,{...context,quantitativePreferences:{[slot]:ranges[slot]}}):baseRows;
   const comparison=compareBasicCareRecommendations({slot,routine,newOptions:rows,context:{...context,finishPreference,personalProductFeedback:routineReview.personalProductFeedback}});
   return <div key={slot} className="space-y-2 rounded-xl border p-3">
    <h4 className="font-medium text-sm">기존 추천과 기본 {labels[slot]} 후보 비교</h4>
    <p className="text-sm">{slot==="cleanser"?"일반 물세안 용도의 후보입니다. 세안 후 당김과 세정력은 비교 자료 부족으로 기존 순서를 유지해요.":"같은 제품군에서 확인된 제형 선호, 피부 유형별 배합 경향과 고민 관련 성분을 비교해요."}</p>
    <RangePreference rows={rows} onApply={r=>setRanges(prev=>({...prev,[slot]:r}))}/>
    <ol className="space-y-2 text-sm">{comparison.map(p=><li key={p.id} className="border-b pb-2 last:border-b-0">
     {p.name} {p.volume??"용량 미확인"} · {p.kind==="established"?"기존 추천":`추가 기본 ${labels[slot]}`} · {p.finishBasis==="internal_reviewed_profile"?"내부 평가":p.finishBasis==="manufacturer_description"?"검수된 공개 설명":"제형 미확인"} · {p.comparison==="matches"?"선호 일치":p.comparison==="differs"?"선호와 다름":p.comparison==="not_comparable"?"제형 비교 불가":"별도 선호 없음"}
     <p className="text-xs">종합 적합도: {p.overallFit===null?"비교 자료 부족":`${p.overallFit.toFixed(1)} (내부 평가, 임상 효과 아님)`} · {slot==="cleanser"?"세안 후 당김: 비교 자료 부족":slot==="sunscreen"?(p.sunProtection?`SPF${p.sunProtection.spf} PA${p.sunProtection.pa}`:"SPF·PA 미확인"):`보습 지원: ${p.hydrationSupport===null?"미확인":p.hydrationSupport+"/10 (내부 평가)"}`}</p>
     <p className="text-xs">확인된 관련 성분: {p.ingredientSignals?.length?p.ingredientSignals.join(", "):"비교 자료 부족"} · 사용감 보정: {p.experienceFit===null?"보정 미적용":"사용자 응답 집계 반영 (자가 보고)"}</p>
     <FormulaFitDetails fit={p.formulaFit}/>
    </li>)}</ol>
    {rows.map(p=><article key={p.id} className="rounded-xl border p-3 space-y-1">
     <p className="font-medium">{p.name} {p.volume??"용량 미확인"}</p>
     <p className="text-sm">{p.manufacturerPurpose} · {p.dailyReview?"현행 전성분 확인":"전성분 및 공식 사용법 확인"}</p>
     <FormulaFitDetails fit={p.formulaFit}/>
     <PublicEvidenceDetails evidence={p.publicEvidence} comparison={p.quantitativeComparison}/>
     <IngredientCombinationResearchDetails product={p} context={context} reviewedFormula/>
     {p.sunProtection&&<p className="text-sm">공식 표시 SPF{p.sunProtection.spf} PA{p.sunProtection.pa}</p>}
     {p.comparison==="description_matches_preference"&&slot!=="cleanser"&&<p className="text-sm font-medium">가벼운 제형 선호와 검수된 공개 설명이 일치해요.</p>}
     {p.directions?<p className="text-sm">{p.directions}</p>:<p className="text-xs">제품별 상세 사용법 미확인 · 제품 표시를 확인하세요.</p>}
     {p.cautionIngredients?.length>0&&<p className="text-sm">개인별 확인이 필요한 성분: {p.cautionIngredients.join(", ")} (실제 자극도는 미확인)</p>}
     {p.dailyReview?.faceBasis==="verified_daily_category_inference"&&<p className="text-xs">성인 얼굴용 데일리 제품군으로 분류했으며 개별 사용 부위·사용감은 확인된 정보만 표시해요.</p>}
     {p.practicalReview?.roleBasis==="verified_formula_and_usage_inference"&&<p className="text-xs">기본관리 용도는 검수 전성분과 공식 사용법을 바탕으로 추정했어요.</p>}
     <p className="text-sm">{slot==="cleanser"?"세안 후 당김·세정력·자극 정도 미확인.":"실제 수분감·제형·자극 정도 미확인."} 좁은 부위에 소량 사용하고 이상 반응이 생기면 중단하세요.</p>
     <a className="underline text-sm" href={p.sourceUrl} target="_blank" rel="noreferrer">공식 제품 정보</a>
    </article>)}
    {typeof onRegister==="function"&&<button type="button" className="underline text-sm" onClick={()=>onRegister(slot)}>이미 사용 중인 제품 등록 및 재검사에서 사용감 기록 ({labels[slot]})</button>}
   </div>;
  })}
 </section>;
}
