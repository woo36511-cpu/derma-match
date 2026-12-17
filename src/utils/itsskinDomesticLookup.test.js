import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:395fd61c8c6bac2466236eba", "1000002503", "serum", "60ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000002503", "https://godomall.speedycdn.net/132c788bb5bb61610f03fc21fd9bda76/goods/1000002503/image/magnify/1000002503_magnify_025.jpg"],
  ["listed:3cc6a32a8808a7a543f7315f", "1000002433", "toner", "120ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000002433", "https://godomall.speedycdn.net/132c788bb5bb61610f03fc21fd9bda76/goods/1000002433/image/magnify/1000002433_magnify_037.jpg"],
  ["listed:400c0a58637e74f5062cb23d", "1000002432", "serum", "30ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000002432", "https://godomall.speedycdn.net/132c788bb5bb61610f03fc21fd9bda76/goods/1000002432/image/magnify/1000002432_magnify_030.jpg"],
  ["listed:7645be7b7ebc7603b452508e", "1000002370", "moisturizer", "50ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000002370", "https://godomall.speedycdn.net/132c788bb5bb61610f03fc21fd9bda76/goods/1000002370/image/magnify/1000002370_magnify_091.jpg"],
  ["listed:b7c7df2dbe8ec0c344f05781", "1000002368", "toner", "120ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000002368", "https://godomall.speedycdn.net/132c788bb5bb61610f03fc21fd9bda76/goods/1000002368/image/magnify/1000002368_magnify_04.jpg"],
  ["listed:7da2ec527828952c8888f5fa", "1000001759", "moisturizer", "75ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000001759", "https://godomall.speedycdn.net/132c788bb5bb61610f03fc21fd9bda76/goods/1000001759/image/magnify/1000001759_magnify_065.jpg"],
  ["listed:071fc0c64b26e90fd2cc9124", "1000001085", "cleanser", "150ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000001085", "https://godomall.speedycdn.net/132c788bb5bb61610f03fc21fd9bda76/goods/1000001085/image/magnify/1000001085_magnify_015.jpg"],
])("keeps the verified ItS SKIN product %s searchable without recommendation eligibility", (id, sourceProductId, category, volume, listingUrl, image) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, listingUrl, image, category, volume, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});
