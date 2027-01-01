import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";

const products = [
  {
    "id": "listed:a5f32c6b4d14502fe3afa2dc",
    "name": "폴라초이스 클리니컬 프로 레티날 트리트먼트",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "1000684563624",
    "listingUrl": "https://www.ssg.com/item/itemView.ssg?itemId=1000684563624",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e793f05f4c62476933f21d8c",
    "name": "폴라초이스 셀룰러유스 롱제비티 세럼",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "1002712372",
    "listingUrl": "https://www.kurly.com/goods/1002712372?collectionCode=beautyfull2",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:8cc4c7938d61b21d416e59b9",
    "name": "폴라초이스 스킨 발란싱 포어-리듀싱 토너",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "toner",
    "volume": "355ml",
    "sourceProductId": "135",
    "listingUrl": "https://www.paulaschoice.co.kr/paulas-choice-skincare/135.html",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e6841b1c0ca65e9e0f8ff017",
    "name": "폴라초이스 클리니컬 1% 레티놀 트리트먼트",
    "brand": "폴라초이스",
    "brandAlias": "Paula's Choice",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "801-8010",
    "listingUrl": "https://www.paulaschoice.co.kr/s/paulaschoice_kr/paulas-choice-skincare/801-8010.html",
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
