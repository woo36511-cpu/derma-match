import { createHash } from "crypto";
import { products } from "../data/products";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  [
    "listed:e5c84ce1da7d991818357a3c",
    "하멜 글로우 12GF 히알 에센스 토너",
    "200ml",
    "toner"
  ],
  [
    "listed:29a62122f3ee9ddcb876f1cd",
    "하멜 3X 비타 오로라 세럼",
    "30ml",
    "serum"
  ],
  [
    "listed:7cbfb019ec06688180e603d7",
    "하멜 3X PDRN 보툴 세라믹 세럼",
    "30ml",
    "serum"
  ],
  [
    "listed:fad4e7a370f641ca7ed0afe1",
    "하멜 더블샷 12GF 코어 글로우 미스트 세럼",
    "100ml",
    "serum"
  ],
  [
    "listed:f4424a63f649ef5855f870ca",
    "하멜 퓨어샷 부스터 카밍 미스트 세럼",
    "100ml",
    "serum"
  ],
  [
    "listed:b095b1f7ee53d8e57ef09ed4",
    "하멜 3X 비타 오로라 크림",
    "50ml",
    "moisturizer"
  ],
  [
    "listed:f3f5da3aaea1dc9209621635",
    "하멜 3X PDRN 보툴 세라믹 크림",
    "50ml",
    "moisturizer"
  ],
  [
    "listed:595dc656e6fb257548d8614c",
    "하멜 세라 수딩 크림",
    "80ml",
    "moisturizer"
  ],
  [
    "listed:4f0c51bc978513a2ca497bee",
    "하이클 바하 딥 포어 미니마이징 토너",
    "200ml",
    "toner"
  ],
  [
    "listed:cd2da2f493cc78b885d0f5db",
    "하이클 라하 톤앤글로우 소프트닝 세럼",
    "30ml",
    "serum"
  ],
  [
    "listed:dcfcb699c76e820402e22403",
    "하이클 히알판텐틴 모이스처 플럼핑 크림",
    "70ml",
    "moisturizer"
  ],
  [
    "listed:20a1331fcef35a55c22bf2ec",
    "하이클 엑토판토 트리플 베리어 크림",
    "50ml",
    "moisturizer"
  ],
  [
    "listed:96c625bf7838fd859d909d5a",
    "하루하루원더 블랙라이스 히알루로닉 무향 토너",
    "300ml",
    "toner"
  ],
  [
    "listed:eee28abb84d9fb71cbd76963",
    "하루하루원더 블랙라이스 나잇 나잇 레티놀 세럼",
    "20ml",
    "serum"
  ],
  [
    "listed:39c6f2bc1d5e1605ca3160ec",
    "하루하루원더 센텔라 4% TXA 겔 세럼",
    "30ml",
    "serum"
  ],
  [
    "listed:74e549a18120e607972279e4",
    "하루하루원더 블랙라이스 히알루로닉 에센스",
    "50ml",
    "serum"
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
