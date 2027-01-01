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
  }
];
test.each(products)("registers exact domestic full-size Paula's Choice serum $id without approval", (row) => {
  expect(row.id).toBe("listed:" + createHash("sha256").update(row.listingUrl).digest("hex").slice(0, 24));
  const product = getRoutineLookupProduct(row.id);
  expect(product).toMatchObject(row);
  expect(exactRoutineLookupProducts(product.name + " 30ml", "serum")).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, ["serum"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1, 5, 10]) expect(getRankedProductCandidates("serum", level).some(candidate => candidate.id === row.id)).toBe(false);
  expect(JSON.stringify(basicApprovals)).not.toContain(row.id);
  expect(JSON.stringify(generalApprovals)).not.toContain(row.id);
});
