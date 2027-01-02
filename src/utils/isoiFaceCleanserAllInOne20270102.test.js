import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  {
    "id": "listed:18ecb42b946ea30324525f52",
    "name": "아이소이 브라이트닝 클렌징 오일",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "4524959238",
    "listingUrl": "https://item.gmarket.co.kr/Item?goodsCode=4524959238",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ca42ef88c5021f917c1c0fb7",
    "name": "아이소이 모이스춰 닥터 클렌징 밀크",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "129565",
    "listingUrl": "https://www.oasis.co.kr/product/detail/129565",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3042b3b7498384a7848147f6",
    "name": "아이소이 포 맨 모이스춰 닥터 올인원 (보습올인원)",
    "brand": "아이소이",
    "brandAlias": "ISOI",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "1000279383285",
    "listingUrl": "https://www.ssg.com/item/itemView.ssg?itemId=1000279383285",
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

test("ISOI official all-in-one is found through the existing all-in-one search", () => {
  const product = getRoutineLookupProduct(products[2].id);
  expect(product.allInOne).toBe(true);
  expect(searchRoutineProducts("올인원", 100, false, ["moisturizer"]).matches).toContain(product);
});
