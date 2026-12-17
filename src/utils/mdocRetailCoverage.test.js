import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:e841a7725722cec378a86f78", "cleanser", "150g", "1", 28],
  ["listed:82b94c90d0d1ab0ebb4d377a", "cleanser", "300ml", "2173815", 37],
  ["listed:4937b1af2b4fc989d733944c", "serum", "100ml", "8", null],
  ["listed:8ecacb528b7f5c153590a7c1", "moisturizer", "50g", "2174785", 54],
])(
  "preserves the MdoC search-only identity %s",
  (id, category, volume, sourceProductId, ingredientCount) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({ id, brand: "엠도씨", category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
    expect(new URL(item.listingUrl).searchParams.get("branduid")).toBe(sourceProductId);
    expect(new URL(item.image).origin).toBe("https://www.mdockorea.com");
    expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(getRankedProductCandidates(category, 5).map(candidate => candidate.id)).not.toContain(id);
    const formula = readOfficialFormula(null, item);
    expect(formula).toBe(ingredientCount === null ? null : verifiedFormulas[id]);
    expect(formula?.ingredients.length ?? null).toBe(ingredientCount);
  },
);


test("keeps the existing MdoC whitening tone-up cream ID while correcting its official category", () => {
  const id = "listed:020ea8941a071e9b9b7804b7";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "엠도씨",
    category: "moisturizer",
    sourceProductId: "95",
  });
  expect(searchRoutineProducts("엠도씨 화이트닝 톤업 크림", 12, false, ["moisturizer"]).matches).toContain(item);
  expect(searchRoutineProducts("엠도씨 화이트닝 톤업 크림", 12, false, ["serum"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("moisturizer", 5).map(candidate => candidate.id)).not.toContain(id);
});
