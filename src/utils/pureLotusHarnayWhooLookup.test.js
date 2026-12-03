import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:a90d3f150804b53d306a4ca0","더퓨어로터스 제주 보태니컬 pH 밸런싱 클렌저","cleanser","200ml","https://thepurelotus.com/goods/goods_view.php?goodsNo=1000000022"],
  ["listed:1effcf6e6b68c915b8cbf1bc","더퓨어로터스 유스바이오틱스 연꽃발효 토너","toner","200ml","https://thepurelotus.com/goods/goods_view.php?goodsNo=1000000103"],
  ["listed:31ec2dac52b6b2163a19f61e","더퓨어로터스 유스바이오틱스 연꽃발효 컨센트레이트","serum","80ml","https://thepurelotus.com/goods/goods_view.php?goodsNo=1000000063"],
  ["listed:ef029ffc0865ffc47cbbb001","더퓨어로터스 제주 연꽃잎 리바이탈라이징 크림","moisturizer","50ml","https://thepurelotus.com/goods/goods_view.php?goodsNo=1000000015"],
  ["listed:2cca70e0931cbf39554f8106","더하르나이 하이줄렌 크림","moisturizer","80ml","https://theharnay.co.kr/product/%EB%8D%94%ED%95%98%EB%A5%B4%EB%82%98%EC%9D%B4-%ED%95%98%EC%9D%B4%EC%A4%84%EB%A0%8C-%ED%81%AC%EB%A6%BC-80ml%ED%95%98%EC%9D%B4%EC%A4%84%EB%A0%8C-%ED%81%AC%EB%A6%BC-%EC%83%A4%EC%89%90-5%EB%A7%A4/14/category/1/display/11/"],
  ["listed:bdf74441ddb96e324c806a25","더후 공진향설 브라이트닝 청안 클렌징 폼","cleanser","180ml","https://thewhoo.com/product/detail.html?cate_no=94&display_group=1&product_no=123"],
  ["listed:9d9d6cd5b3b31fcae08464b0","더후 천기단 화현 클렌징폼","cleanser","200ml","https://thewhoo.com/product/detail.html?cate_no=94&display_group=1&product_no=198"],
  ["listed:7437e28ad68da923b12eaaa1","더후 공진향:수 수분 클렌징폼","cleanser","180ml","https://thewhoo.com/product/detail.html?cate_no=94&display_group=1&product_no=650"],
  ["listed:85f4e1863ce1fa5147858d2f","더후 진율향 진액 클렌징 폼","cleanser","180ml","https://thewhoo.com/product/detail.html?cate_no=94&display_group=1&product_no=713"],
  ["listed:29e0f7934587db3168ace78e","더후 공진향 클렌징 오일","cleanser","200ml","https://thewhoo.com/product/detail.html?cate_no=94&display_group=1&product_no=87"],
  ["listed:3ea0d0ea3d5fe990ceca2589","더후 공진향군 자양 폼 클렌져","cleanser","180ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=94"],
  ["listed:9f74539751348070009f2479","더후 공진향:수 수분 밸런싱 토너","toner","150ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=651"],
  ["listed:afc406a10c0e3f76c9f71269","더후 공진향설 미백 밸런싱 토너","toner","150ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=657"],
  ["listed:b0d7a38887de2e8595d429c7","더후 진율향 안티 링클 인리칭 토너","toner","150ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=709"],
  ["listed:babd569fdad648e52d695381","더후 천기단 화현 밸런싱 토너","toner","150ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=835"],
  ["listed:99c8345fc1eb5b8f2b953dd6","더후 공진향군 자양 스킨","toner","140ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=93"],
  ["listed:5feacfb34dca361182772363","더후 환유 밸런서","toner","125ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=213"],
  ["listed:3a60bfae5b08645fe1f16857","더후 천율단 화율 밸런서","toner","150ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=209"],
  ["listed:4e6569d642d1146735c90c4f","더후 천기단 프로 리페어 세럼","serum","50ml","https://thewhoo.com/product/detail.html?cate_no=89&display_group=1&product_no=727"],
  ["listed:ab19d313549f268c8d17fa74","더후 천기단 화현 리파이닝 에센스","serum","150ml","https://thewhoo.com/product/detail.html?cate_no=65&display_group=1&product_no=183"],
  ["listed:3508af44b9f38d58833f9121","더후 진율향 안티 링클 에멀젼","moisturizer","110ml","https://thewhoo.com/product/detail.html?cate_no=88&display_group=1&product_no=710"],
  ["listed:deeb8d620d1f6afd11cc11df","더후 공진향 탄력 에멀젼","moisturizer","110ml","https://thewhoo.com/product/detail.html?cate_no=88&display_group=1&product_no=616"],
  ["listed:ecb2cc3291f58f73db20eeb9","더후 공진향설 미백 에멀젼","moisturizer","110ml","https://thewhoo.com/product/detail.html?cate_no=88&display_group=1&product_no=658"],
  ["listed:fa5f803faf65e78381c868c4","더후 천기단 화현 에멀젼","moisturizer","110ml","https://thewhoo.com/product/detail.html?cate_no=88&display_group=1&product_no=836"],
  ["listed:92369e865f292df818e57d99","더후 공진향:수 수분 에멀젼","moisturizer","110ml","https://thewhoo.com/product/detail.html?cate_no=88&display_group=1&product_no=652"],
  ["listed:7ec6e1f88766fd47cee0b2ab","더후 환유 로션","moisturizer","110ml","https://thewhoo.com/product/detail.html?cate_no=88&display_group=1&product_no=214"],
  ["listed:cb3087b4aaa914430014da04","더후 천율단 화율 로션","moisturizer","110ml","https://thewhoo.com/product/detail.html?cate_no=88&display_group=1&product_no=208"],
  ["listed:5ba39e689d5a9d90670dca70","더후 공진향군 자양 로션","moisturizer","100ml","https://thewhoo.com/product/detail.html?cate_no=88&display_group=1&product_no=92"],
  ["listed:f1eb3d97e66ffdabdc676d8f","더후 비첩 자윤 크림","moisturizer","50ml","https://thewhoo.com/product/detail.html?cate_no=90&display_group=1&product_no=160"],
  ["listed:5b0dfffdb44862481ce40fd8","더후 천기단 화현 래디언스 크림","moisturizer","60ml","https://thewhoo.com/product/detail.html?cate_no=90&display_group=1&product_no=837"],
  ["listed:764bd84600c05755e695403a","더후 공진향설 브라이트닝 파워 크림","moisturizer","50ml","https://thewhoo.com/product/detail.html?cate_no=90&display_group=1&product_no=659"],
  ["listed:3c4913928672b5d339fc37e3","더후 진율향 안티 링클 인리칭 크림","moisturizer","50ml","https://thewhoo.com/product/detail.html?cate_no=90&display_group=1&product_no=711"],
  ["listed:86ec3fcd86ed2f47f805c307","더후 천율단 화율 크림","moisturizer","60ml","https://thewhoo.com/product/detail.html?cate_no=90&display_group=1&product_no=211"],
  ["listed:c0da9d167df102041b61d2cb","더퓨어로터스 제주 연꽃잎 & 레몬 미스트","toner","80ml","https://www.thepurelotus.com/goods/goods_view.php?goodsNo=1000000018"],
  ["listed:e13393c497454d05507af7be","더퓨어로터스 제주 연꽃잎 & 동백 미스트","toner","80ml","https://www.thepurelotus.com/goods/goods_view.php?goodsNo=1000000019"],
])("the domestic listing %s remains a stable search and routine entry", (id, name, category, volume, listingUrl) => {
  const entry = getRoutineLookupProduct(id);
  const query = name + " " + volume;
  expect(entry).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(query, category)).toEqual([entry]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["lookup:thepurelotus:1000000118", "lookup:theharnay:103", "listed:5e25a59c81cbfaf39d57bb8a", "listed:e86e14f834c12744e2df280f"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);

test("The Whoo official line punctuation preserves the seller spelling in search", () => {
  const toner = getRoutineLookupProduct("listed:9f74539751348070009f2479");
  expect(exactRoutineLookupProducts("더후 공진향수 수분 밸런싱 토너 150ml", "toner")).toEqual([toner]);
});
