import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:99419c25cd9b50dc001fe109", "라라레서피 말차 PDRN 셀프포밍 팩클렌저", "cleanser", "200ml", "https://www.lalarecipe.co.kr/product/%EB%A7%90%EC%B0%A8-pdrn-%EC%85%80%ED%94%84%ED%8F%AC%EB%B0%8D-%ED%8C%A9%ED%81%B4%EB%A0%8C%EC%A0%80-200ml/185/category/24/display/1/"],
  ["listed:f858ebe4225a8b029a7aa919", "라라레서피 바쿠치놀 퍼스트 에센스", "serum", "155ml", "https://www.lalarecipe.co.kr/product/%EB%9D%BC%EB%9D%BC%EB%A0%88%EC%84%9C%ED%94%BC%EB%B0%94%EC%BF%A0%EC%B9%98%EB%86%80-%ED%8D%BC%EC%8A%A4%ED%8A%B8-%EC%97%90%EC%84%BC%EC%8A%A4-155ml/56/category/67/display/1/"],
  ["listed:9b71e987eb9ec7f9543d1703", "라라레서피 유자 비타 씨 앰플", "serum", "50ml", "https://www.lalarecipe.co.kr/product/%EB%9D%BC%EB%9D%BC%EB%A0%88%EC%84%9C%ED%94%BC-%EC%9C%A0%EC%9E%90-%EB%B9%84%ED%83%80-%EC%94%A8-%EC%95%B0%ED%94%8C-50ml-%EB%AF%B8%EB%B0%B1%EA%B8%B0%EB%8A%A5%EC%84%B1%ED%99%94%EC%9E%A5%ED%92%88/30/category/29/display/1/"],
  ["listed:711d200cb94de50693ce727e", "라라레서피 유자 비타씨 크림", "moisturizer", "50ml", "https://www.lalarecipe.co.kr/product/%EB%9D%BC%EB%9D%BC%EB%A0%88%EC%84%9C%ED%94%BC-%EC%9C%A0%EC%9E%90-%EB%B9%84%ED%83%80%EC%94%A8-%ED%81%AC%EB%A6%BC-50ml-%EB%AF%B8%EB%B0%B1%EA%B8%B0%EB%8A%A5%EC%84%B1%ED%99%94%EC%9E%A5%ED%92%88/31/category/29/display/1/"],
  ["listed:ce7c1c4b80f539c530322f12", "라라레서피 말차 PDRN 퓨리파잉 토너 패드", "toner", "220ml", "https://www.lalarecipe.co.kr/product/%EB%A7%90%EC%B0%A8-pdrn-%ED%93%A8%EB%A6%AC%ED%8C%8C%EC%9E%89-%ED%86%A0%EB%84%88-%ED%8C%A8%EB%93%9C-220ml/187/category/29/display/1/"],
  ["listed:613eb9d2278a5a673b8ce872", "라라레서피 말차 PDRN 버블 세럼", "serum", "95ml", "https://www.lalarecipe.co.kr/product/%EB%9D%BC%EB%9D%BC%EB%A0%88%EC%84%9C%ED%94%BC-%EB%A7%90%EC%B0%A8-pdrn-%EB%B2%84%EB%B8%94-%EC%84%B8%EB%9F%BC-95ml/188/category/29/display/1/"],
  ["listed:cf7a53b035528a754b36ccd0", "라라레서피 말차 PDRN 캡슐에센스", "serum", "30ml", "https://www.lalarecipe.co.kr/product/%EB%A7%90%EC%B0%A8-pdrn-%EC%BA%A1%EC%8A%90%EC%97%90%EC%84%BC%EC%8A%A4-30ml/189/category/29/display/1/"],
  ["listed:865f366360cac12671e00a9e", "라라레서피 체리글로우 콜라겐 바운스 크림", "moisturizer", "50ml", "https://www.lalarecipe.co.kr/product/%EB%9D%BC%EB%9D%BC%EB%A0%88%EC%84%9C%ED%94%BC-%EC%B2%B4%EB%A6%AC%EA%B8%80%EB%A1%9C%EC%9A%B0-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%B0%94%EC%9A%B4%EC%8A%A4-%ED%81%AC%EB%A6%BC-50ml/203/category/29/display/1/"],
  ["listed:bbfbab41fd5d520afab88169", "라라레서피 말차 PDRN 쿨링 소르베 크림", "moisturizer", "50ml", "https://www.lalarecipe.co.kr/product/%EB%9D%BC%EB%9D%BC%EB%A0%88%EC%84%9C%ED%94%BC-%EB%A7%90%EC%B0%A8-pdrn-%EC%BF%A8%EB%A7%81-%EC%86%8C%EB%A5%B4%EB%B2%A0-%ED%81%AC%EB%A6%BC-50ml/207/category/29/display/1/"],
  ["listed:8e6730c3833bad2e87abd2ba", "라라레서피 체리 글로우 콜라겐 캡슐 세럼", "serum", "30ml", "https://www.lalarecipe.co.kr/product/%EB%9D%BC%EB%9D%BC%EB%A0%88%EC%84%9C%ED%94%BC-%EC%B2%B4%EB%A6%AC-%EA%B8%80%EB%A1%9C%EC%9A%B0-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EC%BA%A1%EC%8A%90-%EC%84%B8%EB%9F%BC-30ml/210/category/29/display/1/"],
  ["listed:1ff4c578e8128cb2e8f259c9", "라라레서피 유자 비타C 앰플패드", "toner", "150ml", "https://www.lalarecipe.co.kr/product/%EB%9D%BC%EB%9D%BC%EB%A0%88%EC%84%9C%ED%94%BC-%EC%9C%A0%EC%9E%90-%EB%B9%84%ED%83%80c-%EC%95%B0%ED%94%8C%ED%8C%A8%EB%93%9C-150ml-80%EB%A7%A4/183/category/29/display/1/"],
  ["listed:cf4e3d5264c40fd92538148e", "라로슈포제 에빠끌라 H 아이소바이옴 울트라 수딩 클렌저", "cleanser", "200ml", "https://www.larocheposay.co.kr/product/view/3737.do"],
  ["listed:34eebe78056d41da21eab8f6", "라로슈포제 에빠끌라 H 아이소바이옴 울트라 수딩 하이드레이팅 크림", "moisturizer", "40ml", "https://www.larocheposay.co.kr/product/view/3738.do"],
  ["listed:cd3884ef96484f305d81e8c1", "라로슈포제 똘러리앙 덤알레르고 세럼", "serum", "30ml", "https://www.larocheposay.co.kr/product/view/4623.do"],
  ["listed:52e0a1810f6e917ff126a6a1", "라로슈포제 똘러리앙 케어링 워시", "cleanser", "200ml", "https://www.larocheposay.co.kr/product/view/4625.do"],
  ["listed:c7272538666c93d464cdde5f", "라로제 미셀라 젤 메이크업 리무버", "cleanser", "195ml", "https://larosee.co.kr/shop_view/?idx=30"],
  ["listed:57a84cab35f915f4f3d7bcee", "라로제 데일리 퓨리파잉 클렌징 젤", "cleanser", "400ml", "https://larosee.co.kr/shop_view/?idx=240"],
  ["listed:72b8b5ca2516c89ef7567165", "라로제 모이스춰라이징 멀티토너", "toner", "200ml", "https://larosee.co.kr/shop_view/?idx=25"],
  ["listed:552e42a8a98aefd6f0644de0", "라로제 히알루론산 퀀칭 세럼", "serum", "30ml", "https://larosee.co.kr/shop_view/?idx=38"],
  ["listed:d15ab75a58bcf01e4fa237f2", "라로제 모이스춰라이징 페이스 수분젤", "moisturizer", "60ml", "https://larosee.co.kr/face/?idx=28"],
  ["listed:47cd6ad6764358e822c06148", "라로제 모이스춰라이징 페이스 영양크림", "moisturizer", "60ml", "https://larosee.co.kr/face-basic/?idx=29"],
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

test.each(["listed:8d65aec1d9a22dc1f21cec24", "listed:5dda311e67c72749b87a7022", "listed:7cd033c5b453dd7a139d2ca9"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
