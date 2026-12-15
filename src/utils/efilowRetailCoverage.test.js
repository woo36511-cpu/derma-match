import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test("finds the Efilow glazed maskpack cream and preserves its search-only routine entry", () => {
  const id = "listed:d1ffa9dc09eb9d9e9cc99389";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "에필로우",
    category: "moisturizer",
    volume: "50ml",
    sourceProductId: "163",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(item.listingUrl).pathname).toContain("/163/");
  expect(item.image).toBe("https://efilow.com/web/product/small/202610/3e784b374d909b8cf08b1c2781c139e5.png");
  expect(exactRoutineLookupProducts(item.name, "moisturizer")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["moisturizer"]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["serum"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("moisturizer", 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});
