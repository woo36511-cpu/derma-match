// Ingredient declarations are clues, never measured tolerability or efficacy.
// This register covers the current daily/special/slot caution rules by family.
// Unreviewed families remain review-only; no new product eligibility is granted.
const clean = value => String(value ?? '').normalize('NFKC').trim().replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,'').toLowerCase();

export const CAUTION_FAMILIES = [
  { id: 'fragrance', pattern: /^(향료|fragrance|parfum|fragrance\s*\(parfum\)|parfum\s*\(fragrance\)|리모넨|리날룰|시트랄|제라니올|유제놀|쿠마린|벤질살리실레이트|limonene|linalool|citral|geraniol|eugenol|coumarin|benzyl salicylate)$/iu, goal: null, review: 'risk_reviewed', sources: ['https://pubmed.ncbi.nlm.nih.gov/32475515/','https://pubmed.ncbi.nlm.nih.gov/31433385/','https://pubmed.ncbi.nlm.nih.gov/31313746/','https://pmc.ncbi.nlm.nih.gov/articles/PMC11334351/','https://pmc.ncbi.nlm.nih.gov/articles/PMC12552389/'] },
  { id: 'essential_oil', pattern: /^(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질|장미꽃|다마스크장미꽃|필리핀오렌지껍질).*(?:오일|oil)$/iu, goal: null, review: 'individual_review_pending', sources: [] },
  { id: 'ethanol', pattern: /^(에탄올|변성알코올|ethanol|alcohol denat\.?)$/iu, goal: null, review: 'individual_review_pending', sources: ['https://pubmed.ncbi.nlm.nih.gov/40954169/','https://pubmed.ncbi.nlm.nih.gov/17578437/'], researchNote: '특정 12% 크림의 9명·30일 예비시험(아토피 비병변 피부)과 별도 전완 손위생 시험. 일반 얼굴 제품의 안전 농도·자극도 또는 대체재 우월성을 확정할 수 없음.' },
  { id: 'retinoid', pattern: /^(레티놀|레티날|레틴알|retinol|retinal|retinaldehyde|retinoid|하이드록시피나콜론레티노에이트|hydroxypinacolone retinoate)$/iu, goal: 'lines', review: 'special_route_only', sources: ['https://pubmed.ncbi.nlm.nih.gov/38564380/','https://www.aad.org/public/everyday-care/skin-care-secrets/routine/pregnancy-skin-care'] },
  { id: 'aha', pattern: /^(글라이콜릭애씨드|glycolic acid|락틱애씨드|lactic acid|만델릭애씨드|mandelic acid)$/iu, goal: 'texture', review: 'special_route_only', sources: ['https://www.fda.gov/cosmetics/cosmetic-ingredients/alpha-hydroxy-acids'] },
  { id: 'bha_lha', pattern: /^(살리실릭애씨드|살리실산|salicylic acid|카프릴로일살리실릭애씨드|카프릴로일살리실산|capryloyl salicylic acid|베타인살리실레이트|betaine salicylate)$/iu, goal: 'texture', review: 'special_route_only', sources: ['https://www.fda.gov/cosmetics/cosmetic-ingredients/beta-hydroxy-acids'] },
  { id: 'pha', pattern: /^(글루코노락톤|gluconolactone)$/iu, goal: 'texture', review: 'individual_review_pending', sources: [] },
  { id: 'benzoyl', pattern: /^(벤조일퍼옥사이드|benzoyl peroxide)$/iu, goal: null, review: 'special_route_only', sources: ['https://www.aad.org/public/diseases/acne/derm-treat/pregnancy'] },
  { id: 'tranexamic', pattern: /^(트라넥사믹애씨드|tranexamic acid)$/iu, goal: 'tone', review: 'individual_review_pending', sources: [] },
  { id: 'arbutin', pattern: /^(알파-알부틴|알파알부틴|alpha-arbutin|alpha arbutin)$/iu, goal: 'tone', review: 'combination_only', sources: ['https://pubmed.ncbi.nlm.nih.gov/39555866/'] },
  { id: 'kojic', pattern: /^(코직애씨드|코직산|kojic acid)$/iu, goal: 'tone', review: 'combination_only', sources: ['https://pubmed.ncbi.nlm.nih.gov/39555866/'] },
  { id: 'vitamin_c', pattern: /^(아스코빅애씨드|ascorbic acid|3-o-에틸아스코빅애씨드|3-o-ethyl ascorbic acid)$/iu, goal: 'tone', review: 'individual_review_pending', sources: [] },
  { id: 'bakuchiol', pattern: /^(바쿠치올|bakuchiol)$/iu, goal: 'lines', review: 'limited_comparison', sources: ['https://pubmed.ncbi.nlm.nih.gov/29947134/'] },
  { id: 'cooling', pattern: /^(멘톨|캄파|menthol|camphor)$/iu, goal: null, review: 'individual_review_pending', sources: [] },
  { id: 'enzyme', pattern: /^(파파인|브로멜라인|papain|bromelain)$/iu, goal: 'texture', review: 'individual_review_pending', sources: [] },
  { id: 'terpineol', pattern: /^(4-터피네올|terpinen-4-ol)$/iu, goal: null, review: 'individual_review_pending', sources: [] },
  { id: 'succinic', pattern: /^(석시닉애씨드|succinic acid)$/iu, goal: null, review: 'individual_review_pending', sources: [] },
  { id: 'spicule', pattern: /^(하이드롤라이즈드해면|스피큘|spicule|hydrolyzed sponge)$/iu, goal: null, review: 'individual_review_pending', sources: [] },
  { id: 'propolis', pattern: /^(?:프로폴리스(?:추출물)?|propolis(?: extract)?)(?:\s*\([\d,.\s]+%\s*,\s*국내산\))?$/iu, goal: null, review: 'individual_review_pending', sources: ['https://pubmed.ncbi.nlm.nih.gov/41346028/','https://pubmed.ncbi.nlm.nih.gov/19878244/','https://pubmed.ncbi.nlm.nih.gov/41663074/','https://dermnetnz.org/topics/contact-allergy-to-propolis'], researchNote: '접촉알레르기 가능성은 확인되나 패치시험 재료의 기원과 향료 교차·유사교차반응, 선택 환자군에 따라 결과가 달라짐. 확인된 프로폴리스 알레르기는 회피 대상이며 봉독 알레르기와 동일하지 않음. 밀랍·꿀·모든 허브 또는 일반 사용자의 위험으로 일괄 확대 금지. 제품별 내약성·효능 및 개인 확률은 미확인.' },
  { id: 'tert_butyl_alcohol', pattern: /^(t-부틸알코올|tert-butyl alcohol)$/iu, goal: null, review: 'individual_review_pending', sources: [] },
];

