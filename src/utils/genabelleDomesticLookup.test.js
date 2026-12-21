import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const entries = [
  [
    "listed:bcbf63e25ab14e1d458fa21a",
    "제나벨 핑크 클라우드 클렌징 폼",
    "cleanser",
    "150ml",
    "108",
    "https://www.genabelle.co.kr/web/product/big/202409/f810210c02ff53407b38b2d2d1b9f60f.jpg",
    true
  ],
  [
    "listed:0950e4a13e521512ef3c70ca",
    "제나벨 피토올로지 17 퍼펙트 클렌징 폼",
    "cleanser",
    "150ml",
    "153",
    "https://www.genabelle.co.kr/web/product/big/202409/0595fe4fb7c2263b959eea5bce9bac35.jpg",
    false
  ],
  [
    "listed:afbf300c4e30af8f611d3c2d",
    "제나벨 아쿠아포린 인텐스 크림 토너",
    "toner",
    "120ml",
    "127",
    "https://genabelle.co.kr/web/product/big/202409/fca8b5d0f69537ab2659e2a4dae3c265.jpg",
    false
  ],
  [
    "listed:eb5a41ab0335e13bdaafaac3",
    "제나벨 캐비지 74 카밍 크림",
    "moisturizer",
    "50ml",
    "110",
    "https://genabelle.co.kr/web/product/big/202409/644a051a6d24c4df4e5a9b54e69ceb1b.jpg",
    false
  ],
  [
    "listed:992d7c72c6aaf24e45707031",
    "제나벨 스쿠알란 53 딥 모이스처 세럼",
    "serum",
    "30ml",
    "119",
    "https://www.genabelle.co.kr/web/product/big/202409/bec52e968ab298cfde233d499019bd51.jpg",
    false
  ],
  [
    "listed:894de3b3bb32b8e37fda1174",
    "제나벨 PDRN 3% 하이퍼 부스트 앰플",
    "serum",
    "40ml",
    "212",
    "https://www.genabelle.co.kr/web/product/big/202608/d58ad5fd86748ab5b8eb6846e801d1c6.jpg",
    false
  ]
];

test.each(entries)("registers official Genabelle product %s for search", (id, name, category, volume, sourceProductId, image, formulaAvailable) => {
  const product = getRoutineLookupProduct(id);
  const otherCategory = category === "cleanser" ? "serum" : "cleanser";
  expect(product).toMatchObject({ id, name, category, volume, sourceProductId, image, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(name, 20, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
  expect(Boolean(readOfficialFormula(null, product))).toBe(formulaAvailable);
});
