const {assessEvidence} = require('./fieldEvidenceTiers');
const {parseLabel} = require('./quantitativeFacts');
const reviews = require('../data/quantitativeObservationReview.json');

// The selector recomputes the fingerprint before calling. Keep this path out
// of eligibility, provenance generation, aggregate experience and ledger writes.
function readQuantities({id,formula,hash,evidence,graded,fit,now=Date.now()}) {
  const result={amounts:[],ph:[],notes:[],conflicts:[],unparsedLabels:[]};
  if (!hash || !formula || graded?.identityConflict || evidence?.unresolvedConflict===true || evidence?.unresolvedVersionConflict===true ||
      (evidence && (evidence.lookupId!==id||evidence.formulaHash!==hash))) return result;
  const rows=[];
  const label=(field,quote,checkedAt)=>{
    const sourceUrl=field==='ingredientAmount'?(formula.officialIngredientImage||formula.evidenceUrl||formula.sourceUrl):formula.sourceUrl;
    const sourceType=sourceUrl===formula.sourceUrl?'official_domestic_product_page':'verified_formula_label';
    const claim={field,lookupId:id,formulaHash:hash,quote,checkedAt,sourceUrl,sourceType,verification:'reviewed'};
    const fact=assessEvidence({id,formula,hash,claim,now});
    if (fact.accepted) rows.push(fact);
  };
  for(const raw of formula.ingredients) {
    if (parseLabel(raw)) label('ingredientAmount',raw,formula.checkedAt);
    else if (/%|ppm|ppb|ppt/iu.test(raw)) result.unparsedLabels.push(raw);
  }
  // A changed note, hash, date or source invalidates this manual extraction.
  // Never infer numbers from a product title or turn an observation into a study.
  const ref=reviews[id], o=evidence?.observations;
  if (ref && ref.formulaHash===hash && o?.sourceUrl===formula.sourceUrl &&
      ref.checkedAt===o.checkedAt && JSON.stringify(ref.excerpt)===JSON.stringify(o[ref.field]) &&
      evidence.unresolvedConflict!==true && o.unresolvedConflict!==true && o.unresolvedVersionConflict!==true) {
    const stamp=Date.parse(o.checkedAt+'T00:00:00+09:00');
    if (stamp<=now && now-stamp<=90*86400000) {
      if(ref.ph && typeof ref.excerpt==='string' && ref.excerpt.includes(ref.ph)) label('productPH',ref.ph,o.checkedAt);
      result.notes=(ref.notes??[]).map(note=>({...note,sourceUrl:o.sourceUrl,checkedAt:o.checkedAt,
        use:'manufacturer_summary_only',versionVerified:false,comparable:false}));
    }
  }
  for(const field of ['ingredientAmount','productPH']) {
    for(const row of graded?.fields?.[field]??[]) {
      if (row.accepted&&row.formulaHash===hash&&['declared_quantity','analytical_measurement'].includes(row.use)) rows.push(row);
    }
  }
  const groups=new Map();
  for(const row of rows) {
    const value=row.value;
    const key=JSON.stringify([row.field,row.use,value.name??null]);
    const group=groups.get(key)??[];
    if(!group.some(x=>JSON.stringify([x.value,x.analysis])===JSON.stringify([value,row.analysis]))) group.push(row);
    groups.set(key,group);
  }
  for(const group of groups.values()) {
    const row=group[0], {field,value}=row;
    if (group.length!==1 || graded?.conflicts?.includes(field)) {
      result.conflicts.push({field,name:value.name??null,use:row.use});
      continue;
    }
    const item={...row,origin:row.use==='declared_quantity'?'declared':'measured'};
    if(field==='productPH') result.ph.push(item);
    else {
      const goals=(fit?.supportMatches??[]).filter(m=>value.scope==='individual'&&
        m.ingredients.some(s=>(parseLabel(s)?.name??s)===value.name)).map(m=>m.goal);
      result.amounts.push({...item,relatedGoals:goals});
    }
  }
  return result;
}
module.exports={readQuantities};
