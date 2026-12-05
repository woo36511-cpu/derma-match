import { useEffect,useState } from "react";
import { products } from "../data/products";
import { getProductEvidenceStatus } from "../utils/productEvidence";
import { getCatalogExperienceReference } from "../utils/approvedExperienceFit";
import { browserFingerprint } from "../utils/provisionalCareCandidates";
import { loadProductExperienceFit } from "../services/productExperience";

const empty=new Map();
export function useApprovedExperienceFit(enabled) {
  const [result,setResult]=useState(empty);
  useEffect(()=>{
    if (!enabled) { setResult(empty); return undefined; }
    let active=true;
    async function load(){
      const refs=products.filter(p=>getProductEvidenceStatus(p).eligible).flatMap(p=>{
        const ref=getCatalogExperienceReference(p);
        return ref?[{productId:p.id,...ref}]:[];
      });
      if (!refs.length) return empty;
      const rows=await loadProductExperienceFit(refs.map(r=>r.id));
      if (!Array.isArray(rows) || !rows.length) return empty;
      const entries=await Promise.all(refs.map(async ({productId,id,formula})=>{
        const matching=rows.filter(r=>r.product_id===id);
        if (!matching.length)return null;
        const formulaHash=await browserFingerprint(formula).catch(()=>null);
        if (!formulaHash)return null;
        return [productId,{candidate:{id,category:formula.category,volume:formula.volume,formulaHash,formulaCheckedAt:formula.checkedAt},rows:matching}];
      }));
      return new Map(entries.filter(Boolean));
    }
    load().then(value=>{if(active)setResult(value);}).catch(()=>{if(active)setResult(empty);});
    return ()=>{active=false;};
  },[enabled]);
  return enabled?result:empty;
}
