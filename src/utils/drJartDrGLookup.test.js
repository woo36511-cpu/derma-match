import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:920c8cf019701ec4954b10eb","닥터자르트 에이클리어 솔루션 오일 컨트롤 젤 크림","moisturizer","50ml","https://www.drjart.co.kr/product/28258/150506/moisturisers/--/-"],
  ["listed:e710efa919a8733725a277b1","닥터자르트 더마클리어 데일리 엑스폴리에이팅 클렌저","cleanser","100ml","https://www.drjart.co.kr/product/28253/147814/cleansers/tm-"],
  ["listed:3a6ef81199990825fb96e854","닥터자르트 더마클리어 하이드레이팅 pH 젤 클렌저","cleanser","150ml","https://www.drjart.co.kr/product/28253/143538/cleansers/tm-ph-"],
  ["listed:50490fdcd9aef85ab30cdd58","닥터자르트 세라마이딘 엑토인 인퓨즈드 크림","moisturizer","50ml","https://www.drjart.co.kr/product/28258/115186/moisturisers/tm-"],
  ["listed:49cb1bc6baf6c254bc9ecc50","닥터자르트 시카페어 인텐시브 수딩 리페어 밀키 로션","moisturizer","100ml","https://www.drjart.co.kr/product/35242/127404/cicapair/tm--"],
  ["listed:6c044bc87a60a701c068c06f","닥터자르트 세라마이딘 스킨 베리어 모이스처라이징 밀키로션","moisturizer","50ml","https://www.drjart.co.kr/product/28258/125514/moisturisers/tm--"],
  ["listed:4d996a16c826b94b0aaf2dfd","닥터지 판테놀 부스터 히알루론 세럼","serum","30ml","https://www.dr-g.co.kr/item/9912"],
  ["listed:beb52ddf679833c93ccd4524","닥터지 레티 부스터 퍼밍 세럼","serum","30ml","https://www.dr-g.co.kr/item/9915"],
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

test.each(["listed:5717824575d4ca28c901635b", "listed:609912c174a4b779f5f0c2eb", "lookup:drplinus:111"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);

test("the legacy Dr.G lookup keeps resolving to its existing routine product", () => {
  expect(getRoutineLookupProduct("lookup:drg:4009")).toBe(getRoutineLookupProduct(27));
});
