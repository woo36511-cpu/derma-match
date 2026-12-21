import approvals from "../data/catalogRecommendationApprovals.json";
import listings from "../data/routineLookupExpansion.json";
import baseListings from "../data/routineLookupProducts.json";
import qualificationListings from "./qualificationListings";
import { getRoutineLookupProduct } from "./routineLookup";
import formulas from "../data/verifiedRoutineFormulas.json";
import { qualifyCatalogProducts } from "./catalogQualification";
import { getRankedProductCandidates } from "./routineRecommendation";
import { applyRequestedRoutine } from "./requestedRoutine";
import { products } from "../data/products";
import { reviewedSunscreen } from "../data/reviewedSunscreen";
import { getProductEvidenceStatus } from "./productEvidence";
import { isProductAvailable } from "./productCatalog";

test("a formula-locked profile enters the normal candidate pool and drops on reformulation", () => {
  const [approval] = approvals;
  expect(getRankedProductCandidates("cream", 2).map(product => product.id)).toContain(approval.id);
  expect(getRankedProductCandidates("cream", 2, { isSensitive: true }).map(product => product.id)).not.toContain(approval.id);
  const formula = formulas[approval.lookupId];
  expect(qualifyCatalogProducts([approval], listings, {
    [approval.lookupId]: { ...formula, ingredients: formula.ingredients.slice(1) },
  })).toEqual([]);
});

test("an approved sunscreen can be selected with domestic SPF and PA, subject to the routine filters", () => {
  const [base] = approvals;
  const listing = { ...listings.products.find(product => product.id === base.lookupId), category: "sunscreen" };
  const formula = { ...formulas[base.lookupId], category: "sunscreen" };
  const sunscreens = profile => qualifyCatalogProducts([profile], { products: [listing] }, { [listing.id]: formula });
  const profile = { ...base, id: 9999, category: "sunscreen" };
  expect(sunscreens(profile)).toHaveLength(0);
  const [sunscreen] = sunscreens({ ...profile, sunProtection: { spf: "50+", pa: "++++" } });
  expect(sunscreen).toBeDefined();
  const routine = { hydrationLevel: 2, products: { cream: base } };
  const existingSunscreenIds = products.filter(product => product.category === "sunscreen").map(product => product.id);
  const choose = ({ ownedProductIds = [], ...context }) => applyRequestedRoutine(routine, ["sunscreen"], {
    ...context, ownedProductIds: new Set([...existingSunscreenIds, ...ownedProductIds]),
  }).products.sunscreen;
  const originalLength = products.length;
  products.push(sunscreen);
  try {
    expect(choose({})).toBe(sunscreen);
    expect(choose({ isSensitive: true })).toBeNull();
    expect(choose({ irritated: ["sunscreen"] })).toBeNull();
    expect(choose({ ownedProductIds: new Set([base.lookupId]) })).toBe(reviewedSunscreen);
  } finally {
    products.length = originalLength;
  }
});


test("legacy listing join preserves all current approved runtime products and enables exact future identity checks", () => {
  const joined = qualificationListings(baseListings, listings);
  const prior = qualifyCatalogProducts(approvals, listings, formulas);
  const current = qualifyCatalogProducts(approvals, joined, formulas);
  // Adding a verified reference cohort can legitimately change a descriptive
  // percentile. No identity, approved profile or eligibility may change.
  const withoutComposition = ({internalComposition, ...product}) => product;
  expect(current.map(withoutComposition)).toEqual(prior.map(withoutComposition));
  const comparable = current.map(product => ({product, previous:prior.find(p => p.id === product.id)})).filter(({product,previous}) => previous?.internalComposition && product.internalComposition);
  expect(comparable.length).toBeGreaterThan(0);
  for (const {product,previous} of comparable) {
    expect(product.internalComposition.referenceFamilies).toBeGreaterThanOrEqual(previous.internalComposition.referenceFamilies);
    expect(product.internalComposition.lookupId).toBe(previous.internalComposition.lookupId);
    expect(product.internalComposition.approvalEffect).toBe("none");
  }
  const id = "lookup:roundlab:130";
  const listing = baseListings.products.find(p => p.id === id);
  const formula = formulas[id];
  expect(listing).toBeDefined();
  expect(getRoutineLookupProduct(id)).toBeDefined();
  // Synthetic approval object only; no real profile is created or approved.
  const fixture = { lookupId:id, id:999999, name:listing.name, brand:listing.brand,
    category:listing.category, volume:listing.volume, link:listing.officialUrl,
    fullIngredients:formula.ingredients, catalogAudit:{status:"reviewed"} };
  expect(qualifyCatalogProducts([fixture], listings, formulas)).toEqual([]);
  expect(qualifyCatalogProducts([fixture], joined, formulas)[0].legacyLookupIds).toEqual([id]);
  expect(qualifyCatalogProducts([{...fixture,volume:"wrong"}], joined, formulas)).toEqual([]);
  expect(qualifyCatalogProducts([fixture], joined, {...formulas,[id]:{...formula,ingredients:formula.ingredients.slice(1)}})).toEqual([]);
  expect(qualifyCatalogProducts([fixture], {...joined,discontinued:[{id}]}, formulas)).toEqual([]);
});

test("same official SKU URL formatting does not discard an otherwise exact profile",()=>{
  const profile=approvals.find(p=>p.lookupId==="lookup:carenology:365");
  const joined=qualificationListings(baseListings,listings);
  const formula=formulas[profile.lookupId];
  expect(qualifyCatalogProducts([profile],joined,formulas)).toHaveLength(1);
  expect(qualifyCatalogProducts([{...profile,link:"https://carenology95.com/product/detail.html?product_no=366"}],joined,formulas)).toEqual([]);
  expect(qualifyCatalogProducts([{...profile,link:"https://carenology95.com/product/detail.html?product_no=365&option=other"}],joined,formulas)).toEqual([]);
  expect(qualifyCatalogProducts([{...profile,link:"https://example.com/product/detail.html?product_no=365"}],joined,formulas)).toEqual([]);
  expect(qualifyCatalogProducts([profile],joined,{...formulas,[profile.lookupId]:{...formula,ingredients:formula.ingredients.slice(1)}})).toEqual([]);
});


test("new explicit conflict or safety hold suppresses recommendation without deleting a previously approved identity",()=>{
 const [approval]=approvals, formula=formulas[approval.lookupId];
 const listing=listings.products.find(p=>p.id===approval.lookupId);
 const args=[ [approval], {products:[listing]}, {[approval.lookupId]:formula} ];
 const [before]=qualifyCatalogProducts(...args);
 expect(getProductEvidenceStatus(before).eligible).toBe(true);
 for(const marker of [{observations:{confirmedAdverseReaction:true}},{facts:{role:{unresolvedConflict:true}}}]){
  const [after]=qualifyCatalogProducts(...args,{[approval.lookupId]:marker});
  expect(after.id).toBe(before.id);expect(after.legacyLookupIds).toEqual(before.legacyLookupIds);
  expect(after.fullIngredients).toEqual(before.fullIngredients);
  expect(getProductEvidenceStatus(after).eligible).toBe(false);
  expect(isProductAvailable(after)).toBe(false);
 }
 const [stock]=qualifyCatalogProducts([approval],{products:[{...listing,isAvailable:false,availabilityReason:"out_of_stock"}]},{[approval.lookupId]:formula});
 expect(getProductEvidenceStatus(stock).eligible).toBe(true);
});
