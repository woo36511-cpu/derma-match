import { createHash } from "crypto";
import { getRoutineLookupProduct, exactRoutineLookupProducts, searchRoutineProducts } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRankedProductCandidates } from "./routineRecommendation";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";

const rows = [
  {
    "id": "listed:4b6293e96b4f54f1af97f3c0",
    "name": "프란츠 EGF 인텐시브 볼륨 앰플",
    "brand": "프란츠",
    "brandAlias": "FRANZ",
    "category": "serum",
    "volume": "1ml",
    "sourceProductId": "854",
    "listingUrl": "https://franzskincare.com/product/egf-%EC%9D%B8%ED%85%90%EC%8B%9C%EB%B8%8C-%EB%B3%BC%EB%A5%A8-%EC%95%B0%ED%94%8C/854/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:47f1cb530aa6ab7f3bbb3a24",
    "name": "퓨어그램 콜라겐 니들 부스터샷 100앰플",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "20ml",
    "sourceProductId": "67",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%8B%88%EB%93%A4-%EB%B6%80%EC%8A%A4%ED%84%B0%EC%83%B7-100%EC%95%B0%ED%94%8C/67/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3c0e3da1644cc96309db7332",
    "name": "퓨어그램 콜라겐 니들 부스터샷 300앰플",
    "brand": "퓨어그램",
    "brandAlias": "PUREGRAM",
    "category": "serum",
    "volume": "20ml",
    "sourceProductId": "66",
    "listingUrl": "https://puregram.com/product/%ED%93%A8%EC%96%B4%EA%B7%B8%EB%9E%A8-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%8B%88%EB%93%A4-%EB%B6%80%EC%8A%A4%ED%84%B0%EC%83%B7-300%EC%95%B0%ED%94%8C/66/",
    "listingOnly": true,
    "formulaVerified": false
  }
];
test.each(rows)("registers exact domestic search-only SKU $sourceProductId with no recommendation approval", (row) => {
  expect(row.id).toBe("listed:" + createHash("sha256").update(row.listingUrl).digest("hex").slice(0,24));
  const product = getRoutineLookupProduct(row.id);
  expect(product).toMatchObject(row);
  expect(exactRoutineLookupProducts(product.name + " " + row.volume, row.category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [row.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  for (const level of [1,5,10]) expect(getRankedProductCandidates(row.category,level).some(candidate => candidate.id === row.id)).toBe(false);
  expect(JSON.stringify(basicApprovals)).not.toContain(row.id);
  expect(JSON.stringify(generalApprovals)).not.toContain(row.id);
});

test("keeps the separate Franz 50ml and Puregram Origin products", () => {
  for (const id of ["listed:d93fede3883571efdbac4889", "listed:55e830760b8d3bcfb4f9a36b", "listed:6df67daa00bd974640a2ac58"]) expect(getRoutineLookupProduct(id)).not.toBeNull();
});
