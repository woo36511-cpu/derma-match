import retailLookup from "../data/retailRoutineLookup.json";
import listedFormulaSources from "../data/listedFormulaSources.json";
import fs from "fs";
import path from "path";
import { proposeApprovals } from "../../scripts/qualification/proposeApprovals.mjs";
import { fingerprint } from "../../scripts/qualification/evaluate.mjs";
import approvals from "../data/catalogRecommendationApprovals.json";
import basicRegistry from "../data/basicCareRecommendationApprovals.json";
import expansion from "../data/routineLookupExpansion.json";
import baseListings from "../data/routineLookupProducts.json";
import qualificationListings from "./qualificationListings";
import formulas from "../data/verifiedRoutineFormulas.json";
import alternateEvidence from "../data/basicCareAlternateEvidence.json";
import { products } from "../data/products";
import { reviewedSunscreen } from "../data/reviewedSunscreen";
import { qualifyCatalogProducts } from "./catalogQualification";
import { getProductEvidenceStatus } from "./productEvidence";
import { isProductAllowedForContext } from "./productCatalog";
import { buildRecommendationReasons } from "./recommendationExplanation";
import getAdultFacialScopeIssue from "./getAdultFacialScopeIssue";

const listings = qualificationListings(baseListings, expansion, retailLookup, listedFormulaSources);
const occupiedProducts = [...products, reviewedSunscreen];
const eligible = (p, l, f) => {
  const [runtime] = qualifyCatalogProducts([p], l, f);
  return !!runtime && getProductEvidenceStatus(runtime).eligible;
};

