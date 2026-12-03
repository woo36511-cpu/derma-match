import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:a7dc58b5270788fdd2272274","센텔리안24 마데카 말차 포어 클렌징 오일","cleanser","200ml","https://www.edkshop.com/product/detail.html?cate_no=911&display_group=1&product_no=4000"],
  ["listed:b4e39f54a8b70e48b2514828","센텔리안24 마데카 엔자임 클렌징 파우더","cleanser","60g","https://www.edkshop.com/product/detail.html?cate_no=911&display_group=1&product_no=1964"],
  ["listed:0807cdee16d8dbab1ffaab11","센텔리안24 마데카 옴므 클렌징폼","cleanser","120ml","https://www.edkshop.com/product/detail.html?cate_no=911&display_group=1&product_no=274"],
  ["listed:53c39a246925d15d8b1acb50","센텔리안24 마데카 병풀 딥 클렌징 오일","cleanser","200ml","https://www.edkshop.com/product/detail.html?cate_no=911&display_group=1&product_no=223"],
  ["listed:2e47386b3a396d1230ab6754","센텔리안24 마데카 PHA 클렌징 패드","cleanser","60매","https://www.edkshop.com/product/detail.html?cate_no=901&display_group=1&product_no=4307"],
  ["listed:a1f799dc481b9a538dc84823","센텔리안24 마데카 병풀 미스트","toner","100ml","https://www.edkshop.com/product/detail.html?cate_no=910&display_group=1&product_no=187"],
  ["listed:938ce179aa21a6f2d6604468","센텔리안24 리프팅 펩타이드 크림","moisturizer","65ml","https://www.edkshop.com/product/detail.html?cate_no=906&display_group=1&product_no=172"],
  ["listed:52c34735423f788d1a7272e1","센텔리안24 마데카 멜라 캡처 앰플 캡슐 크림","moisturizer","55ml","https://www.edkshop.com/product/detail.html?cate_no=906&display_group=1&product_no=4805"],
  ["listed:af6cb9dcd1a15ac67dd57bd7","센텔리안24 리바이탈라이징 콜라겐 에센스","serum","30ml","https://www.edkshop.com/product/detail.html?cate_no=907&display_group=1&product_no=176"],
  ["listed:3ed898a46aaab7b87cb9aa6b","센텔리안24 엑스퍼트 마데카 멜라 캡처 토닝샷 앰플","serum","30ml","https://www.edkshop.com/product/detail.html?cate_no=901&display_group=1&product_no=4417"],
  ["listed:1fabf16cac0741ad3c2d5f7b","센텔리안24 360도 샷 PDRN 액티브 세럼","serum","50ml","https://www.edkshop.com/product/detail.html?cate_no=901&display_group=1&product_no=4287"],
  ["listed:ac05e52f447d6c80996f6a79","후시다인 8 베리어 워터글로우 수분크림","moisturizer","70ml","https://www.fusidyne.com/product/%ED%9B%84%EC%8B%9C%EB%8B%A4%EC%9D%B8-8-%EB%B2%A0%EB%A6%AC%EC%96%B4-%EC%9B%8C%ED%84%B0%EA%B8%80%EB%A1%9C%EC%9A%B0-%EC%88%98%EB%B6%84%ED%81%AC%EB%A6%BC-70ml/364/category/65/display/1/"],
  ["listed:878a7788133b90a2db45e7b5","후시덤 베리어 리페어 크림미스트","toner","100ml","https://www.fusidyne.com/product/%ED%9B%84%EC%8B%9C%EB%8D%A4-%EB%B2%A0%EB%A6%AC%EC%96%B4-%EB%A6%AC%ED%8E%98%EC%96%B4-%ED%81%AC%EB%A6%BC%EB%AF%B8%EC%8A%A4%ED%8A%B8-100ml/380/category/69/display/1/"],
  ["listed:e9b3fa88e8a5264b12673f0d","후시덤 베리어 리페어 수분크림","moisturizer","50ml","https://www.fusidyne.com/product/%ED%9B%84%EC%8B%9C%EB%8D%A4-%EB%B2%A0%EB%A6%AC%EC%96%B4-%EB%A6%AC%ED%8E%98%EC%96%B4-%EC%88%98%EB%B6%84%ED%81%AC%EB%A6%BC-50ml/378/category/69/display/1/"],
  ["listed:761bec952ab2fc6e5ec02678","후시다인 더마 트러블 밸런싱 크림","moisturizer","50ml","https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000191895"],
  ["listed:cc3bb6244242db54d37d63bf","후시다인 8 베리어 스킨부스팅 에센스","serum","200ml","https://www.fusidyne.com/product/%ED%9B%84%EC%8B%9C%EB%8B%A4%EC%9D%B8-8-%EB%B2%A0%EB%A6%AC%EC%96%B4-%EC%8A%A4%ED%82%A8%EB%B6%80%EC%8A%A4%ED%8C%85-%EC%97%90%EC%84%BC%EC%8A%A4-200ml/365/category/56/display/1/"],
  ["listed:b135e67488e399b15899c03c","파티온 노스카나인 트러블 모공탄력 세럼","serum","30ml","https://www.fation.co.kr/product/%ED%8C%8C%ED%8B%B0%EC%98%A8-%EB%85%B8%EC%8A%A4%EC%B9%B4%EB%82%98%EC%9D%B8-%ED%8A%B8%EB%9F%AC%EB%B8%94-%EB%AA%A8%EA%B3%B5%ED%83%84%EB%A0%A5-%EC%84%B8%EB%9F%BC-30ml/857/category/1/display/17/"],
  ["listed:164885713d4369001f976e91","센텔리안24 엑스퍼트 마데카 멜라 캡처 앰플 Rx","serum","30ml","https://www.edkshop.com/product/detail.html?cate_no=901&display_group=1&product_no=4188"],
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

test.each(["listed:12ce9961fa01608b9f5fdd0c","listed:7bfe0ab4ab518cd933487629","listed:28b9aa5fa26fa47da32ef939","listed:cda8ec2e86dbb9b80b639a3b","listed:1f9d053f6e302c7211b007e0"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
