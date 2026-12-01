import publishedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { buildRoutineSurveyContext, getCurrentRoutineContext } from "./currentRoutineReview";
import { getRoutineLookupProduct } from "./routineLookup";

test("exact official formulas inform the user's existing routine without assigning a product-fit score", () => {
  const product = getRoutineLookupProduct("lookup:numbuzin:179");
  const saved = publishedFormulas[product.id];
  publishedFormulas[product.id] = {
    name: product.name, category: product.category, volume: product.volume, sourceUrl: product.officialUrl,
    checkedAt: new Date().toISOString(), hydrationSignal: true,
    ingredients: ["정제수", "글리세린", "판테놀", "나이아신아마이드", "알란토인"],
  };
  try {
    const entry = { id: product.id, reaction: "heavy" };
    expect(buildRoutineSurveyContext("yes", [entry]).serum).toMatchObject({
      band: "unknown", reaction: "heavy", listedHumectants: true,
    });
    expect(getCurrentRoutineContext([entry]).currentFamilies).toContain("niacinamide");
    expect(readOfficialFormula(null, { ...product, volume: "100ml" })).toBeNull();
    expect(readOfficialFormula(null, { ...product, officialUrl: "https://example.com/product" })).toBeNull();
  } finally {
    if (saved) publishedFormulas[product.id] = saved;
    else delete publishedFormulas[product.id];
  }
});

test("an exact domestic package or retailer declaration retains distinct provenance", () => {
  const product = getRoutineLookupProduct("lookup:numbuzin:179");
  const saved = publishedFormulas[product.id];
  const formula = {
    name: product.name, category: product.category, volume: product.volume, sourceUrl: product.officialUrl,
    checkedAt: new Date().toISOString(), hydrationSignal: true,
    ingredients: ["정제수", "글리세린", "판테놀", "나이아신아마이드", "알란토인"],
  };
  const disclosure = { sourceType: "official_domestic_package_label", lookupId: product.id, market: "KR",
    issuer: "화장품책임판매업자", versionMatch: "동일 용량의 국내 라벨에 표기된 SKU 대조",
    url: "https://example.com/packaging" };
  try {
    for (const sourceType of ["official_domestic_package_label", "official_domestic_retailer_disclosure"]) {
      publishedFormulas[product.id] = { ...formula, disclosure: { ...disclosure, sourceType } };
      expect(readOfficialFormula(null, product)?.disclosure.sourceType).toBe(sourceType);
    }
    for (const wrong of [{ lookupId: "lookup:other:1" }, { market: "US" }, { sourceType: "third_party_ingredient_database" },
      { versionMatch: "" }, { issuer: "" }, { url: "http://example.com/" }, { url: "https://www.glowpick.com/products/26072/details?tab=ingredients" }]) {
      publishedFormulas[product.id] = { ...formula, disclosure: { ...disclosure, ...wrong } };
      expect(readOfficialFormula(null, product)).toBeNull();
    }
  } finally {
    if (saved) publishedFormulas[product.id] = saved;
    else delete publishedFormulas[product.id];
  }
});
