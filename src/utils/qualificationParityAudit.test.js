import { products } from "../data/products";
import { getProductEvidenceStatus, PRODUCT_CARE_AXES } from "./productEvidence";
import registry from "../data/basicCareRecommendationApprovals.json";
// Read-only census. A legacy numeric profile is not proof of a measured attribute.
test("audit every eligible legacy and limited basic-care record without changing approval or score",()=>{
 const eligible=products.filter(p=>getProductEvidenceStatus(p).eligible);
 const rows=eligible.map(p=>({id:p.id,name:p.name,scope:p.recommendationScope??"routine",category:p.category,
  internalScore:p.hydrationLevel??null,formulaHashRecorded:!!p.catalogAudit?.formulaHash,
  structuredBasisRecorded:!!p.catalogAudit?.assessmentBasis,
  clinicalFormulaMatch:p.clinicalEvidence?.studyFormulaMatchVerified===true,
  clinicalEfficacyValidated:getProductEvidenceStatus(p).clinicalEfficacyValidated,
  axes:PRODUCT_CARE_AXES.map(k=>p.careProfile[k]),
  remainingGaps:p.catalogAudit?.remainingGaps??[]}));
 expect(new Set(rows.map(r=>String(r.id))).size).toBe(rows.length);
 expect(rows.every(r=>r.clinicalEfficacyValidated===false)).toBe(true);
 const limited=registry.records.filter(r=>r.status==="reviewed_basic").map(r=>({id:r.lookupId,name:r.name,scope:r.scope,formulaHashRecorded:!!r.formulaHash,hydrationLevel:r.hydrationLevel,tolerability:r.tolerability}));
 expect(limited.every(r=>r.hydrationLevel===null&&r.tolerability==="unconfirmed")).toBe(true);
 console.log("QUALIFICATION_PARITY_AUDIT "+JSON.stringify({eligible:rows.length,limited:limited.length,rows,limitedRecords:limited}));
});