test("current source evidence produces an append-only, runtime-eligible proposal", () => {
  const evidencePath = path.resolve("src/data/catalogQualificationEvidence.json");
  const evidenceById = fs.existsSync(evidencePath) ? JSON.parse(fs.readFileSync(evidencePath,"utf8")) : {};
  const before = JSON.stringify(approvals);
  const baseline=proposeApprovals({listings,formulas,approvals,evidenceById,occupiedProducts,scopeCheck:getAdultFacialScopeIssue,eligibleCheck:p=>eligible(p,listings,formulas),basicRecords:basicRegistry.records});
  const previousOrdinary=proposeApprovals({listings,formulas,approvals,evidenceById,alternateEvidenceById:alternateEvidence,occupiedProducts,allowUnknownTexture:false,scopeCheck:getAdultFacialScopeIssue,eligibleCheck:p=>eligible(p,listings,formulas),basicRecords:basicRegistry.records});
  const result = proposeApprovals({listings,formulas,approvals,evidenceById,alternateEvidenceById:alternateEvidence,occupiedProducts,
    scopeCheck:getAdultFacialScopeIssue,eligibleCheck:p=>eligible(p,listings,formulas),basicRecords:basicRegistry.records});
  const summarize=x=>({added:x.added.map(p=>p.lookupId),blocked:x.blocked.length,actionable:x.reviewQueue.length,deferred:x.deferred.length});
  console.log("ALTERNATE_SOURCE_ACTUAL_COMPARISON "+JSON.stringify({before:summarize(baseline),after:summarize(result),records:Object.keys(alternateEvidence).length,reviewedRecords:Object.values(alternateEvidence).filter(x=>x.status==="reviewed").length}));
  console.log("ORDINARY_TARGET_ACTUAL_COMPARISON "+JSON.stringify({before:summarize(previousOrdinary),after:summarize(result),scoped:result.added.filter(p=>p.recommendationScope==="ordinary_target_limited").map(p=>({id:p.lookupId,target:p.reviewedSkinTarget,texture:p.texture}))}));
  console.log('INTERNAL_COMPARISON_APPROVAL_AUDIT '+JSON.stringify({summary:result.internalComparison.summary,ready:result.internalComparison.ready,proposed:result.added.map(p=>p.lookupId),blocked:result.blocked}));
  expect(result.internalComparison.approvalEffect).toBe('none');
  expect(result.approvals.slice(0, approvals.length)).toEqual(approvals);
  expect(JSON.stringify(approvals)).toBe(before);
  const ids = new Set([...occupiedProducts.map(p=>String(p.id)), ...approvals.map(p=>String(p.id))]);
  for(const p of result.added){
    expect(ids.has(String(p.id))).toBe(false);
    ids.add(String(p.id));
    expect(eligible(p,listings,formulas)).toBe(true);
    expect(p.sensitivitySafe).toBe(false);
  }
  expect(new Set(result.reviewQueue.map(x=>x.lookupId)).size).toBe(result.reviewQueue.length);
  expect(result.reviewQueue.every(x=>!result.deferred.some(d=>d.lookupId===x.lookupId))).toBe(true);
  console.log("QUALIFICATION_REVIEW_QUEUE "+JSON.stringify({added:result.added.length,actionable:result.reviewQueue.length,deferred:result.deferred.length,reasons:result.deferred.reduce((a,r)=>{a[r.reason]=(a[r.reason]??0)+1;return a;},{}),next:result.reviewQueue.filter(x=>x.category!=="sunscreen").sort((a,b)=>a.gaps.length-b.gaps.length).slice(0,20)}));
  const output = process.env.QUALIFICATION_PROPOSAL_PATH;
  if(output){
    // Explicit output file outside the checkout. Never overwrite production data.
    const resolved = path.resolve(output);
    const relative = path.relative(process.cwd(),resolved);
    if(!relative.startsWith(".."+path.sep)||path.isAbsolute(relative)) throw Error("Output must be outside checkout");
    fs.writeFileSync(resolved,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
  }
});

test("qualified synthetic candidate gets a new ID only after runtime verification",()=>{
  const lookupId="lookup:fixture:9001";
  const f={name:"가상 보습 세럼",category:"serum",volume:"30ml",sourceUrl:"https://example.com/product/9001",checkedAt:"2026-12-01",ingredients:["정제수","글리세린"]};
  const l={products:[{id:lookupId,name:f.name,brand:"가상",category:f.category,volume:f.volume,officialUrl:f.sourceUrl}]};
  const fact=value=>({value,sourceUrl:f.sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",quote:"Synthetic fixture only",checkedAt:"2026-12-01"});
  const evidenceById={[lookupId]:{lookupId,formulaHash:fingerprint(f),facts:Object.fromEntries(Object.entries({
    facialUse:"face",useDirections:"얼굴에 도포",texture:"medium",tolerabilityReview:"general_use_no_unresolved_signal",role:"hydration",fitBand:"normal_medium"
  }).map(([k,v])=>[k,fact(v)]))}};
  const args={listings:l,formulas:{[lookupId]:f},approvals:[],evidenceById,occupiedProducts:[{id:500}],scopeCheck:getAdultFacialScopeIssue,eligibleCheck:p=>eligible(p,l,{[lookupId]:f})};
  const r=proposeApprovals(args);
  expect(r.added).toHaveLength(1);
  expect(r.added[0].id).toBe(501);
  expect(proposeApprovals({...args,eligibleCheck:()=>false}).added).toHaveLength(0);
  expect(proposeApprovals({...args,occupiedProducts:[{id:500,legacyLookupIds:[lookupId]}]}).added).toHaveLength(0);
  expect(proposeApprovals({...args,approvals:r.approvals}).added).toHaveLength(0);
  expect(proposeApprovals({...args,evidenceById:{}}).added).toHaveLength(0);
});

test("held variants and limited basic care cannot silently become duplicate strict approvals",()=>{
 const lookupId="lookup:fixture:9002",f={name:"가상 크림",category:"moisturizer",volume:"50ml",sourceUrl:"https://example.com/product/9002",checkedAt:"2026-12-01",ingredients:["정제수","글리세린"]};
 const l={products:[{id:lookupId,name:f.name,brand:"가상",category:f.category,volume:f.volume,officialUrl:f.sourceUrl}]};
 const fact=value=>({value,sourceUrl:f.sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",quote:"Synthetic fixture only",checkedAt:"2026-12-01"});
 const evidenceById={[lookupId]:{lookupId,formulaHash:fingerprint(f),facts:Object.fromEntries(Object.entries({facialUse:"face",useDirections:"얼굴에 도포",texture:"medium",tolerabilityReview:"general_use_no_unresolved_signal",role:"hydration",fitBand:"normal_medium"}).map(([k,v])=>[k,fact(v)]))}};
 const args={listings:l,formulas:{[lookupId]:f},approvals:[],evidenceById,occupiedProducts:[],scopeCheck:getAdultFacialScopeIssue,eligibleCheck:p=>eligible(p,l,{[lookupId]:f})};
 expect(proposeApprovals(args).added).toHaveLength(1);
 const hold={id:42,brand:"가상",name:f.name,category:"cream",volume:"100ml",catalogAudit:{status:"recheck_hold"}};
 const blocked=proposeApprovals({...args,occupiedProducts:[hold]});
 expect(blocked.added).toHaveLength(0);
 expect(blocked.deferred[0].reason).toBe("related_version_hold_review");
 expect(proposeApprovals({...args,basicRecords:[{lookupId,status:"reviewed_basic"}]}).added).toHaveLength(0);
 const duplicate=proposeApprovals({...args,evidenceById:{},occupiedProducts:[{...hold,volume:"50ml",catalogAudit:{status:"reviewed"}}]});
 expect(duplicate.reviewQueue).toHaveLength(0);
 expect(duplicate.deferred[0].reason).toBe("existing_catalog_identity");
});

test("target-limited runtime recommendation fails closed outside an explicitly matching healthy context",()=>{
 const id="lookup:fixture:ordinary-target",sourceUrl="https://example.test/ordinary-target",checkedAt=new Date().toISOString();
 const f={name:"가상 보습 크림",volume:"50ml",category:"moisturizer",sourceUrl,checkedAt,ingredients:["정제수","글리세린","스쿠알란"]};
 const listing={id,name:f.name,brand:"가상",volume:f.volume,category:f.category,officialUrl:sourceUrl,sourceMarket:"KR"};
 const fact=(value,quote)=>({value,quote,sourceUrl,checkedAt,sourceType:"official_domestic_product_page",verification:"reviewed"});
 const facts={facialUse:fact("face","얼굴에 사용"),useDirections:fact("얼굴에 펴 바름","얼굴에 펴 바름"),role:fact("hydration","보습"),skinTarget:fact("dry","건성"),routineFormat:fact("leave_on","펴 바름"),precautions:fact("ordinary_use_precautions","이상 반응 시 사용 중단")};
 const l={products:[listing],discontinued:[]},ff={[id]:f};
 const a=proposeApprovals({listings:l,formulas:ff,approvals:[],evidenceById:{[id]:{lookupId:id,formulaHash:fingerprint(f),facts}},occupiedProducts:[],scopeCheck:()=>null,eligibleCheck:p=>eligible(p,l,ff)});
 expect(a.added).toHaveLength(1);
 const [p]=qualifyCatalogProducts(a.added,l,ff);
 expect(p.texture).toBeNull();
 const safe={level:3,isSensitive:false,troubleScore:0,mainConcern:"dehydration",careNeeds:{}};
 expect(isProductAllowedForContext(p,"cream",safe)).toBe(true);
 for(const c of [{...safe,level:8},{...safe,isSensitive:true},{...safe,troubleScore:1},{...safe,mainConcern:"inflammatory_acne"},{...safe,currentFamilies:["retinoid"]},{...safe,careNeeds:{lightTextureNeed:8}},{...safe,level:undefined}]){
  expect(isProductAllowedForContext(p,"cream",c)).toBe(false);
 }
 expect(buildRecommendationReasons(p,safe).some(s=>s.includes("실제 제형·보습감·내약성은 미확인"))).toBe(true);
 expect(buildRecommendationReasons(p,safe).some(s=>s.includes("내부 제형 평가가 가까워요"))).toBe(false);
});
