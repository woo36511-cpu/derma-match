import retailLookup from "../data/retailRoutineLookup.json";
import listedFormulaSources from "../data/listedFormulaSources.json";
import fs from "fs";
import path from "path";
import { proposeApprovals } from "../../scripts/qualification/proposeApprovals.mjs";
import { fingerprint } from "../../scripts/qualification/evaluate.mjs";
import approvals from "../data/catalogRecommendationApprovals.json";
import expansion from "../data/routineLookupExpansion.json";
import baseListings from "../data/routineLookupProducts.json";
import qualificationListings from "./qualificationListings";
import formulas from "../data/verifiedRoutineFormulas.json";
import { products } from "../data/products";
import { reviewedSunscreen } from "../data/reviewedSunscreen";
import { qualifyCatalogProducts } from "./catalogQualification";
import { getProductEvidenceStatus } from "./productEvidence";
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
  const result = proposeApprovals({listings,formulas,approvals,evidenceById,occupiedProducts,
    scopeCheck:getAdultFacialScopeIssue,eligibleCheck:p=>eligible(p,listings,formulas)});
  expect(result.approvals.slice(0, approvals.length)).toEqual(approvals);
  expect(JSON.stringify(approvals)).toBe(before);
  const ids = new Set([...occupiedProducts.map(p=>String(p.id)), ...approvals.map(p=>String(p.id))]);
  for(const p of result.added){
    expect(ids.has(String(p.id))).toBe(false);
    ids.add(String(p.id));
    expect(eligible(p,listings,formulas)).toBe(true);
    expect(p.sensitivitySafe).toBe(false);
  }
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
