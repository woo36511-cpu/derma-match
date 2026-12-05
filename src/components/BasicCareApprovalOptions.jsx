import React, { useState, useEffect } from "react";
import { compareMoisturizerRecommendations } from "../utils/compareMoisturizerRecommendations";
import { canOfferBasicCare, selectReviewedBasicCare, hasReviewedBasicCareRecords } from "../utils/basicCareApprovedOptions";

const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,
 barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};

export function BasicCareApprovalOptions({safety,context,routineReview,retained,slotReviews,onRegister,routine}){
 const [confirmed,setConfirmed]=useState(false);
 const [options,setOptions]=useState([]);
 const inputs={safety,context,routineReview,retained,slotReviews};
 const eligible=hasReviewedBasicCareRecords && canOfferBasicCare(inputs);
 // The confirmation is temporary and is not a research-data consent or saved health record.
 // Re-evaluate whenever the inputs change; no stale asynchronous result is rendered.
 useEffect(()=>{
  let active=true;
  if(eligible&&confirmed)selectReviewedBasicCare({inputs:{safety,context,routineReview,retained,slotReviews},confirmation})
   .then(rows=>{if(active)setOptions(rows);}).catch(()=>{if(active)setOptions([]);});
  else setOptions([]);
  return()=>{active=false;};
 },[eligible,confirmed,safety,context,routineReview,retained,slotReviews]);
 if(!eligible)return null;
 const visible=confirmed?options.filter(x=>!routineReview.personalProductFeedback?.avoided?.has(x.id)&&!context.ownedProductIds?.has(x.id)):[];
 const comparison=compareMoisturizerRecommendations({routine,newOptions:visible,context:{...context,personalProductFeedback:routineReview.personalProductFeedback}});
 return <section className="max-w-3xl mx-auto space-y-3 rounded-2xl border p-4" aria-label="추가 기본 보습 추천">
  <h3 className="font-semibold">추가 기본 보습 추천</h3>
  <p className="text-sm">건조한 피부의 기본 보습 후보입니다. 기존 추천과 확인된 제형 선호를 비교하되, 사용감·개인 내약성 미확인으로 기존 종합 점수는 변경하지 않아요.</p>
  <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={confirmed}
   onChange={e=>{setOptions([]);setConfirmed(e.target.checked);}} />
   <span>성인이고 현재 건조함 외 피부 문제, 민감함, 자극·손상, 알려진 알레르기 또는 과거 제품 이상반응이 없습니다. 하나라도 해당하거나 확실하지 않으면 선택하지 않겠습니다.</span>
  </label>
  {comparison.length>0&&<div className="space-y-2 rounded-xl border p-3">
   <h4 className="font-medium text-sm">기존 추천과 기본 보습 후보 비교</h4>
   <p className="text-sm">현재 확인된 제형 선호 기준 순서입니다. 제조사 설명과 내부 평가를 구분하며 전체 효능 우열은 아니에요.</p>
   <ol className="space-y-1 text-sm">{comparison.map(p=><li key={p.id}>
    {p.name} {p.volume} · {p.kind==="established"?"기존 추천":"추가 기본 보습"} · {p.finishBasis==="internal_reviewed_profile"?"내부 평가":"공식 설명"} · {p.comparison==="matches"?"선호 일치":p.comparison==="differs"?"선호와 다름":p.comparison==="not_comparable"?"제형 비교 불가":"별도 선호 없음"}
   </li>)}</ol>
  </div>}
  {visible.map(p=><article key={p.id} className="rounded-xl border p-3 space-y-1">
   <p className="font-medium">{p.name} {p.volume}</p>
   <p className="text-sm">{p.manufacturerPurpose} · 전성분 및 공식 사용법 확인</p>
   {p.comparison==="description_matches_preference"&&<p className="text-sm font-medium">가벼운 제형 선호와 공식 설명이 일치해요.</p>}
   <p className="text-sm">{p.directions}</p>
   <p className="text-sm">실제 수분감·제형·자극 정도 미확인. 좁은 부위에 소량 사용하고 이상 반응이 생기면 중단하세요.</p>
   <a className="underline text-sm" href={p.sourceUrl} target="_blank" rel="noreferrer">공식 제품 정보</a>
  </article>)}
  {visible.length>0&&typeof onRegister==="function"&&<button type="button" className="underline text-sm" onClick={()=>onRegister("cream")}>이미 사용 중인 제품 등록 및 재검사에서 사용감 기록</button>}
 </section>;
}
