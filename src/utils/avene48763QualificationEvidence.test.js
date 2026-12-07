/** @jest-environment node */
/* global globalThis */
import {createHash} from "crypto";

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
import batch from "../../scripts/qualification/evidence-batches/avene48763-20261207-1850.json";
import supplement from "../../scripts/qualification/supplemental-observations/20261207-1850-banila-skin1004-cosrx.json";
// JSON-only fixture data must be cloned in the Jest realm; V8 deserialize creates
// different-realm prototypes that node:util isDeepStrictEqual rejects.
const nativeClone=globalThis.structuredClone;
beforeAll(()=>{if(!nativeClone)globalThis.structuredClone=value=>JSON.parse(JSON.stringify(value));});
afterAll(()=>{if(!nativeClone)delete globalThis.structuredClone;});

test("exact independently reviewed Avene facial-use evidence does not promote special-care product",()=>{
 const id="lookup:avene:3282770148763";
 const listings=qualificationListings(base,expansion,retail,sources);
 const input={main:evidence,batches:[batch],formulas,listings,fingerprint};
 const snapshot=JSON.stringify({evidence,formulas,approvals});
 expect(fingerprint(formulas[id])).toBe(batch[id].formulaHash);
 expect(createHash("sha256").update("abc").digest("hex")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
 for(const row of supplement.records)expect(fingerprint(formulas[row.lookupId])).toBe(row.formulaHash);
 const merged=mergeEvidence(input);
 expect(merged.added).toEqual([id]);
 expect(mergeEvidence({...input,main:merged.evidence}).added).toEqual([]);
 const before=evaluateBatch({listings,formulas,approvals,evidenceById:evidence,scopeCheck});
 const after=evaluateBatch({listings,formulas,approvals,evidenceById:merged.evidence,scopeCheck});
 expect(after.filter(x=>x.lookupId!==id)).toEqual(before.filter(x=>x.lookupId!==id));
 const row=after.find(x=>x.lookupId===id);
 expect(row.status).toBe("hold");
 expect(row.gaps).not.toContain("facialUse");
 expect(row.gaps).toContain("usage_unconfirmed");
 expect(JSON.stringify({evidence,formulas,approvals})).toBe(snapshot);
 console.log("AVENE_FACE_EVIDENCE_AUDIT "+JSON.stringify({id,gaps:row.gaps,added:merged.added,ready:after.filter(x=>x.status==="ready_for_integration").map(x=>x.lookupId)}));
});
