import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  {
    "name": "케어드 양배추 파이버 모공 리셋 클렌저",
    "category": "cleanser",
    "volume": "120g",
    "sourceProductId": "99",
    "listingUrl": "https://kared.kr/surl/P/99",
    "id": "listed:c9450c3fb8af1d8c698bd2200"
  },
  {
    "name": "케어드 오트 프로틴 베리어 젤 크림",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "133",
    "listingUrl": "https://www.kared.kr/product/detail.html?cate_no=71&display_group=1&product_no=133",
    "id": "listed:d757812f6734bdfd3c1bbf0e"
  }
];

test.each(products)("keeps the domestic KARED product searchable by its original ID: $id", expected => {
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject({ ...expected, brand: "케어드", listingOnly: true, formulaVerified: false });
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, product.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [product.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(product.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});

test.each(["listed:6f9f49f86ad184a6f24eee93", "listed:744ffb6eb60423d00f5cfec2"])(
  "preserves the existing KARED lookup ID %s",
  id => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id, brand: "케어드" });
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  }
);
