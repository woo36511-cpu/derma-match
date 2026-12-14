// Narrow, explicitly reviewed official page aliases. Never canonicalize arbitrary URLs.
// A matched disclosure link is not proof of clinical efficacy or measured tolerability.
const records=require('../data/reviewedOfficialSourceAliases.json');
const allowed=new Set(['facialUse','useDirections','role']);
function reviewedOfficialAlias({id,formula,hash,field,claim}={}){
 if(!id||!Object.hasOwn(records,id)||!formula||!claim||!allowed.has(field))return false;
 const r=records[id],v=r.fields?.[field];
 if(!v||r.lookupId!==id||r.formulaHash!==hash||r.market!=='KR'||r.verification!=='reviewed'||!Number.isFinite(Date.parse(r.reviewedAt))||
    r.name!==formula.name||r.volume!==formula.volume||r.category!==formula.category||r.canonicalUrl!==formula.sourceUrl||
    !r.formulaProofUrl||r.formulaProofUrl!==formula.evidenceUrl||r.reviewedUrl!==claim.sourceUrl||
    claim.sourceType!=='official_domestic_product_page'||claim.verification!=='reviewed'||claim.unresolvedConflict===true||
    v.quote!==claim.quote||v.checkedAt!==claim.checkedAt||JSON.stringify(v.value)!==JSON.stringify(claim.value))return false;
 // Only APOTHE's reviewed category-navigation variant is allowed, not a general URL equivalence rule.
 try{
  const a=new URL(r.canonicalUrl),b=new URL(r.reviewedUrl);
  const params=u=>[...u.searchParams.entries()];
  const exact=u=>u.origin==='https://apothe.kr'&&u.pathname==='/product/detail.html'&&!u.username&&!u.password&&!u.hash&&params(u).length===3&&
    ['cate_no','display_group','product_no'].every(k=>u.searchParams.getAll(k).length===1)&&
    /^\d+$/.test(u.searchParams.get('product_no'))&&u.searchParams.get('display_group')==='1';
  return exact(a)&&exact(b)&&a.searchParams.get('cate_no')==='29'&&b.searchParams.get('cate_no')==='24'&&a.searchParams.get('product_no')===b.searchParams.get('product_no');
 }catch{return false;}
}
function reviewedOfficialAliasRow({id,formula,hash,row}={}){
 if(!id||!Object.hasOwn(records,id)||!formula?.evidenceUrl||!row?.observations?.sourceUrl||!row.observations.formulaProofUrl)return false;
 const facts=Object.entries(row.facts??{});
 return row.lookupId===id&&row.formulaHash===hash&&row.observations.sourceUrl!==formula.sourceUrl&&
   row.observations.formulaProofUrl===formula.evidenceUrl&&facts.length>0&&facts.every(([field,claim])=>
     claim?.sourceUrl===row.observations.sourceUrl&&reviewedOfficialAlias({id,formula,hash,field,claim}));
}
module.exports={reviewedOfficialAlias,reviewedOfficialAliasRow};
