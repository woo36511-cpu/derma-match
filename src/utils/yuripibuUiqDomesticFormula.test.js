import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

function ingredientHash(ingredients) {
  const serialized = JSON.stringify(ingredients);
  let hash = 2166136261;
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

test.each([
  [
    "listed:e03084c1667ab31b2b32d5b6",
    "유리피부",
    "cleanser",
    "300ml",
    "85",
    19,
    88109573,
    "https://www.yuripibu.com/product/detail.html?product_no=85",
  ],
  [
    "listed:6f51763e793703577259a336",
    "유리피부",
    "moisturizer",
    "210ml",
    "118",
    22,
    669652627,
    "https://www.yuripibu.com/product/2ea-%EB%9D%BC%EC%9D%B4%EC%8A%A4-%ED%81%AC%EB%A6%AC%EB%AF%B8-%EC%88%98%EB%B6%84-%EB%A1%9C%EC%85%98-210ml/119/category/92/display/1/",
  ],
  [
    "listed:d21eb8d8b6b46cc9deaffa0c",
    "유이크",
    "serum",
    "30ml",
    "834",
    38,
    2545625844,
    "https://theuiq.com/product/detail.html?cate_no=272&display_group=1&product_no=834",
  ],
])(
  "publishes the exact domestic formula for %s without changing recommendation eligibility",
  (id, brand, category, volume, sourceProductId, count, hash, sourceUrl) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({
      id,
      brand,
      category,
      volume,
      sourceProductId,
      listingOnly: true,
      formulaVerified: false,
    });
    expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
    expect(searchRoutineProducts(item.name, 20, false, [category]).matches).toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    const recommendationCategory = category === "moisturizer" ? "cream" : category;
    expect(getRankedProductCandidates(recommendationCategory, 20).map(candidate => candidate.id)).not.toContain(id);

    const formula = readOfficialFormula(null, item);
    expect(formula).toBe(verifiedFormulas[id]);
    expect(formula).toMatchObject({ name: item.name, category, volume, sourceUrl });
    expect(formula.ingredients).toHaveLength(count);
    expect(ingredientHash(formula.ingredients)).toBe(hash);
    expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
  },
);
