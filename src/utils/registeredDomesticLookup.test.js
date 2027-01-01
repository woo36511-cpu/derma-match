import { createHash } from "crypto";
import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import recheckArchive from "../data/formulaRecheckArchive.json";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const PUBLISHED_FORMULA_LISTED_IDS = new Set([
  "listed:3c72e396ec81a9fbfafb317c",
  "listed:b7a3ed013b25d09b43197792",
  "listed:47ae9d8b79bf3f5a9d25ead2",
  "listed:974cfbc4e0164f94d9014cd4",
  "listed:692d7235e44272db440544f8",
  "listed:2fb8110a7d98168e803597ee",
  "listed:24b8ad8eb05d84963ede4719",
  "listed:f62774af9a9c25e4b97cf307",
  "listed:ff0a20456ac872239a87512b",
  "listed:96eed3b55a31a67bba645dc3",
  "listed:f412bfc59c8bc0901f8e837e",
  "listed:c7c76ac70457d78fe493c26a",
  "listed:cfebdc967bc92493c0d53e25",
  "listed:01fcd9b731680a78c1024194",
  "listed:09afcc0834036dab6aed0500",
  "listed:e4c0a4e19a73dab326b5986c",
  "listed:120274d081f27744b043c0f5",
  "listed:6fe529bf9c0c46ecad2c29ef",
  "listed:27aea88ce80ff59ed9f7a743",
  "listed:20d005cb1e8a190fd238db7b",
  "listed:52c5bda333f7f620d79b0e29",
  "listed:538695825259ff2e4cbf7e84",
]);

// Keep all historical hold assertions unconditional inside this helper; the
// exact active path below continues to assert ordinary publication visibility.
function assertSalsarangHistoricalHold(id, product, category, volume, listingUrl) {
  const archived = recheckArchive.products[id];
  const evidenceHash = "89f2d2af875d2a8815e1b5222988bc659b6d40537a0ada611ff345c3501babe4";
  expect(PUBLISHED_FORMULA_LISTED_IDS.has(id)).toBe(true);
  expect(archived).toMatchObject({ eligibility: "review_only", currentlyActive: false });
  expect(archived.latestRecheck).toMatchObject({
    reason: "full_formula_or_identity_unconfirmed",
    failureReason: "identity_fields_mismatch",
    retryAction: "reverify_current_label",
    previousEvidenceHash: evidenceHash,
    sourceUrl: listingUrl,
  });
  expect(Date.parse(archived.latestRecheck.attemptedAt)).toBeGreaterThanOrEqual(Date.parse("2027-01-01T00:52:22.644Z"));
  const historical = archived.versions[evidenceHash].previousVerified;
  expect(historical).toMatchObject({
    name: product.name, category, volume, sourceUrl: listingUrl,
    checkedAt: "2026-12-07T22:57:23.569Z",
    evidenceUrl: "https://m.gsshop.com/prd/prd.gs?prdid=1089037911",
    hydrationSignal: true,
  });
  expect(historical.ingredients).toHaveLength(37);
  expect(createHash("sha256").update(JSON.stringify(historical)).digest("hex")).toBe(evidenceHash);
  expect(Object.hasOwn(publishedFormulas, id)).toBe(false);
  expect(readOfficialFormula(null, product)).toBeNull();
  // Replay the original assertion with the exact historic record in memory
  // only, and verify that the live hold is restored afterwards.
  publishedFormulas[id] = historical;
  let replayed;
  try {
    replayed = readOfficialFormula(null, product, Date.parse(historical.checkedAt));
  } finally {
    delete publishedFormulas[id];
  }
  expect(replayed).toBe(historical);
  expect(readOfficialFormula(null, product)).toBeNull();
}

function assertListedPublicationVisibility(id, product) {
  expect(Boolean(readOfficialFormula(null, product))).toBe(PUBLISHED_FORMULA_LISTED_IDS.has(id));
}

