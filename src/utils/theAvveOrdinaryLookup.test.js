import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:fe9a6664a37fcdffe2c90d6f", "디에이브 그린오트 클렌징 휩", "cleanser", "105g", "https://theavve.co.kr/product/detail.html?cate_no=1&display_group=7&product_no=17"],
  ["listed:21c0b3d33c9b9485e643a5bc", "디에이브 더마-테카 바이옴 에센스 토너", "toner", "200ml", "https://theavve.co.kr/product/detail.html?cate_no=1&display_group=7&product_no=13"],
  ["listed:963c53bf61ab34a2a6d71e6f", "디에이브 더마-테카 바이옴 카밍패드", "toner", "60매", "https://theavve.co.kr/product/detail.html?cate_no=1&display_group=7&product_no=15"],
  ["listed:9aa1e6c57f61c6a55a58a895", "디에이브 더마-테카 바이옴 크림", "moisturizer", "60ml", "https://theavve.co.kr/product/detail.html?cate_no=1&display_group=7&product_no=14"],
  ["listed:b8846dd79c8f6f10c3834609", "디오디너리 레티놀 0.3% 에멀전", "serum", "30ml", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000001005487"],
  ["listed:e96095818e767f7e14ee0549", "디오디너리 내추럴 모이스처라이징 팩터스 + HA", "moisturizer", "100ml", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000141309"],
  ["listed:8f8717bb677cc3983946435d", "디오디너리 내추럴 모이스처라이징 팩터스 + 피토세라마이드", "moisturizer", "30ml", "https://theordinary.com/en-kr/natural-moisturizing-factors-phytoceramides-moisturizer-100610.html"],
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

test.each(["listed:112479a6b3962d929c018414", "listed:43d4ba06a8c104805eee310d", "listed:c2d8dfd91292b95c0ece33df", "lookup:dweather:11"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);

test("the existing DWeather ampoule alias still points to canonical ID 93", () => {
  const entry = getRoutineLookupProduct("lookup:dweather:20");
  expect(entry?.id).toBe(93);
  expect(exactRoutineLookupProducts(entry.name, "serum")).toContain(entry);
});
