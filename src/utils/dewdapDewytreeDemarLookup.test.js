import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:dc597fba06df3b4277c7a2fc","듀댑 레몬 바이틱스 브라이트닝 세럼","serum","40ml","https://dewdap.com/product/%EB%A0%88%EB%AA%AC-%EB%B0%94%EC%9D%B4%ED%8B%B1%EC%8A%A4-%EB%B8%8C%EB%9D%BC%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EC%84%B8%EB%9F%BC/74/category/26/display/1/"],
  ["listed:575a317c6aa2ee0069fda372","듀댑 듀톡스 EX 액티브 브이핏 크림","moisturizer","50ml","https://dewdap.com/product/%EB%93%80%ED%86%A1%EC%8A%A4-ex-%EC%95%A1%ED%8B%B0%EB%B8%8C-%EB%B8%8C%EC%9D%B4%ED%95%8F-%ED%81%AC%EB%A6%BC/31/category/26/display/1/"],
  ["listed:ac66ae0586bc240a5e1a5620","듀댑 시카티 수분 레이어링 캡슐 크림","moisturizer","50g","https://dewdap.com/product/%EC%8B%9C%EC%B9%B4%ED%8B%B0-%EC%88%98%EB%B6%84-%EB%A0%88%EC%9D%B4%EC%96%B4%EB%A7%81-%EC%BA%A1%EC%8A%90-%ED%81%AC%EB%A6%BC/14/category/26/display/1/"],
  ["listed:b0fe84774e627aa27099b6e0","듀댑 시카티 포어 클린 토너패드","toner","70매","https://dewdap.com/product/%EC%8B%9C%EC%B9%B4%ED%8B%B0-%ED%8F%AC%EC%96%B4-%ED%81%B4%EB%A6%B0-%ED%86%A0%EB%84%88%ED%8C%A8%EB%93%9C/37/category/26/display/1/"],
  ["listed:68f3f7763fedb8ee63085d1b","듀댑 듀톡스 EX 실샷 타이트닝 앰플","serum","50ml","https://dewdap.com/product/%EB%93%80%ED%86%A1%EC%8A%A4-ex-%EC%8B%A4%EC%83%B7-%ED%83%80%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EC%95%B0%ED%94%8C/32/category/26/display/1/"],
  ["listed:c208e2bbf32e66dd963fa900","듀댑 시카티 수분 진정 앰플","serum","50ml","https://dewdap.com/product/%EC%8B%9C%EC%B9%B4%ED%8B%B0-%EC%88%98%EB%B6%84-%EC%A7%84%EC%A0%95-%EC%95%B0%ED%94%8C/13/category/26/display/1/"],
  ["listed:e71ced3242b3c26fb5dab16c","듀이트리 더 클린 랩 헬씨 폼","cleanser","150ml","https://www.dewytree.com/product/detail.html?cate_no=54&display_group=1&product_no=294"],
  ["listed:ac5d99c6cdcd6271bb30b65c","디마르3 시그니처 알페 디 36 앰플","serum","30ml","https://www.demar3.co.kr/goods/goods_view.php?goodsNo=68"],
  ["listed:eb0528fc6c022593c5c3db12","디마르3 시그니처 실트 벨 크렘 2.7","moisturizer","50ml","https://www.demar3.co.kr/goods/goods_view.php?goodsNo=70"],
  ["listed:81295db2ba34c912b189e2b5","디마르3 시그니처 비트 로제 바이탈 크렘","moisturizer","50ml","https://www.demar3.co.kr/goods/goods_view.php?goodsNo=69"],
  ["listed:20e4ecb1642df9108b638698","디마르3 시그니처 비트 로제 폼 클렌저","cleanser","100ml","https://www.demar3.co.kr/goods/goods_view.php?goodsNo=28"],
  ["listed:6204b8757ba4342c49205c83","디마르3 리듀 포 토너","toner","150ml","https://www.demar3.co.kr/goods/goods_view.php?goodsNo=108"],
  ["listed:43a7d0357fc779b28e32696b","디마르3 에트셀 멜라케어 토너","toner","150ml","https://www.demar3.co.kr/goods/goods_view.php?goodsNo=94"],
])("the domestic listing %s remains a stable search and routine entry", (id, name, category, volume, listingUrl) => {
  const entry = getRoutineLookupProduct(id);
  const query = volume ? name + " " + volume : name;
  expect(entry).toMatchObject({ id, category, listingUrl, listingOnly: true, formulaVerified: false });
  expect(entry.volume).toBe(volume ?? undefined);
  expect(exactRoutineLookupProducts(query, category)).toEqual([entry]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["listed:41ddcbd1b12064483ba730fa","lookup:dewytree:1083","lookup:dewytree:1181","listed:d8b30ca4c4168e7fcf2547bd","listed:d6780fb406f34d7f21ceccb8"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
