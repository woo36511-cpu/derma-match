import { createHash } from "crypto";
import { products } from "../data/products";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  [
    "listed:bfdc7d137234f6e054adabb0",
    "허스텔러 리틀 드롭스 하이-라이트 앰플",
    "43ml",
    "serum"
  ],
  [
    "listed:3a3d1f26f61e6992fcd6acf9",
    "허스텔러 원더 베지 쥬시 트리트먼트 에센스",
    "150ml",
    "serum"
  ],
  [
    "listed:16d26983bae5bdef25365f4e",
    "허스텔러 리틀 드롭스 카밍 데이즈 앰플 크림",
    "100ml",
    "moisturizer"
  ],
  [
    "listed:c069064fbe3e96d249cc7af4",
    "헤라 에이지 어웨이 에스테틱BX 워터",
    "150ml",
    "toner"
  ],
  [
    "listed:a79a87365daa0b00224d2918",
    "헤라 에이지 어웨이 에스테틱BX 에멀젼",
    "120ml",
    "moisturizer"
  ],
  [
    "listed:20d12516df78839f8f33169e",
    "헤라 에이지 어웨이 에스테틱BX 리포솜",
    "40ml",
    "serum"
  ],
  [
    "listed:8166c0cc191d7ff279ae7115",
    "헤라 에이지 어웨이 에스테틱BX 크림",
    "50ml",
    "moisturizer"
  ],
  [
    "listed:b54abf6f7ecfdfd09b286ec9",
    "헤라 하이드로 리플렉팅 플루이드",
    "140ml",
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
