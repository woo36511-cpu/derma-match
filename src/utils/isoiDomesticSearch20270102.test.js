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
  },
  {
    "id": "listed:7dad7b796897939810c53b02",
    "name": "아이소이 네버드라잉 얼티미트 토닉",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "toner",
    "volume": "120ml",
    "sourceProductId": "1323",
    "listingUrl": "https://www.isoi.co.kr/product/goods_detail?goods_no=1323",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ddd1917b01490bf8cdd98229",
    "name": "아이소이 인텐시브 멀티플 에센스",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "505",
    "listingUrl": "https://www.isoi.co.kr/product/goods_detail?goods_no=505",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:e31ca07032004beb348f2b5d",
    "name": "아이소이 센시티브 안티 더스트 클렌징폼",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "cleanser",
    "volume": "100ml",
    "sourceProductId": "1814",
    "listingUrl": "https://www.isoi.co.kr/product/goods_detail?goods_no=1814",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:fbd34e2c165b47c440d1c758",
    "name": "아이소이 파하 퍼스트 토너 (과즙파하토너)",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "toner",
    "volume": "210ml",
    "sourceProductId": "2672",
    "listingUrl": "https://www.isoi.co.kr/product/goods_detail?goods_no=2672",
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
  for (const level of [1, 5, 10]) expect(getRankedProductCandidates(product.category, level).some((candidate) => candidate.id === product.id)).toBe(false);
});
