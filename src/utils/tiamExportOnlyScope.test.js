import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, searchRoutineProducts, getSearchableRoutinePhotoAuditEntries } from "./routineLookup";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import { getRankedProductCandidates } from "./routineRecommendation";

test("TIAM 195 export-only cream stays out of Korean new search without removing saved identity", () => {
  const id = "lookup:tiam:195";
  const product = getRoutineLookupProduct(id);
  expect(product?.id).toBe(id);
  expect(product.name).toContain("해외전용");
  expect(getAdultFacialScopeIssue(product)).toBe("국내 유통 범위 밖 제품");
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
  expect(getSearchableRoutinePhotoAuditEntries().some(x => x.id === id)).toBe(false);
  expect(searchRoutineProducts(product.name, 30, false, ["moisturizer"]).matches.some(x => x.id === id)).toBe(false);
  expect(getRankedProductCandidates("moisturizer", 100).some(x => x.id === id)).toBe(false);
  for (const domesticId of ["lookup:tiam:194", "lookup:tiam:183", "lookup:tiam:46", "listed:492c8885daa4c9e26d883129"]) {
    const domestic = getRoutineLookupProduct(domesticId);
    expect(domestic?.id).toBe(domesticId);
    expect(getAdultFacialScopeIssue(domestic)).toBeNull();
    expect(getSearchableRoutinePhotoAuditEntries().some(x => x.id === domesticId)).toBe(true);
  }
});
