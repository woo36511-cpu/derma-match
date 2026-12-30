import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct, getSearchableRoutinePhotoAuditEntries, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test("excludes the US CeraVe psoriasis body wash from facial search while restoring its saved ID", () => {
  const id = "lookup:ceraveus:psoriasis-cleanser";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "cleanser", sourceMarket: "US" });
  expect(getAdultFacialScopeIssue(product)).toBe("바디 전용 제품");
  expect(searchRoutineProducts("Psoriasis Cleanser", 30, false, ["cleanser"]).matches.map(row => row.id)).not.toContain(id);
  expect(getSearchableRoutinePhotoAuditEntries().map(row => row.id)).not.toContain(id);
  expect(getRankedProductCandidates("cleanser", 100).map(row => row.id)).not.toContain(id);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))?.id).toBe(id);
});
