import { createHash } from "crypto";
import { products } from "../data/products";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  [
    "listed:192ba3d0ca9575598403b3a2",
    "허브노트 더마 테카 카밍 리페어 시카 크림",
    "50ml",
    "moisturizer"
  ],
  [
    "listed:0cce2b5dec61971259bdcac8",
    "허브노트 어성초 약산성 마일드 딥 폼 클렌저",
    "150g",
    "cleanser"
  ],
  [
    "listed:0e2c2b8d8bab2d1e96b12469",
    "허브노트 어성초 진정 앰플",
    "40ml",
    "serum"
  ],
  [
    "listed:3e073cf65a55f4db02fcfd72",
    "허브노트 저분자 히알루론산 모이스처 크림",
    "50ml",
    "moisturizer"
  ],
  [
    "listed:063e8ccde27d7ead9bf855d7",
    "허블룸 컴포트 트라넥삼산 브라이트닝 앰플",
    "30ml",
    "serum"
  ],
  [
    "listed:3c40121e1fe1e515aefc4a2b",
    "허블룸 바쿠치올 비타 포어 핏 앰플",
    "30ml",
    "serum"
  ],
  [
    "listed:e450ebfc19c109c6bedd768e",
    "해피바스 퍼펙트 딥 씨솔트 클렌징폼",
    "150g",
    "cleanser"
  ],
  [
    "listed:cf4ce83acd1147b77352217d",
    "해피바스 마일드 클렌징폼",
    "200g",
    "cleanser"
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
