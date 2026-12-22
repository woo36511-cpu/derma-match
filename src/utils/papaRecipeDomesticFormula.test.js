import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewedFormulas = [
  {
    "id": "listed:7731c78578ddfa83e32f0a1e",
    "officialId": "lookup:paparecipe:1117",
    "name": "파파레서피 노블 랏 리프팅 앰플",
    "category": "serum",
    "volume": "30ml",
    "sku": "1117",
    "listingUrl": "https://paparecipe.com/product/%EB%85%B8%EB%B8%94-%EB%9E%8F-%EB%A6%AC%ED%94%84%ED%8C%85-%EC%95%B0%ED%94%8C-30ml/1117/category/292/display/1/",
    "sourceUrl": "https://www.paparecipe.com/product/%EB%85%B8%EB%B8%94-%EB%9E%8F-%EB%A6%AC%ED%94%84%ED%8C%85-%EC%95%B0%ED%94%8C-30ml/1117/",
    "evidenceUrl": "https://paparecipe.com/product/%EB%85%B8%EB%B8%94-%EB%9E%8F-%EB%A6%AC%ED%94%84%ED%8C%85-%EC%95%B0%ED%94%8C-30ml/1117/category/292/display/1/",
    "count": 34,
    "hash": "890911dbeae286eb3e4daf9ea8cb84de37e6c67c22ebe8a26c42a406f89e8a3f"
  },
  {
    "id": "listed:3ef3fb9090c48e210873e669",
    "officialId": "lookup:paparecipe:1916",
    "name": "파파레서피 봄비 허니 딥 모이스트 휩 효소 파우더 클렌저",
    "category": "cleanser",
    "volume": "50g",
    "sku": "1916",
    "listingUrl": "https://paparecipe.com/product/%EB%B4%84%EB%B9%84-%ED%97%88%EB%8B%88-%EB%94%A5-%EB%AA%A8%EC%9D%B4%EC%8A%A4%ED%8A%B8-%ED%9C%A9-%ED%9A%A8%EC%86%8C-%ED%8C%8C%EC%9A%B0%EB%8D%94-%ED%81%B4%EB%A0%8C%EC%A0%80-50g/1916/category/282/display/1/",
    "sourceUrl": "https://www.paparecipe.com/product/%EB%B4%84%EB%B9%84-%ED%97%88%EB%8B%88-%EB%94%A5-%EB%AA%A8%EC%9D%B4%EC%8A%A4%ED%8A%B8-%ED%9C%A9-%ED%9A%A8%EC%86%8C-%ED%8C%8C%EC%9A%B0%EB%8D%94-%ED%81%B4%EB%A0%8C%EC%A0%80-50g/1916/",
    "evidenceUrl": "https://paparecipe.com/product/%EB%B4%84%EB%B9%84-%ED%97%88%EB%8B%88-%EB%94%A5-%EB%AA%A8%EC%9D%B4%EC%8A%A4%ED%8A%B8-%ED%9C%A9-%ED%9A%A8%EC%86%8C-%ED%8C%8C%EC%9A%B0%EB%8D%94-%ED%81%B4%EB%A0%8C%EC%A0%80-50g/1916/category/288/display/1/",
    "count": 45,
    "hash": "2fbc34442b00b9d9bcaa5218e840fa398ce6667157f3c057b34cbf8a4058c963"
  }
];

test.each(reviewedFormulas)("preserves searchable routine identity and exact formula for Papa Recipe SKU $sku", listing => {
  const { id, officialId, name, category, volume, sku, listingUrl, sourceUrl, evidenceUrl, count, hash } = listing;
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, category, volume, sourceProductId: sku, listingUrl, officialUrl: sourceUrl, listingOnly: true });
  expect(getRoutineLookupProduct(officialId)).toBe(product);
  const query = name + " " + volume;
  expect(exactRoutineLookupProducts(query, category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product, Date.parse(formulas[officialId].checkedAt));
  expect(formulas[id]).toBeUndefined();
  expect(formula).toBe(formulas[officialId]);
  expect(formula).toMatchObject({ sourceUrl, evidenceUrl, volume });
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(hash);
  const rankedIds = getRankedProductCandidates(category, 30).map(candidate => candidate.id);
  expect(rankedIds).not.toContain(id);
  expect(rankedIds).not.toContain(officialId);
});
