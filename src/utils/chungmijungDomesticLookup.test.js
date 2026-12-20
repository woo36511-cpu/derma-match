import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  {
    id: "listed:9a23e34476f85b503a600fa",
    name: "청미정 알로에 발효 토너 랩",
    category: "toner",
    volume: "150ml",
    sourceProductId: "464"
  },
  {
    id: "listed:59c66da094f97013b499a542",
    name: "청미정 아데노신 시카세럼",
    category: "serum",
    volume: "30ml",
    sourceProductId: "572"
  }
];

test.each(cases)("keeps the current domestic Chungmijung product searchable without recommendation: $id", expected => {
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject({
    ...expected,
    brand: "청미정",
    listingOnly: true,
    formulaVerified: false
  });
  expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [product.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(product.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
