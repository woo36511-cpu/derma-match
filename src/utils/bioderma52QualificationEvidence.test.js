/** @jest-environment node */
/* global globalThis */
import {evaluateBatch,fingerprint} from "../../scripts/qualification/evaluate.mjs";
import {mergeEvidence} from "../../scripts/qualification/mergeEvidence.mjs";
import {qualificationListings} from "../../scripts/qualification/qualificationListings.mjs";
import scopeCheck from "./getAdultFacialScopeIssue";
import base from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retail from "../data/retailRoutineLookup.json";
import sources from "../data/listedFormulaSources.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import evidence from "../data/catalogQualificationEvidence.json";
import batch from "../../scripts/qualification/evidence-batches/bioderma52-role-20261207-2150.json";

const nativeClone=globalThis.structuredClone;
beforeAll(()=>{globalThis.structuredClone=value=>JSON.parse(JSON.stringify(value));});
afterAll(()=>{if(nativeClone)globalThis.structuredClone=nativeClone;else delete globalThis.structuredClone;});

test("Hydrabio 40ml adds hydration role alone, preserves all previous data and ingredient caution",()=>{
 const id="lookup:bioderma:52";
 const listings=qualificationListings(base,expansion,retail,sources);
 expect(formulas[id].volume).toBe("40ml");
 expect(fingerprint(formulas[id])).toBe(batch[id].formulaHash);
 expect(Object.keys(batch[id].facts)).toEqual(["role"]);
 const input={main:evidence,batches:[batch],formulas,listings,fingerprint};
 const snapshot=JSON.stringify({evidence,formulas,approvals});
 const merged=mergeEvidence(input);
 expect(merged.added).toEqual([]);
 expect(merged.updated).toEqual([id]);
 expect(merged.addedFacts).toEqual([{id,field:"role"}]);
 expect(merged.evidence[id].observations).toEqual(evidence[id].observations);
 expect(merged.evidence[id].facts).toEqual({...evidence[id].facts,...batch[id].facts});
 expect(mergeEvidence({...input,main:merged.evidence}).updated).toEqual([]);
 const before=evaluateBatch({listings,formulas,approvals,evidenceById:evidence,scopeCheck});
 const after=evaluateBatch({listings,formulas,approvals,evidenceById:merged.evidence,scopeCheck});
 expect(after.filter(x=>x.lookupId!==id)).toEqual(before.filter(x=>x.lookupId!==id));
 const row=after.find(x=>x.lookupId===id);
 expect(row.status).toBe("hold");
 expect(row.gaps).not.toContain("official_basic_role_unconfirmed");
 expect(row.gaps).toContain("ingredient_caution_review");
 expect(row.gaps).toContain("tolerability_review_incomplete");
 expect(JSON.stringify({evidence,formulas,approvals})).toBe(snapshot);
 console.log("HYDRABIO_ROLE_AUDIT "+JSON.stringify({id,gaps:row.gaps,addedFacts:merged.addedFacts,ready:after.filter(x=>x.status==="ready_for_integration").map(x=>x.lookupId)}));
});
