import { useEffect, useState } from "react";
import { DetailDisclosure } from "./DetailDisclosure";
import { getExperienceQuestionPlan } from "../utils/experienceQuestionPriority";
import { loadProductExperienceFit } from "../services/productExperience";
import { browserFingerprint } from "../utils/provisionalCareCandidates";
import { matchCoverage, prioritizeCoverage } from "../utils/experienceCoverage";

export const blankProductExperience = {
  purchaseSource: "unsure", lightweight: "", moisturizingFeel: "", tightness: "",
};

function Rating({ label, positive, negative, value, onChange }) {
  return <label className="block">
    <span className="block font-medium">{label}</span>
    <select value={value} onChange={event => onChange(event.target.value)} className="mt-2 w-full rounded-xl border p-2 sm:w-auto">
      <option value="">잘 모르겠어요 / 응답 안 함</option>
      <option value="0">보통이었어요</option>
      <option value="1">{positive}</option>
      <option value="-1">{negative}</option>
    </select>
  </label>;
}

function ProductQuestions({ product, answer, onAnswer, skinProfile }) {
  const cleanser = product.category === "cleanser";
  const defaultOrder = cleanser ? ["tightness", "moisturizingFeel", "lightweight"] : ["moisturizingFeel", "lightweight"];
  const [plan, setPlan] = useState(null);
  const profileDry=skinProfile?.skinState?.dryness;
  const profileOil=skinProfile?.skinState?.oiliness;
  const profileVersion=skinProfile?.measurementVersion;
  useEffect(() => {
    let active=true;
    setPlan(null);
    if (!product.catalogFormula) return () => { active=false; };
    const run=async()=>{
      const base=await getExperienceQuestionPlan(product);
      const id=product.experienceLookupId??product.id;
      let row=null;
      const f=product.catalogFormula;
      if (base.verified && f.name===product.name && f.category===product.category &&
          f.volume===product.volume && f.sourceUrl===product.officialUrl) {
        const hash=await browserFingerprint(f).catch(()=>null);
        if (hash) {
          const rows=await loadProductExperienceFit([id]).catch(()=>[]);
          row=matchCoverage(rows,{id,volume:product.volume,category:product.category,
            formulaHash:hash,formulaCheckedAt:product.catalogFormulaCheckedAt},
            {skinState:{dryness:profileDry,oiliness:profileOil},measurementVersion:profileVersion});
        }
      }
      if(active) setPlan({product,profileDry,profileOil,profileVersion,...prioritizeCoverage(base,row,product.category)});
    };
    run().catch(()=>{});
    return ()=>{active=false;};
  },[product,profileDry,profileOil,profileVersion]);
  const currentPlan=plan?.product===product && plan.profileDry===profileDry &&
    plan.profileOil===profileOil && plan.profileVersion===profileVersion?plan:null;
  const order = currentPlan?.order ?? defaultOrder;
  const questions = {
    lightweight: {label: cleanser ? "얼굴에 펴 바를 때 가볍게 느껴졌나요?" : "바른 직후 가볍게 느껴졌나요?", positive:"가벼웠어요", negative:"무겁게 느껴졌어요"},
    moisturizingFeel: {label: cleanser ? "헹군 직후 피부가 촉촉하게 느껴졌나요?" : "바른 직후 피부가 촉촉하게 느껴졌나요?", positive:"촉촉했어요", negative:"건조하게 느껴졌어요"},
    tightness: {label:"헹군 직후 피부가 당겼나요?",positive:"당겼어요",negative:"당기지 않았어요"},
  };
  const officialUrl = product.officialUrl?.startsWith("https://") ? product.officialUrl : null;
  return <div className="mt-3 space-y-3">
    <label className="block">
      <span className="block font-medium">어디에서 구매했나요?</span>
      <select value={answer.purchaseSource} onChange={event => onAnswer("purchaseSource", event.target.value)}
        className="mt-2 w-full rounded-xl border p-2 sm:w-auto">
        <option value="unsure">기억나지 않아요</option>
        {officialUrl && <option value="official_link">디얼신스가 안내한 공식 링크에서 구매했어요</option>}
        <option value="coupang">쿠팡에서 구매했어요</option>
        <option value="other">다른 경로로 구매했어요</option>
      </select>
    </label>
    {officialUrl && <a href={officialUrl} target="_blank" rel="noreferrer" className="block underline underline-offset-2">공식 제품 정보</a>}
    <p className="text-sm text-slate-600">아직 사용감 정보가 충분하지 않은 항목부터 확인해요. 답할 수 있는 항목만 선택해 주세요.</p>
    {order.map(field => <Rating key={field} {...questions[field]} value={answer[field]}
      onChange={value => onAnswer(field, value)} />)}
  </div>;
}

export function ProductExperienceQuestions({ products, drafts, consented, onConsent, onSelect, onAnswer, onWithdraw, busy, status, skinProfile }) {
  const hasSelection = products.some(product => drafts[product.id]);
  return <DetailDisclosure title="써본 제품의 사용감 남기기 (선택)">
    <fieldset disabled={busy} className="space-y-3">
      {products.length ? <p>이번 재검사 기간에 얼굴에 직접 써본 제품만 골라주세요.</p>
        : <p>써본 제품을 내 루틴에 담으면 다음 재검사에서 사용감을 남길 수 있어요.</p>}
      {products.map(product => <fieldset key={product.id} className="rounded-xl border border-slate-200 p-3">
        <legend className="px-1 font-semibold">{product.name}{product.volume && ` · ${product.volume}`}</legend>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={Boolean(drafts[product.id])} onChange={event => onSelect(product.id, event.target.checked)} />
          이 제품을 써봤어요
        </label>
        {drafts[product.id] && <ProductQuestions product={product} answer={drafts[product.id]} skinProfile={skinProfile}
          onAnswer={(field, value) => onAnswer(product.id, field, value)} />}
      </fieldset>)}
      {hasSelection && <label className="flex items-start gap-2">
        <input type="checkbox" className="mt-1" checked={consented} onChange={event => onConsent(event.target.checked)} />
        <span>선택한 제품의 구매 경로·사용감과 이번 재검사의 건조함·유분 점수를 제품 검수 및 다른 사용자에게 제공하는 피부 상태별 비교 추천 통계에 사용하는 데 동의해요. 계정당 제품·용량별 한 건을 저장하며, 원본 답변과 개인별 피부 점수는 공개하지 않아요. 충분한 표본의 요약 통계만 사용하며 언제든 철회할 수 있어요. 철회 후 통계는 다음 시간별 집계에서 갱신돼요.</span>
      </label>}
      <button type="button" className="underline underline-offset-2" onClick={onWithdraw}>이전에 보낸 사용감 답변 모두 철회하기</button>
    </fieldset>
    {status && <p role="status" className="mt-2">{status}</p>}
  </DetailDisclosure>;
}
