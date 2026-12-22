import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct } from "./routineLookup";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";

test("keeps the domestic KOY 35g facial powder wash on its exact search ID", () => {
  const id = "listed:b821c9bdac02d74a1d2f7bc6";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "cleanser", volume: "35g", listingUrl: "https://koybeauty.kr/product/%EC%86%94%EB%A6%AC%EB%93%9C-%EB%A7%88%EC%9D%B4%ED%81%AC%EB%A1%9C-%ED%8C%8C%EC%9A%B0%EB%8D%94%EC%9B%8C%EC%8B%9C/469/category/43/display/1/" });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(formulas[id]);
  expect(formula.ingredients).toHaveLength(18);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("be44976d81da5af9a062b60364e4a2ea1e5236d2ceec186f9474cc1dd21d6181");
  expect(getRankedProductCandidates("cleanser", 30).map(candidate => candidate.id)).not.toContain(id);
});
