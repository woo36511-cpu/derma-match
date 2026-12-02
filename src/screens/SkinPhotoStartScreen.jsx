import { GuidedFacePhoto } from "../components/GuidedFacePhoto";
import { PrimaryButton } from "../components/PrimaryButton";
import { useScreenHeading } from "../hooks/useScreenHeading";

export function SkinPhotoStartScreen({ onContinue, onBack }) {
  const heading = useScreenHeading("skin-photo-start");

  return <div className="mx-auto max-w-2xl space-y-4">
    <section className="care-panel space-y-3" aria-labelledby="skin-photo-start">
      <h1 id="skin-photo-start" ref={heading} tabIndex={-1} className="text-2xl font-bold">피부 설문 시작하기</h1>
      <p>사진은 선택이에요. 바로 질문에 답해도 돼요.</p>
      <PrimaryButton onClick={() => onContinue([])}>사진 없이 설문 시작</PrimaryButton>
      <GuidedFacePhoto renderConfirmation={features => features.length > 0 &&
        <button type="button" className="care-secondary" onClick={() => onContinue(features)}>
          사진 분석 결과와 함께 설문 시작
        </button>
      } />
    </section>
    <div className="care-step-actions">
      <button type="button" className="care-secondary" onClick={onBack}>시작 화면으로</button>
    </div>
  </div>;
}