test.each([
  ["listed:3c72e396ec81a9fbfafb317c", "cleanser", "200ml", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000248603"],
  ["listed:b7a3ed013b25d09b43197792", "cleanser", "130g", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000248602"],
  ["listed:47ae9d8b79bf3f5a9d25ead2", "cleanser", "150ml", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000247841"],
  ["listed:974cfbc4e0164f94d9014cd4", "moisturizer", "50g", "https://www.coupang.com/vp/products/6145211823"],
  ["listed:692d7235e44272db440544f8", "toner", "130ml", "https://www.coupang.com/vp/products/230957534"],
  ["listed:913eeaed9ca885844c33c", "toner", "140ml", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000224712"],
  ["listed:7bf949b9e66fe4caee885", "moisturizer", "50g", "https://www.coupang.com/vp/products/7737785771"],
  ["listed:51e3f0c2ca98ac552d9e0", "serum", "50ml", "https://www.coupang.com/vp/products/8272604638"],
  ["listed:6297d78b437cb7664c27b", "toner", "210g", "https://www.jsmbeauty.com/shop/shopdetail.html?branduid=2265955"],
  ["listed:bad94e9fe8f13de7e4c0e", "toner", "300ml", "https://www.jsmbeauty.com/shop/shopdetail.html?branduid=2254028"],
  ["listed:a45e8ea25fec932ba490b", "cleanser", "130ml", "https://www.jsmbeauty.com/shop/shopdetail.html?branduid=2259870"],
  ["listed:f163ab7fd2e6e969a7f9e", "toner", "300ml", "https://www.jsmbeauty.com/shop/shopdetail.html?branduid=2253371"],
  ["listed:22dddcffddb4d8f4ac16f", "serum", "30ml", "https://www.jsmbeauty.com/shop/shopdetail.html?branduid=2241962"],
  ["listed:012320c6bb56c7ad81d32", "moisturizer", "50ml", "https://www.jsmbeauty.com/shop/shopdetail.html?branduid=2241963"],
  ["listed:1408912b782e4787efdc9", "serum", "30ml", "https://bnote.co.kr/product/detail.html?product_no=31"],
  ["listed:b7f7af9b0c6eb1774e1e3", "serum", "30ml", "https://bnote.co.kr/product/detail.html?product_no=32"],
  ["listed:e0965a5d85e6251d28a74", "serum", "30ml", "https://bnote.co.kr/product/detail.html?product_no=33"],
  ["listed:6eba3a7f8ef2323a7c16a", "moisturizer", "30ml", "https://bnote.co.kr/product/detail.html?product_no=38"],
  ["listed:ce225982091ecb2e6dcf765", "cleanser", "150g", "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=60520"],
  ["listed:e45172f9818e3288fc942ce", "toner", "250ml", "https://www.brdy-official.com/product/detail.html?cate_no=48&display_group=1&product_no=32"],
  ["listed:39a12fb9fbe25fd674234f4", "moisturizer", "70ml", "https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=177770000185&onlineProdSn=60518"],
  ["listed:c88226589c05a40cb6ada20", "moisturizer", "150ml", "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=68698"],
  ["listed:5f7265c7e38c06d752fe260", "moisturizer", "150ml", "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=69531"],
  ["listed:3a35f50576d645f6f9725d9", "toner", "150ml", "https://www.bebreeze.co.kr/product/%EB%B9%84%EB%B8%8C%EB%A6%AC%EC%A6%88-%EC%A0%9C%EC%A3%BC-%EB%A7%90%EC%B0%A8%EC%88%98-84-%ED%8D%BC%EC%84%BC%ED%8A%B8-%ED%81%B4%EB%9E%98%EB%A6%AC%ED%8C%8C%EC%9E%89-%ED%86%A0%EB%84%88-150ml/40/category/42/display/1/"],
  ["listed:1864e8b3ef3f025e7b0a805", "toner", "120ml", "https://www.bebreeze.co.kr/product/%EB%B9%84%EB%B8%8C%EB%A6%AC%EC%A6%88-%EC%84%9C%EC%9A%B8-%EC%84%B8%EB%9F%BC-%ED%86%A0%EB%8B%89-120ml/13/category/42/display/1/"],
  ["listed:28647c5a60cb250d066a3e6", "moisturizer", "40ml", "https://www.bebreeze.co.kr/product/%EB%B9%84%EB%B8%8C%EB%A6%AC%EC%A6%88-%EC%84%9C%EC%9A%B8-3%EB%94%94-%EB%A6%AC%ED%80%B4%EB%93%9C-%ED%81%AC%EB%A6%BC-40ml/12/category/42/display/1/"],
  ["listed:f3a76bec4a024257b123f71", "serum", "30ml", "https://www.bebreeze.co.kr/product/%EB%B9%84%EB%B8%8C%EB%A6%AC%EC%A6%88-%EC%84%9C%EC%9A%B8-3%EB%94%94-%EC%95%B0%ED%94%8C-30ml/11/category/42/display/1/"],
  ["listed:b17db50f82ed41b742dd7f6d", "serum", "100ml", "https://brmudkorea.com/product/detail.html?cate_no=1&display_group=2&product_no=273"],
  ["listed:3e1a4a442dda2a5f604acf65", "moisturizer", "60ml", "https://brtc.co.kr/product/%EB%B9%84%EC%95%8C%ED%8B%B0%EC%94%A8-%EC%97%90%EB%B8%8C%EB%A6%AC%EB%8D%B0%EC%9D%B4-%ED%80%B5-%EB%A9%80%ED%8B%B0-%ED%81%AC%EB%A6%BC-60ml/981/"],
  ["listed:54af56481c1f5c894a33b800", "toner", "120ml", "https://brtc.co.kr/product/%ED%95%98%EC%9D%B4%EB%93%9C%EB%9D%BC-%EB%8D%B0%EC%9D%BC%EB%A6%AC-%ED%86%A0%EB%84%88-120ml/920/category/206/display/1/"],
  ["listed:f30f00e4cf5c176f2ade6c6b", "serum", "15ml", "https://brtc.co.kr/product/brtc-%EB%A9%9C%EB%9D%BC%EC%9D%B4%ED%8A%B8c-20-%EC%95%B0%ED%94%8C-15ml/982/"],
  ["listed:d370a4eb1f2a88479abe1ddc", "serum", "50ml", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000137833"],
  ["listed:1bcec4c8a9edc162690ad9d9", "moisturizer", "100ml", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000215009"],
  ["listed:99b66fed3599a272f04f3a29", "toner", "200ml", "https://www.innonmall.com/goods/goods_view.php?goodsNo=1000000931"],
  ["listed:faa1c154bd2ba161e671301a", "serum", "40ml", "https://www.innonmall.com/goods/goods_view.php?goodsNo=1000000930"],
  ["listed:9411269106dfa9d09978c49f", "serum", "30ml", "https://www.innonmall.com/goods/goods_view.php?goodsNo=1000001598"],
  ["listed:1d5a48f8d0be2ef49a115fee", "cleanser", "200ml", "https://www.lgcaremall.com/product/detail/A50019246"],
  ["listed:09d6b9f4e89e3f23c14b2ad6", "moisturizer", "50ml", "https://www.bepanthol.co.kr/ko/bepanthol-night-face-cream/"],
  ["listed:2f86094060cc8cde9f1511bb", "cleanser", "200g", "https://www.mandom.co.kr/product/%EB%B9%84%ED%8E%98%EC%8A%A4%ED%83%80-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%AC%B4%EC%8A%A4%ED%8F%BC-%EB%94%A5-%ED%81%B4%EB%A6%AC%EC%96%B4-200g/977/category/38/display/1/"],
  ["listed:66f0f394af1e7fbc7ebf0aaf", "cleanser", "200g", "https://www.mandom.co.kr/product/%EB%B9%84%ED%8E%98%EC%8A%A4%ED%83%80-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%AC%B4%EC%8A%A4%ED%8F%BC-%EB%B8%8C%EB%9D%BC%EC%9D%B4%ED%8A%B8%EB%8B%9D-200g/965/category/38/display/1/"],
  ["listed:6fe529bf9c0c46ecad2c29ef", "toner", "200ml", "https://jmer.co.kr/product/detail.html?cate_no=30&display_group=1&product_no=15"],
  ["listed:27aea88ce80ff59ed9f7a743", "serum", "100ml", "https://jmer.co.kr/product/detail.html?cate_no=31&display_group=1&product_no=50"],
  ["listed:a9aab40ed5d299ca2f7f9328", "serum", "120ml", "https://jmer.co.kr/product/detail.html?cate_no=31&display_group=1&product_no=18"],
  ["listed:20d005cb1e8a190fd238db7b", "serum", "50ml", "https://jmer.co.kr/product/detail.html?cate_no=31&display_group=1&product_no=16"],
  ["listed:c3b452caf07365fba14cb1a2", "moisturizer", "50ml", "https://jmer.co.kr/product/detail.html?cate_no=43&display_group=1&product_no=17"],
  ["listed:01fcd9b731680a78c1024194", "serum", "30ml", "https://www.shaishaishai.kr/product/%EC%B9%B4%ED%8E%98%EC%9D%B8-%EC%83%B7-%EB%B9%84%ED%83%80-%EC%94%A8-%ED%86%A0%EB%8B%9D-%EC%84%B8%EB%9F%BC-30ml/142/category/107/display/1/"],
  ["listed:f47e5f60905bd9aadf2dbd9e", "toner", "200ml", "https://www.shaishaishai.kr/product/%EC%B9%B4%ED%8E%98%EC%9D%B8-%EC%83%B7-%EC%88%98%EB%B6%84-%EB%AF%B8%EB%B0%B1-%ED%86%A0%EB%84%88-200ml/153/category/107/display/1/"],
  ["listed:09afcc0834036dab6aed0500", "cleanser", "150ml", "https://www.shaishaishai.kr/product/%EB%A6%AC%ED%8E%98%EC%96%B4-%EB%B0%80%ED%82%A4-%EB%A7%88%EC%9D%BC%EB%93%9C-%EC%84%A0-%ED%81%B4%EB%A0%8C%EC%A0%80-150ml/307/category/107/display/1/"],
  ["listed:e4c0a4e19a73dab326b5986c", "moisturizer", "50ml", "https://www.shaishaishai.kr/product/%EC%95%8C%EB%A1%9C%EC%97%90-pdrn-%EC%88%98%EB%B6%84-%ED%81%AC%EB%A6%BC-50ml/226/category/107/display/1/"],
  ["listed:120274d081f27744b043c0f5", "toner", "200ml", "https://www.shaishaishai.kr/product/%EC%95%8C%EB%A1%9C%EC%97%90-pdrn-%EC%BF%A8%EB%A7%81-%EC%84%B8%EB%B2%94-%ED%86%A0%EB%84%88-200ml/294/category/107/display/1/"],
  ["listed:d63ecb9acc6a9210909ab72d", "cleanser", "150ml", "https://www.shaishaishai.kr/product/%EA%B7%B8%EB%A6%B0%ED%8C%8C%ED%8C%8C%EC%95%BC-ph-%EB%B0%B8%EB%9F%B0%EC%8A%A4%EB%93%9C-%ED%81%B4%EB%A0%8C%EC%A0%80-150ml/66/category/109/display/1/"],
  ["listed:5254f278f0c9ba468595d324", "cleanser", "150ml", "https://www.shaishaishai.kr/product/%EA%B7%B8%EB%A6%B0%ED%8C%8C%ED%8C%8C%EC%95%BC-%EB%B0%94%EB%94%94%EC%95%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%ED%95%84%EB%A7%81-%ED%81%B4%EB%A0%8C%EC%A0%80-150ml/156/category/109/display/1/"],
  ["listed:548ef015a95b4bfb9ad30dde", "serum", "40ml", "https://www.sulwhasoo.com/product/%EC%A7%84%EC%84%A4%EB%AA%85%EC%9E%91%EC%97%90%EC%84%BC%EC%8A%A4/16/category/36/display/1/"],
  ["listed:f72ef20791bc97354638fdf1", "moisturizer", "60ml", "https://www.sulwhasoo.com/product/%EC%A7%84%EC%84%A4%EB%AA%85%EC%9E%91%ED%81%AC%EB%A6%BC/15/category/38/display/1/"],
  ["listed:43122408a06a9d9ce2cf7266", "cleanser", "150g", "https://www.sulwhasoo.com/product/%EC%9E%90%EC%9D%8C%EC%83%9D%ED%81%B4%EB%A0%8C%EC%A7%95%ED%8F%BC/71/"],
  ["listed:f412bfc59c8bc0901f8e837e", "toner", "150ml", "https://sulwhasoo.com/product/%EC%9E%90%EC%9D%8C%EC%88%98-%ED%8D%BC%ED%8E%99%ED%8C%85-ex/68/"],
  ["listed:c7c76ac70457d78fe493c26a", "moisturizer", "125ml", "https://sulwhasoo.com/product/%EC%9E%90%EC%9D%8C%EC%9C%A0%EC%95%A1-%ED%8D%BC%ED%8E%99%ED%8C%85-ex/69/"],
  ["listed:be4e889e96d3cab970899f91", "cleanser", "50g", "https://m.sungboon.com/product/%EA%B7%B8%EB%A6%B0%ED%86%A0%EB%A7%88%ED%86%A0-%EB%94%A5%ED%8F%AC%EC%96%B4-%ED%81%B4%EB%A6%B0-%EC%97%94%EC%9E%90%EC%9E%84-%ED%8C%8C%EC%9A%B0%EB%8D%94%EC%9B%8C%EC%8B%9C/517/category/494/display/1/"],
  ["listed:bceeb0f103bfc84dbfe6ab6f", "cleanser", "120g", "https://m.sungboon.com/product/%EB%94%A5-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%A0%88%ED%8B%B0%EB%82%A0-%ED%8C%8C%EC%9B%8C-%EB%B6%80%EC%8A%A4%ED%8C%85-%ED%9C%98%ED%95%91%ED%8F%BC/1982/category/494/display/1/"],
  ["listed:cfebdc967bc92493c0d53e25", "cleanser", "150g", "https://www.sulwhasoo.com/product/%EC%A7%84%EC%84%A4%ED%81%B4%EB%A0%8C%EC%A7%95%ED%8F%BC/67/category/32/display/1/"],
  ["listed:52c5bda333f7f620d79b0e29", "toner", "150ml", "https://www.sulwhasoo.com/product/%EC%A7%84%EC%84%A4%EC%88%98/51/category/34/display/1/"],
  ["listed:538695825259ff2e4cbf7e84", "moisturizer", "125ml", "https://www.sulwhasoo.com/product/%EC%A7%84%EC%84%A4%EC%9C%A0%EC%95%A1/52/category/35/display/1/"],
  ["listed:6755066c6498c2ad901fce1c", "cleanser", "150ml", "https://isebamed.com/product/%ED%81%B4%EB%A6%AC%EC%96%B4%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%A0%A0%ED%8B%80-%EC%8A%A4%ED%81%AC%EB%9F%BD-150ml/643/category/25/display/1/"],
  ["listed:f8ede079981892564de63616", "serum", "155ml", "https://cepolab.com/product/%EC%84%B8%ED%8F%AC%EB%9E%A9-%EB%B0%94%EC%9D%B4%EC%98%A4%EC%A0%9C%EB%8B%89-%EC%97%90%EC%84%BC%EC%8A%A4-90-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A0%88%EC%9D%B4%EC%85%98-155ml/40/category/24/display/1/"],
  ["listed:a692208e767935adc63ea9ad", "moisturizer", "80ml", "https://cepolab.com/product/%EC%84%B8%ED%8F%AC%EB%9E%A9-%EB%B0%94%EC%9D%B4%EC%98%A4%EC%A0%9C%EB%8B%89-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98%EB%9D%BC%EC%9D%B4%EC%A0%80-80ml/55/category/24/display/1/"],
  ["listed:924a59f7e6cfe02d09601981", "cleanser", "100g", "https://cepolab.com/product/%EC%84%B8%ED%8F%AC%EB%9E%A9-%EB%B0%94%EC%9D%B4%EC%98%A4%EC%A0%9C%EB%8B%89-%EC%86%9D-100g/41/category/24/display/1/"],
  ["listed:f2189f6cb29c3de8c247a4ab", "cleanser", "305ml", "https://www.ableshop.kr/product/goods/view-goods?goodsId=BO00109417"],
  ["listed:2fb8110a7d98168e803597ee", "cleanser", "160ml", "https://clubclio.co.kr/shop/goodsView/0000007152"],
  ["listed:24b8ad8eb05d84963ede4719", "cleanser", "150ml", "https://clubclio.co.kr/shop/goodsView/0000004739"],
  ["listed:f62774af9a9c25e4b97cf307", "cleanser", "150ml", "https://clubclio.co.kr/shop/goodsView/0000006568"],
  ["listed:ff0a20456ac872239a87512b", "serum", "16g", "https://clubclio.co.kr/shop/goodsView/0000005076"],
  ["listed:96eed3b55a31a67bba645dc3", "toner", "50ml", "https://clubclio.co.kr/shop/goodsView/0000005789"],
  ["listed:fd930afbdecac091825024cb", "serum", "50ml", "https://celladix.co.kr/product/detail.html?cate_no=76&display_group=1&product_no=158"],
  ["listed:8acc6bf5ad7b5f97ecb65420", "cleanser", "200ml", "https://celoraby.com/product/detail.html?cate_no=80&display_group=1&product_no=129"],
  ["listed:58c4ce8d0f465f77a672be73", "moisturizer", "50ml", "https://cellbn.co.kr/product/%ED%83%84%EB%A0%A5%EC%98%81%EC%96%91%EC%B6%A9%EC%A0%84-%EC%97%90%EC%9D%B4%EC%9B%90%EC%85%80-%EC%A4%84%EA%B8%B0%EC%84%B8%ED%8F%AC-%ED%81%AC%EB%A6%BC-50ml/159/category/25/display/1/"],
  ["listed:46aac31ee3918e1ff5ae262b", "serum", "30ml", "https://cellbn.co.kr/product/%ED%94%BC%EB%B6%80%EC%BB%A8%EB%94%94%EC%85%98%EC%BC%80%EC%96%B4-%EB%A7%88%EC%9D%B4%EB%A0%88%EC%8B%9C%ED%94%BC%EC%8B%9C%EB%A6%AC%EC%A6%88-pdrn-%EC%84%B8%EB%9F%BC-30ml/282/category/25/display/1/"],
  ["listed:2d0dca662a419c86b83e4ab4", "toner", "155ml", "https://cellbn.co.kr/product/%EC%84%B8%EC%95%88%ED%9B%84%EC%BF%A8%EB%A7%81-%EC%97%B4%EA%B0%90%EC%A7%84%EC%A0%95-%EC%A7%80%EB%A6%AC%EC%82%B0-%EB%B0%95%ED%95%98-%ED%86%A0%EB%84%88-155ml/169/category/25/display/1/"],
])("finds the domestic listing %s in the expected search filter and saved routine", (id, category, volume, listingUrl) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "serum" ? "toner" : "serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const assertVisibility = id === "listed:20d005cb1e8a190fd238db7b" &&
    recheckArchive.products[id]?.currentlyActive === false
    ? assertSalsarangHistoricalHold : assertListedPublicationVisibility;
  assertVisibility(id, product, category, volume, listingUrl);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["listed:62e14226b7c8dc55f40b2481", "moisturizer", "https://m.cellology.co.kr/product/detail.html?product_no=346&cate_no=24&display_group=1"],
  ["listed:6a7828d97e9282cf585dea47", "serum", "https://m.cellology.co.kr/product/detail.html?product_no=288&cate_no=24&display_group=1"],
  ["listed:e33d85e22354bbe6509443e4", "moisturizer", "https://m.cellology.co.kr/product/detail.html?product_no=262&cate_no=24&display_group=1"],
  ["listed:42824f26f6a2857485ca6c33", "serum", "https://m.cellology.co.kr/product/detail.html?product_no=195&cate_no=24&display_group=1"],
])("keeps new Cellology listing %s searchable, filter-correct, routine-compatible, and recommendation-ineligible", (id, category, listingUrl) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingUrl, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toEqual([product]);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, [category === "serum" ? "toner" : "serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each([
  ["lookup:cellinshot:21", "셀인샷 보툴샷100", "50ml", "https://cellinshot.com/product/%EC%85%80%EC%9D%B8%EC%83%B7-%EB%B3%B4%ED%88%B4%EC%83%B7100/21/category/24/display/1/"],
  ["lookup:cellinshot:23", "셀인샷 보툴샷700", "30ml", "https://cellinshot.com/product/%EC%85%80%EC%9D%B8%EC%83%B7-%EB%B3%B4%ED%88%B4%EC%83%B7700/23/category/24/display/1/"],
  ["lookup:cellinshot:111", "셀인샷 무막스템샷", "30ml", "https://cellinshot.com/product/%EC%85%80%EC%9D%B8%EC%83%B7-%EB%AC%B4%EB%A7%89%EC%8A%A4%ED%85%9C%EC%83%B7/111/category/24/display/1/"],
])("keeps new Cellinshot product %s searchable, routine-compatible, and recommendation-ineligible", (id, name, volume, officialUrl) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, volume, officialUrl, category: "serum", listingOnly: true, formulaVerified: false });
  expect(product.image).toMatch(/^https:\/\/ecimg\.cafe24img\.com\//);
  expect(exactRoutineLookupProducts(`${name} ${volume}`, "serum")).toEqual([product]);
  expect(searchRoutineProducts(name, 12, false, ["serum"]).matches).toContain(product);
  expect(searchRoutineProducts(name, 12, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toMatchObject({ name, category: "serum", volume, sourceUrl: officialUrl });
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("keeps an exact listed formula visible when an official catalog alias owns experience history", () => {
  const product = getRoutineLookupProduct("listed:01fcd9b731680a78c1024194");
  expect(readOfficialFormula(null, { ...product, experienceLookupId: "lookup:synthetic:142" })).not.toBeNull();
  expect(readOfficialFormula(null, {
    ...product,
    experienceLookupId: "lookup:synthetic:142",
    officialUrl: "https://www.shaishaishai.kr/product/different/999/",
  })).toBeNull();
});

test.each(["listed:db3b65fed35fe68c402c3153", "listed:8d69506c4d264d0f0ccd1dcd", "listed:3631510bd4ba54bc136d486e", "lookup:vegreen:11"])(
  "keeps existing distinct and duplicate-checked lookup ID %s",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  },
);

test.each([
  [
    "listed:8372030c388d8aefecf0422e",
    "cleanser",
    "60g",
    "https://cellfusionc.co.kr/product/%ED%8C%8C%ED%95%98-%EC%97%94%EC%9E%90%EC%9E%84-%EA%B7%B8%EB%A0%88%EB%89%BC-%ED%95%84%EC%8A%A4-%ED%8C%8C%EC%9A%B0%EB%8D%94-60g/592/category/30/display/1/"
  ],
  [
    "listed:def0cbeeec675ad8d5b06b00",
    "toner",
    "250ml",
    "https://www.shionle.co.kr/product/%EB%8B%A4%EC%8B%9C%EB%A7%88-%ED%94%84%EB%A0%88%EC%89%AC-%ED%86%A0%EB%84%88%EB%AF%B8%EC%8A%A4%ED%8A%B8%EC%9A%A9%EA%B8%B0-%EC%A6%9D%EC%A0%95/781/category/96/display/1/"
  ],
  [
    "listed:5420aa9f3486858ba26abe32",
    "toner",
    "250ml",
    "https://www.shionle.co.kr/product/%EC%95%8C%ED%8C%8C%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0-%EB%B6%80%EC%8A%A4%ED%8A%B8-%ED%86%A0%EB%84%88/809/category/96/display/1/"
  ],
  [
    "listed:241df81493bf9b7ee4428d88",
    "serum",
    "50ml",
    "https://www.shionle.co.kr/product/%EC%95%8C%ED%8C%8C%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0-%EC%8A%A4%EB%AC%B4%EB%94%A9-%EC%84%B8%EB%9F%BC/810/category/1/display/18/"
  ],
  [
    "listed:8a4b55cbeb9694da751c5e80",
    "moisturizer",
    "50g",
    "https://www.shionle.co.kr/product/%EC%95%8C%ED%8C%8C%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0-%EB%94%A5-%EB%AA%A8%EC%9D%B4%EC%8A%A4%ED%8A%B8-%ED%81%AC%EB%A6%BC/812/category/1/display/18/"
  ],
  [
    "listed:e540f0ccfa44f39aef918f80",
    "serum",
    "100ml",
    "https://www.shionle.co.kr/product/new-%EB%B8%94%EB%A3%A8%ED%83%80%EC%9D%B4%EB%93%9C-%EB%B0%B8%EB%9F%B0%EC%8B%B1-%EC%84%B8%EB%9F%BC/784/category/96/display/1/"
  ],
  [
    "listed:f2911f03a10ff39c403c2dd8",
    "moisturizer",
    "200g",
    "https://www.shionle.co.kr/product/new-%EB%B8%94%EB%A3%A8%ED%83%80%EC%9D%B4%EB%93%9C-%EB%B0%B8%EB%9F%B0%EC%8B%B1-%ED%81%AC%EB%A6%BC/783/category/96/display/1/"
  ],
  [
    "listed:0cb9cde55bff44fc78e1b5c3",
    "serum",
    "50ml",
    "https://www.shionle.co.kr/product/%EB%82%98%EC%9D%B4%EC%95%84-%EB%B9%94-%EB%B0%94%EC%9D%B4%ED%83%88-%EC%95%B0%ED%94%8C%EB%82%98%EC%9D%B4%EC%95%84-%EB%B9%94-%EB%A7%88%EC%8A%A4%ED%81%AC%ED%8C%A9-10%EB%A7%A4-%EC%A6%9D%EC%A0%95/835/category/1/display/16/"
  ]
])(
  "finds the official domestic listing %s and retains search-only eligibility",
  (id, category, volume, listingUrl) => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
    expect(product.image).toMatch(/^https:\/\//);
    expect(exactRoutineLookupProducts(`${product.name} ${volume}`, category)).toEqual([product]);
    expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
    expect(searchRoutineProducts(product.name, 12, false, [category === "serum" ? "toner" : "serum"]).matches).not.toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
    expect(readOfficialFormula(null, product)).toBeNull();
    expect(products.some(candidate => candidate.id === id)).toBe(false);
  },
);

test.each(["lookup:cellfusionc:567", "lookup:cellfusionc:636", "lookup:cellfusionc:647", "lookup:cellfusionc:708"])(
  "keeps existing Cell Fusion C routine lookup %s available",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  },
);
