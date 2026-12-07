import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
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
])("finds the domestic listing %s in the expected search filter and saved routine", (id, category, volume, listingUrl) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
  const query = `${product.name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, [category === "serum" ? "toner" : "serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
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
