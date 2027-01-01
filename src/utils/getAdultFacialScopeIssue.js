const childAudience = /영유아|신생아|유아\s*(?:용|선|전용)|어린이\s*(?:용|전용)|아기\s*(?:용|전용)|베이비|키즈|\b(?:baby|kids?|infants?|toddlers?)\b/iu;
const otherArea = /두피|스칼프|기저귀|다이애퍼|다이퍼|핸드\s*(?:크림|로션|세럼|선)|풋\s*(?:크림|로션|세럼)|(?:헤어|모발)\s*(?:세럼|앰플|에센스|토닉)|\b(?:scalp|diapers?|napp(?:y|ies)|(?:hand|foot)\s+(?:cream|lotion|serum|balm)|hair\s+(?:serum|essence|tonic))\b/iu;
const bodyOnly = /(?:바디|보디|몸|신체|전신)\s*전용|\bbody[ _-]*only\b/iu;
const bodyLabel = /(?:바디|보디)\s*(?:크림|로션|워시|세럼|밤|젤|오일)|\bbody[ _-]*(?:cream|lotion|wash|serum|balm|gel|oil)\b/iu;
const neckLabel = /(?:넥|목\s*전용)\s*(?:크림|로션|세럼|스틱)|\bneck\s*(?:cream|lotion|serum|stick)\b/iu;
const facialLabel = /얼굴|페이셜|\b(?:face|facial)\b/iu;
const regulatedProductLabel = /(?:^|[\s[(/])(?:(?:전문|일반)\s*)?의약품(?=$|[\s\])/])|(?:^|[\s[(/])(?:의약외품|의료기기)(?=$|[\s\])/])/u;
// These verified quasi-drug listings omit the regulatory label from their titles.
const regulatedListings = new Set([
  "listed:6e9fc6646c98673cce4f42b2", // ZEROID Intensive Cream MD medical device listing
  "listed:6bc0f3c4621ed0d9cee1d472", // Dongkook Madeca MD Cream medical device listing
  "listed:86f1f719270bec78aa2be9da", // Dongkook Centecasol
  "listed:7887b8db81ab4dae958bf39d", // Nots Centellasca 15 g
  "listed:1fd48165a37de07e234591dc", // Nots Centellasca two-pack
  "listed:4c4e8bcea8e2196e021be38c", // Papa Recipe Madecare
]);
// The official Goongbe cards sometimes omit the age or series from the collected title.
const goongbeChildListings = new Set(["lookup:goongbe:157", "lookup:goongbe:158", "lookup:goongbe:159"]);
const lashListings = new Set([
  "lookup:avca:338",
  "lookup:benton:520",
  "lookup:benton:845",
  "lookup:cosnori:274",
  "lookup:doctoralthea:611",
  "listed:57d941e24efde777c67a4a92",
  "listed:04c6af9db86c4262af69aab8",
]);

module.exports = function getAdultFacialScopeIssue(product) {
  const name = String(product?.name ?? "").normalize("NFKC");
  const scope = product?.usageArea;
  // The Korean official SKU 2685 is a two-product 2+2 eye-cream promotion.
  if (product?.id === "lookup:drmelaxin:2685") return "여러 제품이 포함된 기획 구성";
  // The Korean importer lists Clubman SKU 31 as eau de toilette, not a facial toner.
  if (product?.id === "listed:712fd3285cc831717ef3ac05") return "향수 제외 범위";
  // Exact Korean 200 ml SKU 1463 matches the manufacturer’s 23-ingredient
  // Sébium Hydra cleansing balm (https://www.bioderma.fr/p/sebium-hydra-cleanser).
  // Korean disclosure: https://naosmall.kr/product/detail.html?product_no=1463
  // Reviewed 2026-12-29; numeric 110 is the historical held identity, not an approval.
  if (product?.id === "lookup:bioderma:1463" || product?.id === 110) return "클렌징밤 제외 범위";
  // Exclude only explicit cleansing balms; retain saved IDs and original catalog records.
  // Dr.Ceuracle 1529 is explicitly described as melting balm-to-foam on its domestic product page:
  // https://www.lghmall.co.kr/goods/goods_view.php?goodsNo=1529
  // Explicit balm-to-foam labels are also balm formats, e.g. Ariul 523 and Bringgreen A000000252178.
  // Comfort Zone Korean SKU 31 is labeled gentle cleansing balm on the packaging.
  if (product?.id === "listed:0387272ad9f4eead526becf4") return "클렌징밤 제외 범위";
  // The Korean importer identifies Sothys SKU 182 as the 150 ml professional version.
  if (product?.id === "listed:fb9695bb6e69aadb438c8e86") return "전문가용 전용 제품";
  if (product?.category === "cleansing_balm" || product?.id === "lookup:drceuracle:1529" || /클렌징\s*밤|클렌저\s*밤|밤\s*(?:투|to)\s*폼|\b(?:cleansing|cleanser)[\s-]*balm\b|\bbalm[\s-]*to[\s-]*foam\b/iu.test(name)) return "클렌징밤 제외 범위";
  // CeraVe identifies this exact US SKU as a psoriasis body wash.
  // Keep the catalog identity available for previously saved routines.
  if (product?.id === "lookup:ceraveus:psoriasis-cleanser") return "바디 전용 제품";
  if (regulatedListings.has(product?.id) || regulatedProductLabel.test(name))
    return "일반 화장품 범위 밖 의약품·의약외품·의료기기";
  // TIAM SKU 195 is explicitly tagged [해외전용] by the brand; keep saved IDs intact.
  if (product?.id === "lookup:tiam:195") return "국내 유통 범위 밖 제품";
  // The official detail for this listing identifies it as a North America-only SKU.
  if (product?.id === "lookup:medipeel:3218" || /북미\s*전용/u.test(name)) return "국내 유통 범위 밖 제품";
  // Mixsoon 615 is a dispenser for a separate essence bottle.
  if (product?.id === "lookup:mixsoon:615") return "미용소품";
  // Innisfree SKU 103679 is a powder applied with a puff.
  if (product?.id === "lookup:innisfree:103679") return "선크림 범위 밖 파우더";
  // TOCOBO 51 is directed only to the eye area in its Korean directions.
  if (product?.id === "lookup:tocobo:51") return "눈가 전용 제품";
  if (lashListings.has(product?.id)) return "속눈썹 또는 눈썹 전용 제품";
  // IOPE product 65 is explicitly for the neck and décolleté in the Korean directions.
  if (product?.id === "lookup:iope:65" || otherArea.test(name)) return "얼굴 이외 부위용 제품";
  if (scope === "body_only" || bodyOnly.test(name) ||
      (bodyLabel.test(name) && scope !== "face_and_body" && !facialLabel.test(name))) return "바디 전용 제품";
  // The Korean AVCA 242 detail explicitly illustrates applying this exact product to the cheek.
  const verifiedFacialUse = scope === "face" || scope === "face_and_body" || product?.id === "lookup:avca:242";
  if (neckLabel.test(name) && !verifiedFacialUse && !facialLabel.test(name))
    return "얼굴용 사용 근거 미확인";
  // Goongbe's official Pri-mmune range is for babies, even where the SKU title omits the intended age.
  const isPrimMune = (product?.brand === "궁중비책" || String(product?.id).startsWith("lookup:goongbe:")) && /프리뮨|pri[- ]?mmune/iu.test(name);
  if (goongbeChildListings.has(product?.id) || childAudience.test(name) || isPrimMune) return "성인 얼굴용 사용 근거 미확인";
  return null;
};
