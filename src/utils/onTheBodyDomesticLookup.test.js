import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("keeps the domestic On the Body avocado cleanser searchable without granting recommendation eligibility", () => {
  const id = "listed:6016cac5f50c8551bbe50b6b";
  const product = getRoutineLookupProduct(id);

  expect(product).toMatchObject({
    id,
    brand: "온더바디",
    category: "cleanser",
    volume: "200g",
    sourceProductId: "8801051025477",
    listingUrl: "https://lottemartzetta.com/products/OS8801051025477/details",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(product.image).hostname).toBe("lottemartzetta.com");
  expect(exactRoutineLookupProducts(product.name, "cleanser")).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["cleanser"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ["moisturizer"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates("cleanser", 10).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});
