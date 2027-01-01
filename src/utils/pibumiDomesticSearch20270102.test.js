import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  {
    "id": "listed:e1bb2bf5e95bfdc7703774ab",
    "name": "피부미 센텔루션 나노시카 카밍 토너패드",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "toner",
    "volume": "170ml",
    "sourceProductId": "181",
    "listingUrl": "https://www.pibumi.com/product/detail.html?product_no=181",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:cef86f6d82570f97da5af713",
    "name": "피부미 센텔루션 나노시카 카밍 토너미스트",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "182",
    "listingUrl": "https://www.pibumi.com/product/%EC%84%BC%ED%85%94%EB%A3%A8%EC%85%98-%EB%82%98%EB%85%B8%EC%8B%9C%EC%B9%B4-%EC%B9%B4%EB%B0%8D-%ED%86%A0%EB%84%88%EB%AF%B8%EC%8A%A4%ED%8A%B8-200ml/182/category/133/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:140eb662d3f503a0e18cd813",
    "name": "피부미 센텔루션 나노시카 아크네 카밍 폼클렌저",
    "brand": "피부미",
    "brandAlias": "pibumi",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "172",
    "listingUrl": "https://www.pibumi.com/product/detail.html?product_no=172",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(products)("registers the exact domestic PIBUMI product $sourceProductId for search", (expected) => {
  expect(expected.id).toBe("listed:" + createHash("sha256").update(expected.listingUrl).digest("hex").slice(0, 24));
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject(expected);
  expect(exactRoutineLookupProducts(product.name + " " + product.volume, product.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [product.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1, 5, 10]) expect(getRankedProductCandidates(product.category, level).some((candidate) => candidate.id === product.id)).toBe(false);
});
