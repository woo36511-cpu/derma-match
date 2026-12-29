import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test("the domestic 490ml oil is searchable and keeps the 200ml listing distinct", () => {
  const product = getRoutineLookupProduct("listed:0c236a4efe6a71f206af95ab");
  expect(product).toMatchObject({
    name: "포인트앤 딥 클린 포어 클렌징 오일 490ml",
    brand: "포인트앤",
    category: "cleanser",
    volume: "490ml",
    sourceProductId: "4114934",
    listingUrl: "https://www.musinsa.com/products/4114934",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(getRoutineLookupProduct("listed:cdb3b918d3bf107ca5cc11a1")).toMatchObject({
    brand: "포인트앤",
    listingUrl: "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000207746",
  });
  expect(searchRoutineProducts(product.name, 30, false, ["cleanser"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
});
