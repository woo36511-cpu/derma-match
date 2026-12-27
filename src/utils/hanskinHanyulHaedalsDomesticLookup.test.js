import { createHash } from "crypto";
import { products } from "../data/products";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  [
    "listed:2fb1d9a68e6201f907479f5a",
    "한스킨 아라홍련 PDRN 젤투폼 프렙 클렌저",
    "110ml",
    "cleanser"
  ],
  [
    "listed:b42de15f3d8452061ed2e7ab",
    "한스킨 아라홍련 PDRN 히알루론 광채 플럼핑 크림",
    "50ml",
    "moisturizer"
  ],
  [
    "listed:9a091e646d57d6f6ac2c8f49",
    "한스킨 순한 어성초 카밍 토너패드",
    "160ml",
    "toner"
  ],
  [
    "listed:2477e789b6d36aaee237d6eb",
    "한스킨 리얼 컴플렉션 히알루론 스킨에센스",
    "300ml",
    "toner"
  ],
  [
    "listed:31ef7dbc6e9c9796bbe67fe5",
    "한스킨 퍼펙트 올인원 로션",
    "115ml",
    "moisturizer"
  ],
  [
    "listed:5dbcc9af941540edf32f90b5",
    "한율 빨간쌀 보습탄력 에멀젼",
    "125ml",
    "moisturizer"
  ],
  [
    "listed:37cd48a5125cb5466cc1348e",
    "한율 극진 에멀젼",
    "125ml",
    "moisturizer"
  ],
  [
    "listed:d92fecc54ada8c36eef4ccd8",
    "한율 어린쑥 수분진정 플루이드",
    "125ml",
    "moisturizer"
  ],
  [
    "listed:340c9cff6a3875d55b026ad3",
    "한율 송담 탄력 에멀젼",
    "125ml",
    "moisturizer"
  ],
  [
    "listed:9064917f4f5d3062a4e3c9ee",
    "해달씨 아줄렌 1100 딥블루 카밍 로션",
    "200ml",
    "moisturizer"
  ]
];

test.each(cases)("finds, filters and restores the domestic listing %s", (id, name, volume, category) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name, volume, category, listingOnly: true, formulaVerified: false });
  expect(id).toBe(`listed:${createHash("sha256").update(item.listingUrl).digest("hex").slice(0, 24)}`);
  const query = `${name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(id);
});
