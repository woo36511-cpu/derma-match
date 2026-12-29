import {getCanonicalRoutineProductId,getRoutineLookupProduct,getSearchableCleanserEntries,getExcludedCleanserBalmAuditEntries,exactRoutineLookupProducts} from "./routineLookup";
import {getCurrentRoutineProduct,makeCurrentRoutineEntry} from "./currentRoutineReview";
import {classifyCleanser} from "./cleanserTaxonomy";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";
import {getRankedProductCandidates} from "./routineRecommendation";
import approvals from "../data/catalogRecommendationApprovals.json";

test("exact Sebium Hydra 1463 balm is excluded, not deleted or reapproved",()=>{
  const id="lookup:bioderma:1463", p=getRoutineLookupProduct(id);
  expect(p).toBeDefined();
  expect(p.name).toContain("세비엄 하이드라 클렌저");
  expect(p.volume).toBe("200ml");
  expect(p.id).toBe(getCanonicalRoutineProductId(id));
  expect(getAdultFacialScopeIssue(p)).toBe("클렌징밤 제외 범위");
  expect(classifyCleanser(p)).toEqual({subCategory:"excluded_balm",classificationBasis:"scope_exclusion"});
  expect(getSearchableCleanserEntries().some(x=>x.id===p.id)).toBe(false);
  expect(getExcludedCleanserBalmAuditEntries().some(x=>x.id===p.id)).toBe(true);
  expect(exactRoutineLookupProducts(p.name,"cleanser").some(x=>x.id===p.id)).toBe(false);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(p))?.id).toBe(p.id);
  expect(approvals.find(x=>x.lookupId===id)).toMatchObject({id:110,catalogAudit:{status:"recheck_hold"}});
  expect(getRankedProductCandidates("cleanser",5).some(x=>x.id===p.id||x.id===110)).toBe(false);
  expect(getAdultFacialScopeIssue({id:"lookup:bioderma:other",name:"세비엄 하이드라 클렌저",category:"cleanser"})).toBeNull();
});
