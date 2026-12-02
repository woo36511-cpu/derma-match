export const aesturaPilotProductUrl = "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=68370";

const attributes = [
  { id: "tightness", label: "미온수로 헹군 직후 피부가 당겼나요?", positive: "당겼어요", negative: "당기지 않았어요" },
  { id: "lightweight", label: "거품을 얼굴에 펴 바를 때 가볍게 느껴졌나요?", positive: "가벼웠어요", negative: "무겁게 느껴졌어요" },
  { id: "moisturizingFeel", label: "미온수로 헹군 직후 피부가 촉촉하게 느껴졌나요?", positive: "촉촉했어요", negative: "건조하게 느껴졌어요" },
];

export function AesturaExperienceQuestions({ draft, onChange, onWithdraw, busy, status }) {
  return (
    <fieldset disabled={busy} className="rounded-3xl border border-gray-100 bg-white p-5 sm:p-6">
      <legend className="px-1 font-semibold">사용감 질문 (선택)</legend>
      <label className="block">
        <span className="block font-medium">최근 재검사 기간에 에스트라 아토베리어365 젠틀 포밍클렌저 150mL를 써봤나요?</span>
        <select value={draft.used} onChange={event => onChange("used", event.target.value)} className="mt-2 w-full rounded-xl border p-2 text-sm sm:w-auto">
          <option value="">선택하기</option>
          <option value="yes">사용했어요</option>
          <option value="no">사용하지 않았어요</option>
          <option value="unsure">제품이나 용량이 확실하지 않아요</option>
        </select>
      </label>
      {draft.used === "yes" && <div className="mt-4 space-y-4">
        <label className="block">
          <span className="block font-medium">어디에서 구매했나요?</span>
          <select value={draft.purchaseSource} onChange={event => onChange("purchaseSource", event.target.value)} className="mt-2 w-full rounded-xl border p-2 text-sm sm:w-auto">
            <option value="unsure">기억나지 않아요</option>
            <option value="official_link">디얼신스가 안내한 아모레몰 링크에서 구매했어요</option>
            <option value="coupang">쿠팡에서 같은 150mL 단품을 구매했어요</option>
            <option value="other">다른 경로로 구매했어요</option>
          </select>
        </label>
        <a className="block text-sm underline" href={aesturaPilotProductUrl} target="_blank" rel="noreferrer">안내한 아모레몰 150mL 단품 확인</a>
        {attributes.map(({ id, label, positive, negative }) => (
          <label className="block" key={id}>
            <span className="block font-medium">{label}</span>
            <select value={draft[id]} onChange={event => onChange(id, event.target.value)} className="mt-2 w-full rounded-xl border p-2 text-sm sm:w-auto">
              <option value="">보통이거나 잘 모르겠어요</option>
              <option value="1">{positive}</option>
              <option value="-1">{negative}</option>
            </select>
          </label>
        ))}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={draft.consented} onChange={event => onChange("consented", event.target.checked)} />
          <span>구매 경로와 사용감, 이번 재검사의 건조함·유분 점수를 제품 검수용 통계에 사용하는 데 동의해요. 계정당 한 건이 저장되며 이 화면에서 철회할 수 있어요.</span>
        </label>
      </div>}
      {status && <p role="status" className="mt-3 text-sm">{status}</p>}
      <button type="button" className="mt-4 text-sm underline" onClick={onWithdraw}>이전에 보낸 사용감 답변 철회하기</button>
    </fieldset>
  );
}
