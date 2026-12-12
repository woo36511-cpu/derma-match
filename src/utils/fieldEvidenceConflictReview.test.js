import {createHash} from "crypto";
import review from "./fieldEvidenceConflictReview";
import facts from "../data/catalogQualificationEvidence.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import basic from "../data/basicCareRecommendationApprovals.json";
const {reviewFieldConflict}=review;
const id="lookup:fixture:1",now=Date.parse("2026-12-07T07:00:00+09:00");
const formula={name:"Fixture cream",category:"moisturizer",volume:"50ml",sourceUrl:"https://example.com/official",ingredients:["정제수","글리세린"],checkedAt:"2026-12-06"};
const fingerprint=f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const hash=fingerprint(formula);
const identity={lookupId:id,market:"KR",name:formula.name,volume:formula.volume,category:formula.category,reviewed:true,unresolvedConflict:false,basis:"matched_gtin",proofUrl:"https://example.com/proof",proof:"Synthetic identity fixture",formulaHash:hash,observedIngredients:formula.ingredients,formulaProofUrl:"https://example.com/label"};
const base={lookupId:id,formulaHash:hash,field:"texture",value:"light",checkedAt:"2026-12-06",verification:"reviewed",quote:"Fixture description",sourceType:"official_domestic_product_page",sourceUrl:formula.sourceUrl};
const alt={...base,sourceType:"manufacturer_domestic_guide",sourceUrl:"https://example.com/guide",identity,directAccessVerified:true,authorityProofUrl:"https://example.com/authority",authorityProof:"Fixture authority",value:"rich"};
const dated=(claim,sourceUpdatedOn)=>({...claim,sourceUpdatedOn,sourceDateVerified:true,sourceDateProofUrl:claim.sourceUrl,sourceDateQuote:"Synthetic document revision date"});
const run=(claims,field="texture")=>reviewFieldConflict({id,formula,hash,field,claims,now});
test("strong exact source beats a newer weaker description; exact A sources use verified revision dates",()=>{
 const weak={...alt,sourceType:"retailer_product_description"};
 expect(run([dated(base,"2026-11-01"),dated(weak,"2026-12-06")])).toMatchObject({reason:"higher_confidence",selected:{value:"light"},approvalEffect:"none"});
 expect(run([dated(base,"2026-11-01"),dated(alt,"2026-12-06")])).toMatchObject({reason:"newer_verified_revision",selected:{value:"rich"},comparisonCandidate:{value:"rich"}});
 expect(run([dated(alt,"2026-12-06"),dated(base,"2026-11-01")]).selected.value).toBe("rich");
});
test("crawl dates, unverified dates, impossible dates and tied revision dates cannot settle a conflict",()=>{
 expect(run([{...base,checkedAt:"2026-12-05"},alt]).status).toBe("unresolved_source_date_missing");
 expect(run([dated(base,"2026-11-01"),{...dated(alt,"2026-12-06"),sourceDateVerified:false}]).selected).toBeNull();
 expect(run([dated(base,"2026-11-01"),dated(alt,"2026-11-31")]).selected).toBeNull();
 expect(run([dated(base,"2026-11-01"),dated(alt,"2026-12-08")]).selected).toBeNull();
 expect(run([dated(base,"2026-11-01"),{...dated(alt,"2026-12-06"),sourceDateProofUrl:base.sourceUrl}]).selected).toBeNull();
 expect(run([dated(base,"2026-12-06"),dated(alt,"2026-12-06")]).status).toBe("unresolved_equal_revision_date");
});
test("verified source dates use the domestic calendar instead of UTC crawl dates",()=>{
 const previous=dated(base,"2026-12-06");
 const sameKstDay=dated({...alt,checkedAt:"2026-12-06T21:00:00Z"},"2026-12-07");
 expect(run([previous,sameKstDay])).toMatchObject({reason:"newer_verified_revision",selected:{value:"rich"}});
 expect(run([previous,dated({...alt,checkedAt:"2026-12-07"},"2026-12-07")]).selected.value).toBe("rich");
 expect(run([previous,dated({...alt,checkedAt:"2026-12-06T14:59:00Z"},"2026-12-07")]).selected).toBeNull();
 expect(run([previous,dated({...alt,checkedAt:"2026-12-06T20:00:00"},"2026-12-07")]).selected).toBeNull();
});
test("formula conflict, required usage conflict and observation cannot authorize eligibility",()=>{
 expect(run([base,{...alt,identity:{...identity,observedIngredients:["향료"]}}]).status).toBe("identity_or_version_review_required");
 expect(run([base,{...base,identity:{...identity,observedIngredients:["향료"]}}]).status).toBe("identity_or_version_review_required");
 expect(run([base,{...alt,field:"useDirections",value:"Apply",identity:{...identity,observedIngredients:["향료"]}}]).status).toBe("identity_or_version_review_required");
 const a=dated({...base,field:"useDirections",value:"Apply once"},"2026-11-01");
 const b=dated({...alt,field:"useDirections",value:"Apply twice"},"2026-12-06");
 expect(run([a,b],"useDirections")).toMatchObject({status:"required_fact_review_required",comparisonCandidate:null,approvalEffect:"none"});
 const retailer={...alt,sourceType:"retailer_product_description",identity:{...identity,observedIngredients:undefined,formulaHash:undefined}};
 expect(run([retailer])).toMatchObject({comparisonCandidate:null});
 const experience={...alt,field:"finish",sourceType:"public_review_observation"};
 expect(run([experience],"finish")).toMatchObject({selected:null,comparisonCandidate:null});
});
test("actual main catalog audit is read-only and never grants approval",()=>{
 const before=JSON.stringify({formulas,facts,approvals,basic});
 const counts={products:0,fields:0,selected:0,conflicts:0,identityReview:0};
 for(const [lookupId,f] of Object.entries(formulas)){
  counts.products++;
  const row=facts[lookupId];
  if(!row)continue;
  const currentHash=fingerprint(f);
  for(const [field,claim] of Object.entries(row.facts??{})){
   const result=reviewFieldConflict({id:lookupId,formula:f,hash:currentHash,field,now,claims:[{...claim,field,lookupId:row.lookupId,formulaHash:row.formulaHash}]});
   counts.fields++;if(result.selected)counts.selected++;if(result.conflict)counts.conflicts++;if(result.status==="identity_or_version_review_required")counts.identityReview++;
   expect(result.approvalEffect).toBe("none");
  }
 }
 expect(counts.products).toBe(Object.keys(formulas).length);
 expect(counts.fields).toBeGreaterThan(0);
 expect(JSON.stringify({formulas,facts,approvals,basic})).toBe(before);
 console.log("FIELD_CONFLICT_SHADOW_AUDIT",JSON.stringify(counts));
});
