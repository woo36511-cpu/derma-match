import { useState } from "react";
import { RoutineProductLookup } from "../components/RoutineProductLookup";
import { PrimaryButton } from "../components/PrimaryButton";
import { useScreenHeading } from "../hooks/useScreenHeading";

export function CurrentProductsStartScreen({ routineReview, onBack, onContinue }) {
  const heading = useScreenHeading("current-products-start");
  const [usesProducts, setUsesProducts] = useState(false);

  return <section className="mx-auto max-w-2xl space-y-4" aria-labelledby="current-products-start">
    <div className="care-panel space-y-3">
      <h1 id="current-products-start" ref={heading} tabIndex={-1} className="text-2xl font-bold">
        지금 쓰는 화장품이 있나요?
      </h1>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="care-secondary" aria-expanded={usesProducts}
          aria-controls="current-products-lookup" onClick={() => setUsesProducts(true)}>있어요</button>
        <button type="button" className="care-secondary" onClick={onContinue}>없어요</button>
        <button type="button" className="care-secondary" onClick={onContinue}>제품 등록 건너뛰기</button>
      </div>
    </div>
    <div id="current-products-lookup" hidden={!usesProducts}>
      {usesProducts && <RoutineProductLookup {...routineReview} profile={undefined} />}
    </div>
    <div className="care-step-actions">
      <button type="button" className="care-secondary" onClick={onBack}>사진 단계로</button>
      {usesProducts && <PrimaryButton onClick={onContinue}>피부 상태 질문으로</PrimaryButton>}
    </div>
  </section>;
}
