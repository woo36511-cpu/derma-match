import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  {
    "id": "listed:c9c67c4b51c6fea7777dc2c8",
    "name": "케어존 리큐어 노르데나우 시카 토너",
    "category": "toner",
    "volume": "490ml",
    "sourceProductId": "A000000200229",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000200229"
  },
  {
    "id": "listed:08f9f129559d4223d1c9a46d",
    "name": "케어존 플러스 피케어 모공 수분 토너",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "1075931225",
    "listingUrl": "https://m.gsshop.com/prd/prd.gs?prdid=1075931225"
  }
];

test.each(products)("keeps the domestic CAREZONE product searchable by its original ID: $id", expected => {
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject({ ...expected, brand: "케어존", listingOnly: true, formulaVerified: false });
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, product.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [product.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(product.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});

test("connects the reviewed CAREZONE cica toner formula without changing recommendation eligibility", () => {
  const product = getRoutineLookupProduct("listed:c9c67c4b51c6fea7777dc2c8");
  expect(readOfficialFormula(null, product)).toMatchObject({
    name: "케어존 리큐어 노르데나우 시카 토너",
    category: "toner",
    volume: "490ml",
    sourceUrl: "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000200229"
  });
});

test("keeps the unreviewed CAREZONE pore toner formula pending", () => {
  const product = getRoutineLookupProduct("listed:08f9f129559d4223d1c9a46d");
  expect(readOfficialFormula(null, product)).toBeNull();
});

test.each(["listed:d247b136d4a7800cdf30aabf", "listed:856a9648c5705f6b81049a3a"])(
  "preserves the existing CAREZONE lookup ID %s",
  id => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id, brand: "케어존" });
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  }
);
