import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  {
    "id": "listed:b9e5196368671cb7224620c1",
    "name": "아이소이 히알눈꽃딸기 수분탄력 젤리 크림",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "moisturizer",
    "volume": "60ml",
    "sourceProductId": "6592",
    "listingUrl": "https://www.isoi.co.kr/product/goods_detail?goods_no=6592",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:648dac299b46d4f7fad565b5",
    "name": "아이소이 마데카 리파이닝 캡슐 크림 (요철매끈 결크림)",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "moisturizer",
    "volume": "70ml",
    "sourceProductId": "6731",
    "listingUrl": "https://www.isoi.co.kr/product/goods_detail?goods_no=6731",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:d2428a59867caa9eb7570762",
    "name": "아이소이 마데카 리파이닝 듀얼 미스트 (요철매끈 결미스트)",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "toner",
    "volume": "120g",
    "sourceProductId": "6732",
    "listingUrl": "https://www.isoi.co.kr/product/goods_detail?goods_no=6732",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(products)("registers the exact domestic ISOI product $sourceProductId for search", (expected) => {
  expect(expected.id).toBe("listed:" + createHash("sha256").update(expected.listingUrl).digest("hex").slice(0, 24));
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject(expected);
  expect(exactRoutineLookupProducts(product.name + " " + product.volume, product.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [product.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(product.category, 5).some((candidate) => candidate.id === product.id)).toBe(false);
});
