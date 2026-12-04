import { useEffect,useState } from "react";
import { DetailDisclosure } from "./DetailDisclosure";
import { canShowProvisional,findProvisionalCareCandidates } from "../utils/provisionalCareCandidates";
import listings from "../data/routineLookupExpansion.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import evidence from "../data/catalogQualificationEvidence.json";

export function ProvisionalCareCandidates({context,level,retained,slotReviews,onRegister}) {
  const [requested,setRequested]=useState(false);
  const [result,setResult]=useState(null);
  const allowed=canShowProvisional(context,level) && !retained?.some(p=>["cream","moisturizer"].includes(p.category)) &&
    !slotReviews?.cream?.items?.length && !slotReviews?.cream?.irritation;
  useEffect(()=>{
    if (!requested || !allowed) return undefined;
    let current=true;
    setResult(null);
    findProvisionalCareCandidates({listings,formulas,approvals,evidence,context,level,retained,slotReviews})
      .then(rows=>{if(current)setResult({context,level,rows});})
      .catch(()=>{if(current)setResult({context,level,rows:[]});});
    return ()=>{current=false;};
  },[requested,allowed,context,level,retained,slotReviews]);
  if (!allowed) return null;
  const rows=result?.context===context && result.level===level ? result.rows : null;
  return <DetailDisclosure title="사용감 확인 중인 보습제 비교 (선택)">
    <p className="text-sm">정식 추천과 별개인 잠정 비교 후보예요. 얼굴용도와 전성분은 확인했지만 실제 수분감·발림성·자극 정도는 아직 충분히 확인되지 않았어요. 편안한 기존 제품을 바꿀 필요는 없어요.</p>
    {!requested && <button type="button" className="care-secondary" onClick={()=>setRequested(true)}>잠정 비교 후보 확인하기</button>}
    {requested && !rows && <p role="status">제품 근거를 확인 중이에요.</p>}
    {requested && rows?.length===0 && <p>지금 조건에 해당하는 잠정 비교 후보가 없어요.</p>}
    {rows?.map(p=><article key={p.id} className="space-y-2 rounded-xl border p-3">
      <p className="text-xs font-semibold">C · 사용감 확인 중 / 정식 추천 아님</p>
      <h4 className="font-bold">{p.name} · {p.volume}</h4>
      <p className="text-sm">보습 관련 확인 성분: {p.moisturizingIngredients.join(", ")}</p>
      <p className="text-sm">공식 사용법: {p.directions}</p>
      <p className="text-sm">실제 보습감·제형·자극은 미확인. 새 제품을 시도한다면 한 번에 하나만 좁은 부위에 소량 사용하고, 불편하면 중단하세요.</p>
      <a className="underline text-sm" href={p.officialUrl} target="_blank" rel="noreferrer">공식 제품 정보</a>
      {onRegister && <button type="button" className="care-secondary" onClick={()=>onRegister("cream")}>이미 써본 제품이라면 등록하기</button>}
    </article>)}
    {rows?.length>0 && <p className="text-sm">실제로 사용한 제품을 내 루틴에 등록하면 2주 재검사에서 가벼움과 촉촉함을 선택해 기록할 수 있어요. 참여는 선택이에요.</p>}
  </DetailDisclosure>;
}
