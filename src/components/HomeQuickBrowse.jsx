import { ProductPhoto } from "./ProductPhoto";
import { useMemo, useState } from "react";
import { quickSkinTypes, homeMedicineGroups } from "../data/homeQuickGuides";
import { buildDynamicRoutine } from "../utils/routineRecommendation";
import { getRoutinePreferences } from "../utils/routineAdvice";
import { RoutineProductScroller } from "./RoutineProductScroller";
import { RoutineProductLookup } from "./RoutineProductLookup";
import { DetailDisclosure } from "./DetailDisclosure";

const quickBrowseItems = [
  { id: "medicines", title: "피부 고민별 약품 안내", detail: "여드름·좁쌀·모낭염처럼 보이는 돌기에 쓰이는 제품을 살펴봐요.", icon: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z" },
  { id: "products", title: "피부타입별 화장품", detail: "피부타입에 맞는 기초 제품 4종을 봐요.", icon: "M12 3c-2.4 4-6 7.4-6 11a6 6 0 0 0 12 0c0-3.6-3.6-7-6-11Z" },
  { id: "lookup", title: "지금 쓰는 화장품 찾기", detail: "쓰는 제품을 담아 그대로 쓸지 점검해요.", icon: "M16 16l4 4m-2-8a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z" },
];

export function MedicineReferenceCard({ medicine }) {
  return <article className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5" aria-label={medicine.name}>
    <div className="flex items-center gap-4">
      <ProductPhoto product={medicine} alt={`${medicine.name} 제품 포장`} width="88" height="88" className="h-[88px] w-[88px] shrink-0 rounded-xl bg-slate-50 object-contain p-1" />
      <div><p className={`mb-2 inline-block rounded-full px-2 py-1 text-xs font-semibold ${medicine.classification.startsWith("전문") ? "bg-amber-50 text-amber-900" : "bg-slate-100 text-slate-700"}`}>{medicine.classification}</p><h4 className="text-lg font-bold text-slate-950">{medicine.name}</h4><p className="mt-1 text-sm text-slate-600">{medicine.role}</p></div>
    </div>
    <p className="text-sm leading-relaxed text-slate-700">{medicine.indication}</p>
    <DetailDisclosure title="성분·용도·사용 전 주의사항">
      <dl className="space-y-3">
        <div><dt className="font-semibold">성분</dt><dd>{medicine.ingredients}</dd></div>
        <div><dt className="font-semibold">허가 용도</dt><dd>{medicine.approvedUse}</dd></div>
        <div><dt className="font-semibold">사용할 때</dt><dd>{medicine.use}</dd></div>
        <div><dt className="font-semibold">주의사항</dt><dd>{medicine.caution}</dd></div>
      </dl>
      <div className="mt-4 flex flex-col items-start gap-2"><a className="underline underline-offset-2" href={medicine.source} target="_blank" rel="noreferrer">{medicine.sourceLabel}</a>{medicine.secondarySource && <a className="underline underline-offset-2" href={medicine.secondarySource} target="_blank" rel="noreferrer">{medicine.secondarySourceLabel}</a>}<p className="text-xs text-slate-500">자료 확인 · {medicine.checkedAt}</p></div>
    </DetailDisclosure>
  </article>;
}

export function HomeQuickBrowse({ onStartSurvey, onStartRoutine, routineReview }) {
  const [view, setView] = useState(null);
  const [skinId, setSkinId] = useState(null);
  const [concernId, setConcernId] = useState(null);
  const skin = quickSkinTypes.find(type => type.id === skinId);
  const group = homeMedicineGroups.find(item => item.id === concernId);
  const current = routineReview?.currentRoutineContext;
  const feedback = routineReview?.personalProductFeedback;
  const routine = useMemo(() => skin ? buildDynamicRoutine(skin.level, {
    ...current, basicOnly: true, personalProductFeedback: feedback,
    suppressedSlots: current ? getRoutinePreferences(current).suppressedSlots : undefined,
  }) : null, [skin, current, feedback]);
  return <section aria-labelledby="home-quick-title">
    <h2 id="home-quick-title" className="mb-3 text-lg font-bold text-forest-900 sm:text-xl">설문 없이 빠르게 보기</h2>
    <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
      {quickBrowseItems.map(item => {
        const active = view === item.id;
        return <button key={item.id} type="button" data-usage-feature={`feature_quick_${item.id}`} aria-expanded={active} aria-controls="home-quick-content" onClick={() => setView(previous => previous === item.id ? null : item.id)} className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:flex-wrap sm:p-5 ${active ? "border-forest-700 bg-forest-50" : "border-line bg-white hover:border-forest-700"}`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest-50 text-forest-700">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d={item.icon} /></svg>
          </span>
          <span className="min-w-0 flex-1 sm:basis-full">
            <span className="block font-bold">{item.title}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-slate-600 sm:text-sm">{item.detail}</span>
          </span>
          <span aria-hidden="true" className="ml-auto font-semibold text-forest-700">{active ? "−" : "→"}</span>
        </button>;
      })}
    </div>
    <div id="home-quick-content" className={view ? "mt-4" : undefined}>
      {view === "lookup" && <RoutineProductLookup {...routineReview} onStartSurvey={onStartSurvey} />}
      {view === "products" && <section aria-label="피부타입별 화장품 빠른 보기" className="space-y-5 rounded-3xl border border-slate-200 bg-white p-4 sm:p-6">
        <div><h3 className="text-lg font-bold">내 피부타입을 골라주세요</h3><p className="mt-1 text-sm text-slate-600">선택한 타입에 맞는 기본 예시예요. 지금 피부 상태를 더 반영하려면 설문을 이용해요.</p></div>
        <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="피부타입 선택">{quickSkinTypes.map(type => <button key={type.id} aria-pressed={skinId === type.id} onClick={() => setSkinId(type.id)} className={`rounded-2xl border px-4 py-3 text-left ${skinId === type.id ? "border-emerald-600 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}><span className="block font-semibold">{type.label}</span><span className="mt-1 block text-xs text-slate-600">{type.detail}</span></button>)}</div>
        {skin && routine && <div className="space-y-4" aria-label={`${skin.label} 기본 제품`}>
          <div><h4 className="font-bold">{skin.label} 기본 화장품</h4><p className="mt-1 text-sm text-slate-600">{skin.description} 잘 맞는 기존 제품은 유지하고, 토너·세럼은 필요할 때만 추가해요.</p></div>
          {current?.irritated.length > 0 ? <p className="text-sm">따갑거나 붉어졌던 제품부터 확인하고, 새 화장품은 잠시 보류해요.</p>
            : <RoutineProductScroller productsByCategory={routine.products} userContext={{ level: skin.level, skinType: skin.skinType, mainConcern: "none" }} />}
          {!!Object.values(routine.products).filter(Boolean).length && <div className="flex flex-wrap items-center gap-3"><button onClick={() => onStartRoutine(skin.level)} className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold">이 루틴으로 기록하기</button><p className="text-xs text-slate-500">기록을 시작할 때 현재 상태를 한 번 확인해요.</p></div>}
        </div>}
        <button onClick={onStartSurvey} className="text-sm font-semibold text-emerald-800 underline underline-offset-4">피부타입을 잘 모르겠어요 · 설문으로 확인</button>
      </section>}
      {view === "medicines" && <section aria-label="피부 고민별 약품 빠른 안내" className="space-y-5 rounded-3xl border border-slate-200 bg-white p-4 sm:p-6">
        <div><h3 className="text-lg font-bold">고민별로 쓰이는 약을 살펴봐요</h3><p className="mt-1 text-sm text-slate-600">일반적인 약품 정보예요. 증상만으로 진단하거나 내게 맞는 약을 확정하는 목록은 아니에요.</p></div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="약품 안내 고민 선택">{homeMedicineGroups.map(item => <button key={item.id} aria-pressed={concernId === item.id} onClick={() => setConcernId(item.id)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${concernId === item.id ? "border-emerald-800 bg-emerald-800 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>{item.label}</button>)}</div>
        {group && <div className="space-y-4">
          <div><h3 className="font-bold">{group.label}</h3><p className="mt-1 text-sm text-slate-700">{group.description}</p></div>
          <p className="rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">{group.notice}</p>
          <div className="grid items-start gap-4 lg:grid-cols-2">{group.medicines.map(medicine => <MedicineReferenceCard key={medicine.id} medicine={medicine} />)}</div>
          <p className="text-xs text-slate-600">붓기·통증이 심하거나 빠르게 번지면 약을 바꿔 시험하지 말고 상태 확인을 받아야 해요.</p>
        </div>}
        <button onClick={onStartSurvey} className="text-sm font-semibold text-emerald-800 underline underline-offset-4">현재 상태와 쓰는 약을 설문으로 확인하기</button>
      </section>}
    </div>
  </section>;
}
