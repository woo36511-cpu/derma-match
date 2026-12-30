import {createHash} from 'node:crypto';
import parse5 from 'parse5';
import facts from '../../src/utils/quantitativeFacts.js';

// This only consumes the already permitted response. Do not fetch more pages,
// save comments or full page text, or mark any observation as reviewed.
function signals(html) {
 const parts=[], stack=[parse5.parse(html)];
 while(stack.length && parts.length<8000) {
  const node=stack.pop();
  if(['script','style','noscript','template','form','textarea','nav','footer'].includes(node.tagName))continue;
  if(node.attrs?.some(a=>['class','id'].includes(a.name)&&/review|comment|qna|reply|board|후기|문의/i.test(a.value)))continue;
  if(node.nodeName==='#text') {
   const s=node.value.normalize('NFKC').trim().replace(/\s+/g,' ');
   if(s && s.length<=1200 && !/https?:|@|0\d{1,2}-\d{3,4}-\d{4}/i.test(s))parts.push(s);
  }
  const children=node.childNodes??[];
  for(let i=children.length-1;i>=0;i--)stack.push(children[i]);
 }
 return parts;
}
export function collectQuantitativeEvidence({html,product,formula,result,checkedAt}) {
 if(typeof html!=='string'||!product?.id||!/^https:\/\//.test(product.officialUrl)||
    (product.sourceMarket&&product.sourceMarket!=='KR')||!Number.isFinite(Date.parse(checkedAt)))return null;
 const exact=!!formula && product.officialUrl===formula.sourceUrl && product.name===formula.name &&
   product.volume===formula.volume && product.category===formula.category &&
   result?.status==='formula_analysis_ready_for_review' && !result.formulaChanged &&
   Array.isArray(result.ingredients) && result.ingredients.length>0 &&
   JSON.stringify(result.ingredients)===JSON.stringify(formula.ingredients);
 const formulaHash=exact?createHash('sha256').update(JSON.stringify([formula.name,formula.category,
  formula.volume,formula.sourceUrl,formula.ingredients])).digest('hex'):null;
 const labels=Array.isArray(result?.ingredients)?result.ingredients.filter(x=>facts.parseLabel(x)):[];
 const values=new Set(),ph=new Set(),tests=new Map();
 const declared=new Set((result?.ingredients??formula?.ingredients??[]).map(s=>facts.parseLabel(s)?.name??s));
 const parts=signals(html);
 for(let i=0;i<parts.length;i++){
  let part=parts[i];
  if(/^(?:pH|제품\s*pH|산도)\s*[:：]?$/iu.test(part))part='pH '+(parts[i+1]??'');
  for(const m of part.matchAll(/(?:\bpH\s*[:=]?|약산성)\s*\d+(?:\.\d+)?(?:\s*(?:[~±-]|\+\/-)\s*\d+(?:\.\d+)?)?(?![.\d%])/giu)){
   if(ph.size<6)ph.add(m[0]);
  }
  if(part.includes('약산성') && !ph.size)ph.add('약산성');
  for(const m of part.matchAll(/[\p{L}][\p{L}0-9/-]{1,50}\s*(?:\(|:|\s)\s*\d[\d,.]*\s*(?:%|ppm|ppb)\)?/giu)){
   const name=m[0].split(/[(:\s]/u)[0];
   if(values.size<24 && (declared.has(name)||/추출물|콤플렉스|복합체|혼합물/u.test(name)))values.add(m[0]);
  }
  for(const [field,pattern] of [['hydrationMeasurement',/보습|수분량|수분도|피부수분|hydration/i],['irritationMeasurement',/자극|첩포|patch test|irritation/i]]) {
   if(!pattern.test(part)||!/시험|테스트|첩포|평가|측정|study|test/i.test(part))continue;
   const numbers=part.match(/(?:\d+(?:\.\d+)?\s*(?:명|%|시간|분|주|일|점|h\b)|\b\d+\.\d+\b)/giu)??[];
   const key=JSON.stringify([field,numbers]);
   if(tests.size<12)tests.set(key,{field,numericHints:numbers.slice(0,10),methodHint:/첩포|patch test/i.test(part)?'patch':null});
  }
 }
 if(!labels.length&&!values.size&&!ph.size&&!tests.size)return null;
 return {lookupId:product.id,sourceUrl:product.officialUrl,checkedAt,formulaHash,
  status:exact?'review_required':'identity_or_formula_required',approvalEffect:'none',rankingEffect:'none',
  labels,amountHints:[...values],phHints:[...ph],studyHints:[...tests.values()]};
}
