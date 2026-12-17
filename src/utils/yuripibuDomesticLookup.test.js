import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:e03084c1667ab31b2b32d5b6", "cleanser", "300ml", "85"],
  ["listed:6f51763e793703577259a336", "moisturizer", "210ml", "118"],
])("keeps Yuripibu listing %s searchable and available to saved routines", (id, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(new URL(product.listingUrl).searchParams.get("product_no")).toBe(sourceProductId);
  expect(product.image).toContain("www.yuripibu.com/web/product/big/");
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toMatchObject({ name: product.name, category, volume });
});

test("connects the current Korean Grante cleansing foam formula to the exact search ID", () => {
  const product = getRoutineLookupProduct("listed:77ea9bfb9f41f9efec8b17a0");
  expect(product).toMatchObject({ category: "cleanser", volume: "160ml", sourceProductId: "67", listingOnly: true });
  expect(exactRoutineLookupProducts(product.name, "cleanser")).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["cleanser"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("cleanser", 20).map(candidate => candidate.id)).not.toContain(product.id);
  const formula = readOfficialFormula(null, product);
  expect(formula).toMatchObject({ volume: "160ml", sourceUrl: product.listingUrl });
  expect(formula.ingredients).toEqual(["정제수","글리세린","포타슘코코일글리시네이트","1,2-헥산다이올","데실글루코사이드","녹차수","라벤더꽃수","락토코쿠스발효물","바다포도추출물","병풀추출물","약모밀추출물","락토바실러스발효여과물","쇠비름추출물","에틸헥실글리세린","카프릴릴글라이콜","시트릭애씨드","다이소듐이디티에이"]);
  expect(readOfficialFormula(null, { ...product, volume: "150ml" })).toBeNull();
});

test("preserves the existing Grante cleansing oil search ID", () => {
  expect(getRoutineLookupProduct("listed:427673d07ed6b20266093753")).toMatchObject({ category: "cleanser" });
});
