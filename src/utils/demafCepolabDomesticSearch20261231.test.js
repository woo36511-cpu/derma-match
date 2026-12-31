import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const newListings = [
  { id: "listed:e0ac3fb7e68ba8589f431f68", name: "디마프 퍼스트 세럼 만능기초 라이트", sourceProductId: "10241" },
  { id: "listed:f10fff5b2a58d1c4894bfbbf", name: "세포랩 바이오제닉 에센스 90%", sourceProductId: "38" },
];

test.each(newListings)("finds and restores the official 155ml SKU for $name", ({ id, name, sourceProductId }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, name, volume: "155ml", sourceProductId, category: "serum", listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(name + " 155ml", "serum")).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates("serum", 30).map(candidate => candidate.id)).not.toContain(id);
});

test("preserves the related serum identities and Demaf Light alias", () => {
  expect(exactRoutineLookupProducts("디마프 히어로 마이 퍼스트 세럼 라이트", "serum")).toContain(getRoutineLookupProduct(newListings[0].id));
  expect(getRoutineLookupProduct("listed:363a4cda85508faa47b25177").id).toBe("listed:363a4cda85508faa47b25177");
  expect(getRoutineLookupProduct("listed:f5ea8da383c97c6c9c738d65").id).toBe("listed:f5ea8da383c97c6c9c738d65");
  expect(getRoutineLookupProduct("listed:f8ede079981892564de63616").id).toBe("listed:f8ede079981892564de63616");
});
