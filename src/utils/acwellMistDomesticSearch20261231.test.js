import publishedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const id = "listed:3ef28fb1bbab70b506c6b18c";
const name = "아크웰 감초수 pH 밸런싱 에센스 미스트";

test("finds the exact domestic ACWELL 100ml face mist and restores its own routine ID", () => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, brand: "아크웰", category: "toner", volume: "100ml", sourceProductId: "49", listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(name + " 100ml", "toner")).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-31T06:47:40Z"))).toEqual(publishedFormulas[id]);
  expect(getRankedProductCandidates("toner", 30).map(candidate => candidate.id)).not.toContain(id);
  expect(getRoutineLookupProduct("listed:694a861abb1301716ba7daaa").id).toBe("listed:694a861abb1301716ba7daaa");
  expect(getRoutineLookupProduct("listed:cc81c5d1bb9a16d49a8d57a7").id).toBe("listed:cc81c5d1bb9a16d49a8d57a7");
});
