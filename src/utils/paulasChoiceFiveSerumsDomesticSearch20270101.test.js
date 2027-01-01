import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";

const products = [
  {
    "id": "listed:5959d428426f3d26798d0f50",
    "name": "폴라초이스 히알루로닉 부스터 앰플",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "15ml",
    "sourceProductId": "786",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/786.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:bff894054092272e3f31643d",
    "name": "폴라초이스 리지스트 트리플-액티브 토탈 리페어 세럼",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "1020-1020",
    "listingUrl": "https://www.paulaschoice.co.kr/s/paulaschoice_kr/paulas-choice-skincare/1020-1020.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:1401a4d508f9030a04fafd96",
    "name": "폴라초이스 C15 슈퍼 부스터 앰플",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "20ml",
    "sourceProductId": "808",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/808.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:aac2800f208166b6302cf806",
    "name": "폴라초이스 오일 부스터 앰플",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "20ml",
    "sourceProductId": "784",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/784.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:f9b8e96c76a1c3374a15ccfb",
    "name": "폴라초이스 클리니컬 다크스팟 리페어 세럼",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "804-8040",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/804-8040.html",
    "listingOnly": true,
    "formulaVerified": false
  }
];
test.each(products)("registers exact domestic full-size Paula's Choice offer $id without approval", (row) => {
  expect(row.id).toBe("listed:" + createHash("sha256").update(row.listingUrl).digest("hex").slice(0, 24));
  const product = getRoutineLookupProduct(row.id);
  expect(product).toMatchObject(row);
  expect(exactRoutineLookupProducts(product.name + " " + row.volume, row.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [row.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1, 5, 10]) expect(getRankedProductCandidates(row.category, level).some(candidate => candidate.id === row.id)).toBe(false);
  expect(JSON.stringify(basicApprovals)).not.toContain(row.id);
  expect(JSON.stringify(generalApprovals)).not.toContain(row.id);
});
