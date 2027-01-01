import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";

const cases = [
  {
    "id": "listed:ac43649337ab789c0022e384",
    "name": "피캄 액티브 레티노이드 3000 페이드 크림",
    "brand": "피캄",
    "brandAlias": "P.CALM",
    "category": "moisturizer",
    "volume": "20g",
    "sourceProductId": "1498",
    "listingUrl": "https://www.pcalm.co.kr/product/%EC%95%BD%EA%B5%AD-%EC%9E%85%EC%A0%90-%ED%94%BC%EC%BA%84-%EC%95%A1%ED%8B%B0%EB%B8%8C-%EB%A0%88%ED%8B%B0%EB%85%B8%EC%9D%B4%EB%93%9C-3000-%ED%8E%98%EC%9D%B4%EB%93%9C-%ED%81%AC%EB%A6%BC/1498/category/210/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:77230f87b4c9fcca15bc0b660",
    "name": "피캄 액티브 PDRN 50000 리쥬비네이팅 크림",
    "brand": "피캄",
    "brandAlias": "P.CALM",
    "category": "moisturizer",
    "volume": "20g",
    "sourceProductId": "1501",
    "listingUrl": "https://m.pcalm.co.kr/product/detail.html?product_no=1501",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(cases)("exact domestic P.CALM $sourceProductId is searchable but not formula or recommendation approved", (expected) => {
  const id = "listed:" + createHash("sha256").update(expected.listingUrl).digest("hex").slice(0,24);
  expect(id).toBe(expected.id);
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject(expected);
  expect(exactRoutineLookupProducts(product.name + " 20g", "moisturizer")).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, ["moisturizer"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1,5,10]) expect(getRankedProductCandidates("moisturizer",level).some(candidate => candidate.id === id)).toBe(false);
});
