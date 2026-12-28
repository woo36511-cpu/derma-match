import { getRoutineReactionOptions } from "../utils/currentRoutineReview";
import { recheckSlot } from "../utils/recheckRoutineAdjustment";

export function RecheckAdjustmentFields({product,usage,onChange}) {
  if (!usage?.status || usage.status==="never_used") return null;
  const wash=recheckSlot(product.category)==="cleanser";
  const update=(field,value)=>onChange(product.id,{[field]:value || null});
  return <div className="mt-4 space-y-3">
    <label className="block text-sm font-medium">
      {wash ? "세안 직후 이 제품을 썼을 때 어땠나요?" : "이 제품을 바른 뒤 가장 불편했던 점은 무엇인가요?"}
      <select className="mt-2 w-full rounded-xl border p-2" value={usage.routineReaction ?? ""} onChange={event=>update("routineReaction",event.target.value)}>
        <option value="">답변하지 않음 / 아직 모름</option>
        {getRoutineReactionOptions(wash ? "cleanser" : product.category==="cream" ? "moisturizer" : product.category).map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
    {wash && <label className="block text-sm font-medium">세안 후 선크림·메이크업 등의 잔여감은 어땠나요?
      <select className="mt-2 w-full rounded-xl border p-2" value={usage.cleansingResult ?? ""} onChange={event=>update("cleansingResult",event.target.value)}>
        <option value="">답변하지 않음 / 해당 없음</option><option value="clean">잘 씻긴 느낌이에요</option><option value="residue">잔여감이 남았어요</option><option value="unknown">잘 모르겠어요</option>
      </select>
    </label>}
    <label className="block text-sm font-medium">이 제품을 쓰기 시작한 뒤 개선하고 싶던 부분은 어떻게 느껴졌나요?
      <select className="mt-2 w-full rounded-xl border p-2" value={usage.perceivedChange ?? ""} onChange={event=>update("perceivedChange",event.target.value)}>
        <option value="">답변하지 않음</option><option value="better">나아진 느낌이에요</option><option value="same">비슷해요</option><option value="worse">더 불편해졌어요</option><option value="unknown">기간이 짧거나 잘 모르겠어요</option>
      </select>
    </label>
    <p className="text-xs text-slate-600">개인적인 사용 경험으로 다음 루틴을 조정해요. 제품의 효과가 입증된 것은 아니에요.</p>
  </div>;
}
export function RecheckAdjustmentSummary({rows=[]}) {
  if (!rows.length) return null;
  return <section className="max-w-3xl mx-auto my-6 space-y-3" aria-label="사용 중인 제품 조정">
    <h2 className="text-lg font-semibold">현재 루틴에서 유지·조정할 제품</h2>
    <p className="text-sm text-slate-600">편한 제품은 유지하고 불편한 부분을 한 번에 하나씩 확인해요.</p>
    {rows.map(row=><div className="rounded-xl border p-3" key={row.id}><p className="font-medium">{row.name} · {row.action}</p><p className="text-sm text-slate-700">{row.detail}</p></div>)}
  </section>;
}
