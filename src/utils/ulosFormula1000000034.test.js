import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const id = "listed:95aa1206c43797bfb25cdf77";

test("publishes the exact domestic UL·OS skin lotion formula without recommendation eligibility", () => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    brand: "우르오스",
    category: "moisturizer",
    volume: "200ml",
    sourceProductId: "1000000034",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(item.name, "moisturizer")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["moisturizer"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cream", 10).map(candidate => candidate.id)).not.toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({
    name: item.name,
    category: "moisturizer",
    volume: "200ml",
    hydrationSignal: false,
  });
  expect(formula.sourceUrl).toBe(item.listingUrl);
  expect(formula.ingredients).toHaveLength(25);

  expect(formula.ingredients.slice(0, 5)).toEqual(["정제수", "에탄올", "펜틸렌글라이콜", "글리세린", "베타인"]);
  expect(readOfficialFormula(null, { ...item, volume: "120ml" })).toBeNull();
});
