// Observed declaration only; not regulatory verification or measured efficacy.
const labelFields=['functionalLabel','functionalClaim','officialFunctional','officialFunctionality'];
const normalize=x=>String(x??'').normalize('NFKC').trim();
const scope=/미백|주름\s*개선|자외선\s*차단|여드름\s*완화|탈모\s*완화|이중\s*기능성|2중\s*기능성/u;
const filing=/기능성\s*(?:화장품\s*)?심사\s*(?:\(\s*또는\s*보고\s*\)|(?:또는|\/)\s*보고)?\s*(?:를\s*)?(?:필함|완료|표시)|기능성\s*보고\s*(?:자료|완료|표시)/u;
const no='(?:N(?:/A)?|무|아니오|비기능성|해당\\s*(?:사항\\s*)?없음)';
const fieldPrefix='(?:(?:공식\\s*)?(?:상품정보)?고시\\s*[:：]?\\s*)?(?:기능성\\s*(?:화장품\\s*)?(?:(?:심사\\s*(?:\\(\\s*또는\\s*보고\\s*\\)|(?:또는|/)\\s*보고)?|보고)\\s*(?:를\\s*)?(?:필함|필\\s*유무|완료|표시)?\\s*)?)?';
const negativeOnly=new RegExp('^'+fieldPrefix+'(?:[/：:]\\s*)?'+no+'(?:\\s*표시)?[.。]?$','iu');
const scopeNegativeOnly=/^(?:미백|주름\s*개선|자외선\s*차단|여드름\s*완화)(?:\s*기능성)?\s*[:：]?\s*(?:해당\s*(?:사항\s*)?없음|아님|무)[.。]?$/u;
const unknownOnly=/^(?:(?:기능성(?:\s*화장품)?(?:\s*(?:심사|보고|표시|여부|상태))?|(?:미백|주름\s*개선)(?:\s*기능성)?|기능성\s*보고서\s*원본)\s*[:：]?\s*)?(?:미확인|확인\s*중|정보\s*없음|미기재|미표기|확인\s*불가|unknown)[.。]?$/iu;
const effectUnknown=/^(?:세부\s*기능(?:\s*및\s*정량\s*효능)?|구체적\s*기능(?:\s*및\s*효과\s*크기)?|(?:객관적\s*)?효과\s*(?:크기|수치)|정량\s*효능(?:\s*결과)?|효능\s*크기\s*및\s*내약성)\s*(?:미확인|아님|실측\s*아님)[.。]?$/u;
const scopedPositive=/(?:미백|주름\s*개선|자외선\s*차단|여드름\s*완화|이중|2중)\s*기능성|기능성\s*(?:화장품\s*)?[:：]?\s*(?:미백|주름\s*개선|자외선\s*차단|여드름\s*완화)/u;
const negAtEnd=new RegExp('(?:[/,]|(?:필수\\s*)?(?:상품정보)?고시\\s*[:：]?)\\s*(?:고시\\s*[:：]?\\s*)?'+no+'(?:\\s*표시)?[.。]?$','iu');
const additionalCaution=/^(?:코직애씨드|코직산|kojic acid|바쿠치올|bakuchiol|카프릴로일살리실릭애씨드|카프릴로일살리실산|capryloyl salicylic acid|소듐레티노일하이알루로네이트|sodium retinoyl hyaluronate)$/iu;
function parseLabel(value,dedicated=true){
 const signals=new Set(),remaining=[];
 for(const clause of normalize(value).split(/[;\n]+/u).map(x=>x.trim()).filter(Boolean)){
  if(dedicated&&negativeOnly.test(clause)){signals.add('not_applicable');continue;}
  if(dedicated&&(unknownOnly.test(clause)||scopeNegativeOnly.test(clause))){signals.add('unknown');continue;}
  if(dedicated&&effectUnknown.test(clause))continue;
  const positive=filing.test(clause)||scopedPositive.test(clause)||(dedicated&&scope.test(clause)&&!/미확인|확인\s*중|정보\s*없음|미기재|미표기|확인\s*불가|아님/u.test(clause))||(dedicated&&/주름\s*개선\s*표시\s*주장/u.test(clause));
  if(positive){signals.add('confirmed');if(negAtEnd.test(clause))signals.add('not_applicable');}
  remaining.push(clause);
 }
 return {signals:[...signals],remaining};
}
function classifyFunctional({id,hash,evidence,reviewRecord}={}){
 const linked=!!evidence&&evidence.lookupId===id&&evidence.formulaHash===hash&&!!id&&!!hash;
 const o=linked?evidence.observations??{}:{},assertions=[];
 for(const field of [...labelFields,'officialClaim']){
  if(typeof o[field]!=='string')continue;
  for(const status of parseLabel(o[field],field!=='officialClaim').signals)assertions.push({status,field,text:o[field],sourceUrl:o.sourceUrl??null,checkedAt:o.checkedAt??null});
 }
 const recordLinked=!!id&&!!hash&&reviewRecord?.lookupId===id&&reviewRecord.formulaHash===hash;
 const valid=recordLinked&&Array.isArray(reviewRecord.assertions)?reviewRecord.assertions.filter(a=>['confirmed','not_applicable'].includes(a?.status)&&typeof a.sourceUrl==='string'&&/^https:\/\//u.test(a.sourceUrl)&&typeof a.text==='string'&&a.text.trim()&&Number.isFinite(Date.parse(a.checkedAt))):[];
 if(recordLinked&&reviewRecord.status==='reviewed_conflict_signal_only'&&reviewRecord.identityReviewed===true)for(const a of valid)assertions.push({...a,researchOnly:true});
 const yes=assertions.some(a=>a.status==='confirmed'),no=assertions.some(a=>a.status==='not_applicable');
 const pendingIdentityReview=recordLinked&&reviewRecord.status==='pending_identity_review'&&valid.some(a=>a.status==='confirmed')&&valid.some(a=>a.status==='not_applicable');
 // Older batches stored unreviewed, free-text functional observations in this
 // field. Do not turn an uncertain label into a verified assertion, or silently
 // ignore it when deciding eligibility. The record needs explicit review.
 const legacyStatusPending=typeof o.functionalStatus==='string'&&o.functionalStatus.trim().length>0;
 return {status:yes&&no?'source_conflict':yes?'confirmed':no?'not_applicable':'unknown',assertions,pendingIdentityReview:!!(pendingIdentityReview||legacyStatusPending)};
}
function functionalGap(result,{isSun=false}={}){
 if(result.status==='source_conflict')return 'functional_source_conflict_review';
 if(result.pendingIdentityReview)return 'functional_identity_review_pending';
 if(result.status==='confirmed'&&!isSun)return 'separate_special_use_review';
 return null;
}
function functionalClaimText(observations={}){
 return labelFields.flatMap(k=>typeof observations[k]==='string'?parseLabel(observations[k]).remaining:[]);
}
function additionalActiveReview(ingredients){
 return Array.isArray(ingredients)&&ingredients.some(x=>additionalCaution.test(normalize(x).replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,'')));
}
module.exports={classifyFunctional,functionalGap,functionalClaimText,additionalActiveReview,parseLabel};
