import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test("finds the Aprilskin Pink Aloe cleanser and preserves its search-only routine entry", () => {
  const id = "listed:712b049a69cbe88b498e8345f";
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    category: "cleanser",
    volume: "120g",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(new URL(item.listingUrl).searchParams.get("product_no")).toBe("1304");
  expect(item.image).toBe("https://aprilskin.com/web/product/big/202609/047934ce75abd667af081dd1a3cd01ad.png");
  expect(exactRoutineLookupProducts(item.name, "cleanser")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["serum"]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cleanser", 5).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});
