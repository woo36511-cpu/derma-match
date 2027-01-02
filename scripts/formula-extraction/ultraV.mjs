import { attr, cls, descendants, withBreaks } from "./dom.mjs";
import { declarationEvidence } from "../formula-review-safety.mjs";
import { normalizeOfficialOfferVolume } from "../watch-roundlab-catalog.mjs";

// Both adjacent rows and their reviewed split are required.
export function ultraVFields(document, product, standardFields, rule) {
  if (product.brand !== "울트라브이" || product.name !== rule.name ||
      product.category !== rule.category || product.volume !== rule.volume ||
      product.sourceProductId !== rule.sku ||
      product.officialUrl !== `https://ultravcosmetic.com/goods/goods_view.php?goodsNo=${rule.sku}`) return null;
  const nodes = [...descendants(document)];
  const txt = withBreaks;
  const canonicals=nodes.filter(n=>n.nodeName==="link"&&attr(n,"rel")==="canonical");
  if (canonicals.length!==1 || attr(canonicals[0],"href")!==`https://uvdrk.co.kr/goods/goods_view.php?goodsNo=${rule.sku}`) return null;
  const titles=nodes.filter(n=>n.nodeName==="h3"&&cls(n.parentNode,"item_detail_tit"));
  if (titles.length!==1 || txt(titles[0])!==rule.title) return null;
  const tables=nodes.filter(n=>n.nodeName==="table"&&cls(n,"left_table_type"));
  if (tables.length!==1) return null;
  const rows=[...descendants(tables[0])].filter(n=>n.nodeName==="tr");
  const cells=row=>row.childNodes?.filter(n=>["th","td"].includes(n.nodeName))??[];
  const pairs=rows.flatMap(r=>{
    const cs=cells(r);
    return cs.length===4&&cs.every((n,i)=>n.nodeName===(i%2===0?"th":"td"))?
      [[txt(cs[0]),txt(cs[1])],[txt(cs[2]),txt(cs[3])]]:[];
  });
  const exact=(key,value)=>pairs.filter(([k])=>k===key).length===1&&pairs.some(([k,v])=>k===key&&v===value);
  if (!exact("용량 및 중량",rule.volume)||!exact("제조국","대한민국")||
      !exact("제조업자 및 제조판매업자",rule.maker)) return null;
  const ingredientRows=rows.filter(r=>cells(r).some(c=>c.nodeName==="th"&&txt(c)==="전성분"));
  if (ingredientRows.length>1) return { conflict:true };
  if (ingredientRows.length!==1 || rows.indexOf(ingredientRows[0])!==rows.length-2 ||
      rows.at(-1).parentNode!==ingredientRows[0].parentNode) return null;
  const first=cells(ingredientRows[0]), second=cells(rows.at(-1));
  if ([first,second].some(cs=>cs.length!==2||cs[0].nodeName!=="th"||
      cs[1].nodeName!=="td"||attr(cs[1],"colspan")!=="3"||
      [...descendants(cs[1])].some(n=>["script","style","template","noscript","img","iframe"].includes(n.nodeName)))||
      txt(second[0])!=="") return null;
  const firstPart=txt(first[1]), secondPart=txt(second[1]);
  const firstEvidence=declarationEvidence(new Map([["전성분",new Set([firstPart])]]));
  const standard=declarationEvidence(standardFields);
  // The generic extractor must contain exactly the first label, not any additional declaration.
  if(firstEvidence.declarationState!=="single"||standard.declarationState!=="single"||
      firstEvidence.observedIngredientHash!==standard.observedIngredientHash) return { conflict:true };
  const parts=s=>s.split(/(?:(?<!\d),|,(?!\d))(?![^()]*\))/u);
  if(parts(firstPart).length!==rule.parts[0]||parts(secondPart).length!==rule.parts[1]) return null;
  const full=firstPart+", "+secondPart;
  if(declarationEvidence(new Map([["전성분",new Set([full])]])).declarationState!=="single") return null;
  const nameLabel=/^(제품명|상품명)$/u, sizeLabel=/^(내용물의)?(용량|중량|용량또는중량|용량및중량)$/u;
  for(const [key,vals] of standardFields){
    if(nameLabel.test(key)&&[...vals].some(v=>v!==product.name&&v!==rule.title))return null;
    if(sizeLabel.test(key)&&[...vals].some(v=>normalizeOfficialOfferVolume(v)!==rule.volume))return null;
  }
  const fields=new Map([...standardFields].filter(([key])=>!nameLabel.test(key)&&!sizeLabel.test(key)&&key!=="전성분"));
  fields.set("제품명",new Set([product.name])); fields.set("용량",new Set([product.volume])); fields.set("전성분",new Set([full]));
  return {fields};
}