export function reviewDeclaredCautions(ingredients = [], context = {}) {
  const names = Array.isArray(ingredients) ? ingredients : [];
  const matches = CAUTION_FAMILIES.flatMap(f => {
    const declared = names.filter(name => f.pattern.test(clean(name)));
    return declared.length ? [{ family: f.id, declared, goal: f.goal, review: f.review, sources: f.sources, ...(f.researchNote && { researchNote: f.researchNote }) }] : [];
  });
  const needs = context.careNeeds ?? {};
  const vulnerable = context.isSensitive === true || context.observedSkin?.reactionPattern === 'repeated' ||
    context.observedSkin?.surfaceObservation === 'broken' || context.irritated?.length > 0 ||
    needs.barrierCareNeed >= 7 || needs.soothingNeed >= 7 || needs.inflammationCareNeed >= 6;
  // A conservative ranking preference only, not a dose-response or probability.
  const fragrancePreference = Boolean(vulnerable && matches.some(m => m.family === 'fragrance'));
  return { matches, vulnerable: Boolean(vulnerable), fragrancePreference, efficacyConfirmed: false,
    individualToleranceConfirmed: false, eligibilityEffect: 'none' };
}

export function getSurveyCautionFit(product, context = {}) {
  if (product?.evidence?.domesticFormulaVerified !== true || product?.evidence?.fullIngredientsVerified !== true ||
      !Array.isArray(product.fullIngredients) || !product.fullIngredients.length) return null;
  return reviewDeclaredCautions(product.fullIngredients, context);
}
