import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test("finds the APLB azelaic peptide face cream and preserves its search-only routine entry", () => {
  const id = "listed:5d50421518bc543b45b1ede3";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "에이피엘비",
    category: "moisturizer",
    volume: "55ml",
    sourceProductId: "263",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(item.listingUrl).pathname).toContain("/263/");
  expect(item.image).toBe("https://aplb.co.kr/web/product/small/202509/57dc48b4b83b441504baaa159ebe7270.jpg");
  expect(exactRoutineLookupProducts(item.name, "moisturizer")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["moisturizer"]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["serum"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("moisturizer", 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});
