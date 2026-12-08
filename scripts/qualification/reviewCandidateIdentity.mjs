// Review queue only: never transfer scores or merge formulas between SKUs.
const norm=x=>String(x??'').normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase();
const category=x=>x==='cream'?'moisturizer':['cleansing_milk','gel_cleanser','bha_cleanser','enzyme_cleanser','cleansing_oil'].includes(x)?'cleanser':x;
const sameIngredients=(a,b)=>Array.isArray(a)&&a.length>0&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const ids=p=>[p.lookupId,p.id,...(p.legacyLookupIds??[])].filter(x=>typeof x==='string');
export function classifyReviewCandidate({lookupId,formula,listing,occupiedProducts,approvals,basicRecords=[],formulas={}}){
 if(!formula||!listing)return null;
 const known=[...occupiedProducts,...approvals];
 const name=norm(formula.name),brand=norm(listing.brand),vol=norm(formula.volume),cat=category(formula.category);
 const family=p=>name&&brand&&norm(p.name)===name&&norm(p.brand)===brand&&category(p.category)===cat;
 const exact=known.filter(p=>ids(p).includes(lookupId)||(family(p)&&vol&&norm(p.volume)===vol));
 const match=exact.find(p=>p.catalogAudit?.status==='recheck_hold')??exact[0];
 if(match)return {reason:match.catalogAudit?.status==='recheck_hold'?'existing_profile_hold':'existing_catalog_identity',relatedId:match.lookupId??match.id};
 const related=known.find(p=>family(p)&&p.catalogAudit?.status==='recheck_hold');
 if(related)return {reason:'related_version_hold_review',relatedId:related.lookupId??related.id};
 const other=known.find(p=>family(p)&&sameIngredients(formula.ingredients,p.fullIngredients));
 if(other)return {reason:'related_same_formula_review',relatedId:other.lookupId??other.id};
 const basic=basicRecords.find(p=>p.status==='reviewed_basic'&&(p.lookupId===lookupId||
  (formulas[p.lookupId]&&name===norm(formulas[p.lookupId].name)&&cat===category(formulas[p.lookupId].category)&&
   sameIngredients(formula.ingredients,formulas[p.lookupId].ingredients))));
 if(basic)return {reason:'existing_basic_scope_upgrade_review',relatedId:basic.lookupId};
 return null;
}
