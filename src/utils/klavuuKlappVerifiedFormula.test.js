import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "id": "listed:b6f3ff402f3e43da014f3839",
    "volume": "140ml",
    "category": "toner",
    "listingUrl": "https://klavuu.com/product/%ED%99%94%EC%9D%B4%ED%8A%B8-%ED%8E%84%EC%84%B8%EC%9D%B4%EC%85%98-%EB%A6%AC%EB%B0%94%EC%9D%B4%ED%83%88%EB%9D%BC%EC%9D%B4%EC%A7%95-%ED%8E%84-%ED%8A%B8%EB%A6%AC%ED%8A%B8%EB%A8%BC%ED%8A%B8-%ED%86%A0%EB%84%88-140ml/889/category/438/display/1/",
    "count": 33,
    "hash": "2fe40e83494974607e2dd260333fb42ec5446b72802ae7be3fc133b1e8aa19bd"
  },
  {
    "id": "listed:2d9e6ae558a2838baac9a014",
    "volume": "250ml",
    "category": "cleanser",
    "listingUrl": "https://klappkorea.com/product/%ED%81%B4%EB%9E%8D-%ED%81%B4%EB%A6%B0%EC%95%A1%ED%8B%B0%EB%B8%8C-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%A1%9C%EC%85%98-250ml/129/category/80/display/1/",
    "count": 18,
    "hash": "409a33e3e4bab9b2244ee4dbfb1044e3d7574d2b9c69a7f89a79afcbf88e9d56"
  },
  {
    "id": "listed:5b6ec1f79a0bfefcede8c27c",
    "volume": "30ml",
    "category": "serum",
    "listingUrl": "https://klappkorea.com/product/%ED%81%B4%EB%9E%8D-a-%ED%81%B4%EB%9E%98%EC%8B%9D-%EB%A6%AC%EB%B0%94%EC%9D%B4%ED%83%88-%EC%84%B8%EB%9F%BC-30ml/121/category/61/display/1/",
    "count": 31,
    "hash": "152b5fc533c656f995f7ca63db43916a0cf937f523f387134197751f992bfc5f"
  },
  {
    "id": "listed:3367a49912f1ef037fc9fbf8",
    "volume": "50ml",
    "category": "moisturizer",
    "listingUrl": "https://klappkorea.com/product/%ED%81%B4%EB%9E%8D-a-%ED%81%B4%EB%9E%98%EC%8B%9D-%ED%81%AC%EB%A6%BC-50ml/122/category/61/display/1/",
    "count": 55,
    "hash": "9410da12fa9c0ca9663fb52ed50867055e233c658a8d38cce40c6c13e645fdca"
  }
];

test.each(rows)("preserves the exact Korean KLAVUU/KLAPP disclosure and search identity for $id", ({id,volume,category,listingUrl,count,hash}) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,volume,category,listingUrl});
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(formulas[id]);
  expect(formula.evidenceUrl).toBe(listingUrl);
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(hash);
  expect(getRankedProductCandidates(category,30).map(candidate=>candidate.id)).not.toContain(id);
});
