// Optional, exact-formula public evidence for comparison; never changes approval.
const {readQuantities}=require('./publicQuantities');
const targets={dry:['dry','normal_dry'],balanced:['normal','normal_dry','normal_combination'],oily:['oily','combination_oily'],combination:['combination','normal_combination','combination_oily']};
const usable=(graded,key)=>{
 const fact=graded?.descriptive?.[key];
 return !graded?.conflicts?.includes(key)&&fact?.accepted===true&&['A','B'].includes(fact.tier)&&['canonical_record','declared_formula_match'].includes(fact.link)?fact:null;
};
function readPublicComparison(graded,fit,slot,source){
 const texture=slot==='cleanser'?null:usable(graded,'texture');
 const target=usable(graded,'skinTarget');
 const wanted=targets[fit?.skinPattern];
 const targetMatch=target&&wanted?(wanted.includes(target.value)?'matches':'differs'):'unconfirmed';
 const studies=[],observations=[];
 const seen=new Set();
 for(const row of Object.values(graded?.fields??{}).flat()){
  if(!row?.accepted||graded?.conflicts?.includes(row.field))continue;
  const key=JSON.stringify([row.field,row.sourceUrl,row.value,row.study,row.protocol]);
  if(seen.has(key))continue;
  if(row.tier==='S'&&row.use==='endpoint_specific_measurement'&&row.study){
   studies.push({field:row.field,value:row.value,study:row.study,...(row.protocol&&{protocol:row.protocol}),sourceUrl:row.sourceUrl,checkedAt:row.checkedAt});seen.add(key);
  }else if(row.tier==='D'&&row.use==='observation_only'){
   // No review text, identifiers, count-derived scores or inferred tolerability.
   observations.push({field:row.field,sourceUrl:row.sourceUrl,checkedAt:row.checkedAt});seen.add(key);
  }
 }
 // Report evidence strength by attribute, never a universal confidence score.
 // A product's eligibility and rank are independent from evidence quantity.
 const inferred=fit?.evidenceType==='ingredient_inference';
 const confidence={
  formulaFit:inferred?'ingredient_inference':'unconfirmed',
  texture: texture?'reviewed_description':'unconfirmed',
  skinTarget: target?'reviewed_description':'unconfirmed',
  finishedProductEndpoints:[...new Set(studies.map(x=>x.field))],
  externalObservationFields:[...new Set(observations.map(x=>x.field))],
  measuredPersonalFit:false,
 };
 const quantitative=source?readQuantities({...source,graded,fit}):undefined;
 return {texture,skinTarget:target,targetMatch,studies,observations,confidence,...(quantitative&&{quantitative})};
}
const rank={matches:0,unconfirmed:1,differs:2};
function comparePublicTarget(a,b){
 return (rank[a?.publicEvidence?.targetMatch]??1)-(rank[b?.publicEvidence?.targetMatch]??1);
}
module.exports={readPublicComparison,comparePublicTarget};
