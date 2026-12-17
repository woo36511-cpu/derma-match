import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  ["listed:e92f7395dddb4cb46319f124", "80ml", "280"],
  ["listed:30d3a0f6b102b42ed5fcf62e", "30ml", "279"],
])("preserves domestic OnGredients search and routine identity for %s", (id, volume, sourceProductId) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "온그리디언츠",
    brandAlias: "ONGREDIENTS",
    category: "moisturizer",
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false,
  });
  const source = new URL(item.listingUrl);
  expect(source.hostname).toBe("www.ongredients.co.kr");
  expect(source.searchParams.get("product_no")).toBe(sourceProductId);
  expect(new URL(item.image).protocol).toBe("https:");
  expect(exactRoutineLookupProducts(item.name, "moisturizer")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["moisturizer"]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("moisturizer", 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});
