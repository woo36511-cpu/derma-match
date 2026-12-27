import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import retailListings from "../data/retailRoutineLookup.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("preserves the exact Forment domestic search and routine ID with its separately verified formula", () => {
  const id = "listed:3abf6bc434665da1d3be5cd5";
  const sourceUrl = "https://theforment.com/product/detail.html?product_no=113";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name: "포맨트 시그니처 올인원 에센스 모이스처 플러스", category: "moisturizer", volume: "150ml", sourceProductId: "113", listingUrl: sourceUrl, officialUrl: sourceUrl });
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, "moisturizer")).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["moisturizer"]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(retailListings.find(row => row.id === id)).toMatchObject({ listingOnly: true, formulaVerified: false });
  expect(getRankedProductCandidates("moisturizer", 30).map(candidate => candidate.id)).not.toContain(id);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(formulas[id]);
  expect(formula).toMatchObject({ sourceUrl, evidenceUrl: sourceUrl, volume: "150ml" });
  expect(formula.ingredients).toHaveLength(57);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe("4e8565d82ab3a7e8b1bc0d28eb003cdc52ba35f5cbed95cc6414d285a994044a");
});
