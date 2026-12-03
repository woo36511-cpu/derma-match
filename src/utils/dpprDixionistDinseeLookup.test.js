import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:d2b7319069f0268f4be18337", "디퍼 히알큐브 플러딩 클렌징 폼", "cleanser", "150ml", "https://dpprskin.co.kr/product/%ED%9E%88%EC%95%8C%ED%81%90%EB%B8%8C-%ED%94%8C%EB%9F%AC%EB%94%A9-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8F%BC/11/category/1/display/2/?icid=MAIN.product_listmain_1"],
  ["listed:d99050e356f3f764dcf93c14", "디퍼 피디알엔큐브 PDRN 미들샷 크림", "moisturizer", "50ml", "https://dpprskin.co.kr/product/%ED%94%BC%EB%94%94%EC%95%8C%EC%97%94%ED%81%90%EB%B8%8C-pdrn-%EB%AF%B8%EB%93%A4%EC%83%B7-%ED%81%AC%EB%A6%BC/72/category/1/display/2/?icid=MAIN.product_listmain_1"],
  ["listed:496ef0b65094e77061088e19", "딕셔니스트 아미노산 디판테놀 폼클렌저", "cleanser", "100ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000002435"],
  ["listed:845563f92aed5c192fb4104c", "딕셔니스트 아미노산 로션", "moisturizer", "150ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000002334"],
  ["listed:a1b769e45d21230703772609", "딕셔니스트 아미노산 크림", "moisturizer", "50ml", "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000001832"],
  ["listed:cf4f5b477f5a2227a770ba9d", "딘시 프리미엄 비건 눈연꽃 히알루론산 수분크림", "moisturizer", "50ml", "https://yuhanbeautycare.co.kr/product/%EB%94%98%EC%8B%9C-%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84-%EB%B9%84%EA%B1%B4-%EB%88%88%EC%97%B0%EA%BD%83-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-%EC%88%98%EB%B6%84%ED%81%AC%EB%A6%BC-50ml/78/category/63/display/1/"],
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

test.each(["listed:1cfa7b1cdcbe2e8088285b3b", "listed:2b83dde604501dc40aba3a50", "listed:7876357e25b4968a40784bc7", "listed:67731207b4e7967f105e778a", "listed:cb90f5c9cc7d1ba4fa806f30"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
