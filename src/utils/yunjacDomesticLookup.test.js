import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";

const reviewedIngredientCounts = {
  "listed:de22c662367d4a19802cec03": 41,
  "listed:09f6a6c5085db024416b00a7": 32,
  "listed:dc9be3e10b2f411f0b99f907": 20,
  "listed:7446dea5dd126a767000c43a": 34,
  "listed:bb9b215e8ad066b6e6cdfbf3": 24,
  "listed:38bb06ca23b1a33d69323e2d": 46,
  "listed:3e3c5bf109e2db068bb484aa": 34,
  "listed:e7fb63154ec0fc6c78c46f4c": 35
};

test.each([
  ["listed:de22c662367d4a19802cec03","cleanser","120ml","100001350"],
  ["listed:09f6a6c5085db024416b00a7","cleanser","200ml","100001312"],
  ["listed:dc9be3e10b2f411f0b99f907","cleanser","200ml","100001313"],
  ["listed:7446dea5dd126a767000c43a","toner","150ml","100001324"],
  ["listed:bb9b215e8ad066b6e6cdfbf3","serum","30ml","100001379"],
  ["listed:38bb06ca23b1a33d69323e2d","moisturizer","50ml","100001309"],
  ["listed:3e3c5bf109e2db068bb484aa","toner","150ml","100001311"],
  ["listed:e7fb63154ec0fc6c78c46f4c","serum","30ml","100001380"],
])(
  "preserves the YUNJAC search-only identity %s",
  (id, category, volume, sourceProductId) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({
      id,
      brand: "연작",
      category,
      volume,
      sourceProductId,
      listingOnly: true,
      formulaVerified: false,
    });
    expect(new URL(item.listingUrl).origin).toBe("https://www.yunjac.com");
    expect(new URL(item.image).origin).toBe("https://www.yunjac.com");
    expect(new URL(item.listingUrl).pathname).toBe(`/ko/product/view/${sourceProductId}`);
    expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 5).map(candidate => candidate.id)).not.toContain(id);
    const ingredientCount = reviewedIngredientCounts[id] ?? null;
    const formula = readOfficialFormula(null, item);
    expect(formula).toBe(ingredientCount === null ? null : verifiedFormulas[id]);
    expect(formula?.ingredients.length ?? null).toBe(ingredientCount);
    expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
  },
);

test("keeps the existing YUNJAC emulsion ID and shows it under moisturizers", () => {
  const id = "listed:e588170f455f850755ed0036";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name: "연작 카밍 앤 컴포팅 에멀전 125ml", category: "moisturizer" });
  expect(searchRoutineProducts(item.name, 12, false, ["moisturizer"]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["serum"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cream", 5).map(candidate => candidate.id)).not.toContain(id);
});
