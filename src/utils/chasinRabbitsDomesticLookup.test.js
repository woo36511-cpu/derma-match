import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  {
    "id": "listed:2b74172f45bac1e023875d31a",
    "name": "체이싱래빗 애플잼 스크럽 비건 클렌징 폼",
    "category": "cleanser",
    "volume": "120ml",
    "sourceProductId": "1000002335",
    "listingUrl": "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000002335"
  },
  {
    "id": "listed:4ff3d86885951aea7849cd0de",
    "name": "체이싱래빗 매직뷰티슈룸 에센스",
    "category": "serum",
    "volume": "200ml",
    "sourceProductId": "1000001841",
    "listingUrl": "https://www.itsskin.com/goods/goods_view.php?goodsNo=1000001841"
  }
];

test.each(cases)("keeps the current domestic Chasin' Rabbits product searchable without recommendation: $id", expected => {
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject({
    ...expected,
    brand: "체이싱래빗",
    listingOnly: true,
    formulaVerified: false
  });
  expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [product.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(product.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
