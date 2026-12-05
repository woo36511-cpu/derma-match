import {getProductEvidenceStatus} from "./productEvidence";
import {getProductById} from "./productCatalog";

const finishes=new Set(["light","medium","rich"]);
const preferenceFor=context=>finishes.has(context?.finishPreference)?context.finishPreference:
 Number.isFinite(context?.careNeeds?.lightTextureNeed)&&context.careNeeds.lightTextureNeed>=7?"light":null;

// Compare a shared descriptive attribute, not clinical superiority. The existing
// routine ranking remains the source of order for the established products.
export function compareMoisturizerRecommendations({routine,newOptions=[],context={},getProduct=getProductById}={}){
 if(!newOptions.length)return [];
 const pref=preferenceFor(context);
 const selected=routine?.products?.cream;
 const actualAlternatives=routine?.selectionEvidence?.cream?.alternatives??[];
 const existing=[selected,...actualAlternatives.map(a=>getProduct(a.productId))].filter(Boolean);
 const seen=new Set(), rows=[];
 const avoids=id=>context.ownedProductIds?.has(id)||context.personalProductFeedback?.avoided?.has(id)||context.reactionProductId===id;
 for(const p of existing){
  if(seen.has(String(p.id))||p.category!=="cream"||avoids(p.id)||p.legacyLookupIds?.some(avoids)||!getProductEvidenceStatus(p).eligible)continue;
  seen.add(String(p.id));for(const id of p.legacyLookupIds??[])seen.add(String(id));
  rows.push({id:p.id,name:p.name,volume:p.volume,kind:"established",finish:finishes.has(p.texture)?p.texture:null,finishBasis:"internal_reviewed_profile"});
 }
 for(const p of newOptions){
  if(seen.has(String(p.id))||avoids(p.id))continue;
  seen.add(String(p.id));
  rows.push({id:p.id,name:p.name,volume:p.volume,kind:"basic",finish:finishes.has(p.manufacturerFinish)?p.manufacturerFinish:null,finishBasis:"manufacturer_description",option:p});
 }
 const compared=rows.map((r,index)=>({...r,index,comparison:!pref?"not_requested":!r.finish?"not_comparable":r.finish===pref?"matches":"differs"}));
 // Unknown does not displace a known match. Preserve existing order on ties,
 // and do not let new status itself increase priority.
 const order={matches:0,differs:1,not_comparable:2,not_requested:0};
 return compared.sort((a,b)=>order[a.comparison]-order[b.comparison]||a.index-b.index);
}
