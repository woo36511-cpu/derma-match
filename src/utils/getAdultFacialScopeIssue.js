const childAudience = /영유아|신생아|유아\s*(?:용|선|전용)|어린이\s*(?:용|전용)|아기\s*(?:용|전용)|베이비|키즈|\b(?:baby|kids?|infants?|toddlers?)\b/iu;
const otherArea = /두피|스칼프|기저귀|다이애퍼|다이퍼|핸드\s*(?:크림|로션|세럼|선)|풋\s*(?:크림|로션|세럼)|(?:헤어|모발)\s*(?:세럼|앰플|에센스|토닉)|\b(?:scalp|diapers?|napp(?:y|ies)|(?:hand|foot)\s+(?:cream|lotion|serum|balm)|hair\s+(?:serum|essence|tonic))\b/iu;
const bodyOnly = /(?:바디|보디|몸|신체|전신)\s*전용|\bbody[ _-]*only\b/iu;
const bodyLabel = /(?:바디|보디)\s*(?:크림|로션|워시|세럼|밤|젤|오일)|\bbody[ _-]*(?:cream|lotion|wash|serum|balm|gel|oil)\b/iu;
const facialLabel = /얼굴|페이셜|\b(?:face|facial)\b/iu;

module.exports = function getAdultFacialScopeIssue(product) {
  const name = String(product?.name ?? "").normalize("NFKC");
  if (otherArea.test(name)) return "얼굴 이외 부위용 제품";
  if (product?.usageArea === "body_only" || bodyOnly.test(name) ||
      (bodyLabel.test(name) && product?.usageArea !== "face_and_body" && !facialLabel.test(name))) return "바디 전용 제품";
  // Goongbe's official Pri-mmune range is for babies, even where the SKU title omits the intended age.
  const isPrimMune = (product?.brand === "궁중비책" || String(product?.id).startsWith("lookup:goongbe:")) && /프리뮨|pri[- ]?mmune/iu.test(name);
  if (childAudience.test(name) || isPrimMune) return "성인 얼굴용 사용 근거 미확인";
  return null;
};
