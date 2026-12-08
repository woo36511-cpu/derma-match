// Prevent a different pack size or alias from silently bypassing a reviewed hold.
// An identical ingredient list is not evidence that two batches are equivalent.
const normalized=value=>String(value??"").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
const category=value=>value==="cream"?"moisturizer":value;
const brandKey=id=>/^lookup:([^:]+):/i.exec(String(id??""))?.[1]?.toLowerCase()??null;
const sameIngredients=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length>0&&a.length===b.length&&a.every((v,i)=>v===b[i]);
// A terminal BI version token is a possible document/formula identifier, not an
// ingredient identity normalization rule. Only flag for review within the same
// Bioderma product family. Never merge ingredients, hashes or approvals.
const biVersionSuffix=/\s+\(BI \d+ V\d+\)$/u;
function possibleBiodermaCodeDifference(a,b){
 if(!Array.isArray(a)||!Array.isArray(b)||!a.length||a.length!==b.length)return false;
 if(!a.every((v,i)=>typeof v==="string"&&typeof b[i]==="string"&&(i===a.length-1||v===b[i])))return false;
 const x=a[a.length-1],y=b[b.length-1];
 return x!==y&&(biVersionSuffix.test(x)||biVersionSuffix.test(y))&&
  x.replace(biVersionSuffix,"")===y.replace(biVersionSuffix,"");
}
export function relatedBasicCareApprovalConflict({lookupId,formula,listing,approvals=[],formulas={}}={}){
 if(!formula||!listing)return null;
 const brand=normalized(listing.brand), key=brandKey(lookupId), name=normalized(formula.name);
 if(!name)return null;
 let conflict=null;
 for(const approval of approvals){
  if(approval.lookupId===lookupId)continue;
  const previous=formulas[approval.lookupId];
  const previousKey=brandKey(approval.lookupId), previousBrand=normalized(approval.brand);
  const sameBrand=(brand&&previousBrand&&brand===previousBrand)||(key&&previousKey&&key===previousKey);
  const sameName=name===normalized(approval.name)||name===normalized(previous?.name);
  const sameCategory=category(formula.category)===category(previous?.category??approval.category);
  if(!sameBrand||!sameName||!sameCategory)continue;
  if(approval.catalogAudit?.status==="recheck_hold")return "related_recheck_hold";
  if(sameIngredients(formula.ingredients,approval.fullIngredients)||sameIngredients(formula.ingredients,previous?.ingredients))conflict="related_existing_formula";
  else if(!conflict&&(key==="bioderma"||brand==="바이오더마")&&
   (possibleBiodermaCodeDifference(formula.ingredients,approval.fullIngredients)||possibleBiodermaCodeDifference(formula.ingredients,previous?.ingredients)))conflict="related_formula_code_review";
 }
 return conflict;
}
