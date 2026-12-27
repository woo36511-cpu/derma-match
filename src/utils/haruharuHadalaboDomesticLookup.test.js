import { createHash } from "crypto";
import { products } from "../data/products";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  [
    "listed:834df212a67bd1e0a4ffd158",
    "하루하루원더 블랙라이스 모이스처 약산성 소프트 클렌징 젤",
    "100ml",
    "cleanser"
  ],
  [
    "listed:4b36b2ea3d25d6dba6970b8e",
    "하루하루원더 블랙라이스 모이스처 클렌징 오일",
    "150ml",
    "cleanser"
  ],
  [
    "listed:5dae4788b9c9a52c3785fe2e",
    "하루하루원더 블랙라이스 트리플 아하 젠틀 클렌징 젤",
    "100ml",
    "cleanser"
  ],
  [
    "listed:ef33987064bfd47b842818c6",
    "하루하루원더 블랙라이스 히알루로닉 토너 무향",
    "150ml",
    "toner"
  ],
  [
    "listed:0084c87285a7a380fd72fb5e",
    "하루하루원더 로즈 PDRN 퍼밍 세럼",
    "30ml",
    "serum"
  ],
  [
    "listed:558132190a04c7b032f4fa68",
    "하루하루원더 블랙라이스 5 세라마이드 베리어 모이스처라이징 크림",
    "50ml",
    "moisturizer"
  ],
  [
    "listed:f231bf4f255b915ae5a7c480",
    "하루하루원더 블랙라이스 히알루로닉 토너",
    "300ml",
    "toner"
  ],
  [
    "listed:1255692bbcd24a6ea198beb0",
    "하루하루원더 센텔라 피토&5펩타이드 컨센트레이트 크림",
    "30ml",
    "moisturizer"
  ],
  [
    "listed:a71cb2a694f23f73a1bbc5ca",
    "하다라보 고쿠쥰 밀크",
    "140ml",
    "moisturizer"
  ]
];

test.each(cases)("finds, filters and restores the domestic listing %s", (id, name, volume, category) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name, volume, category, listingOnly: true, formulaVerified: false });
  expect(id).toBe(`listed:${createHash("sha256").update(item.listingUrl).digest("hex").slice(0,24)}`);
  const query = `${name} ${volume}`;
  expect(exactRoutineLookupProducts(query, category)).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [category === "toner" ? "cleanser" : "toner"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(products.some(candidate => candidate.id === id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(id);
});
