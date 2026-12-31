// Daily-product eligibility is not measured performance, clinical safety,
// a prescription, or permission to join experience data across identities.
const functional=require('./qualificationFunctionalReview.js');
const practical=require('./practicalBasicCareReview.js');
const reviewEvidence=require('./basicCareReviewEvidence.js');
const scopeCheck=require('./getAdultFacialScopeIssue.js');
const availability=require('./qualificationAvailabilityBlocked.js');
const blocker=require('./qualificationEvidenceBlocker.js');
const caution=require('./qualificationCautionReview.js');
const facts=require('./basicCareEvidenceFacts.js');
const VERSION='daily_basic_minimum_v1';
const scopes={cleanser:'general_adult_dry_basic_rinse_off_cleansing_only',toner:'general_adult_dry_basic_toner_hydration_only',serum:'general_adult_dry_basic_serum_hydration_only',moisturizer:'general_adult_dry_basic_moisturizing_only',sunscreen:'general_adult_dry_basic_sunscreen_only'};
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const isHttps=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
const date=x=>Date.parse(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x+'T00:00:00+09:00':x);
const current=(x,now)=>Number.isFinite(date(x))&&date(x)<=now&&now-date(x)<=90*86400000;
const normalizedVolume=x=>nonempty(x)?x.normalize('NFKC').replace(/\s/g,'').toLowerCase():null;
const volumeCompatible=(...values)=>new Set(values.map(normalizedVolume).filter(Boolean)).size<=1;
const special=/클렌징\s*밤|cleansing\s*balm|패드|마스크|필링|스크럽|각질\s*(?:제거|케어)|레티놀|레티날|수면팩|팩\s*(?:투\s*폼|겸용|클렌저|사용|으로)|클레이|떡솝|미스트|스팟|여드름\s*(?:치료|완화)|트러블\s*치료|메이크업\s*리무버|스피큘|리들\s*샷|reedle\s*shot|spicule|니들\s*샷|\b(?:AHA|BHA|PHA|LHA|retinoid|scrub|peel|remover)\b|주\s*[1-3]\s*(?:~\s*[1-3]\s*)?회/iu;
// These formats can be daily, but first/second/standalone and rinse/wipe
// suitability is not inferred. Existing cleanser-specific route owns them.
const separateCleanser=/밀크|미셀라|클렌징\s*(?:오일|워터|크림|로션)|(?:오일|워터|크림|로션)\s*클렌저|오일\s*인\s*젤|(?:milk|oil|water|cream|lotion)[\s-]*cleanser|cleansing[\s-]*(?:milk|oil|water|cream|lotion)|micellar|파우더|효소|powder|enzyme|(?:세안|클렌징)\s*비누|soap|syndet|젤\s*(?:투|to)\s*폼|oil.in.gel|1차\s*세안|2차\s*세안|이중\s*세안/iu;
const rinse=/헹구|헹굼|헹궈|헹굴|씻어|씻기|\brinse\b/iu;
const noRinse=/헹굴\s*필요(?:가)?\s*(?:없|없이)|헹구지\s*(?:않|말|마)|씻어\s*내지\s*(?:않|말|마)|(?:물|미온수|온수)\s*없이|no\s*rinse|without\s*rinsing|do\s*not\s*rinse/iu;
const text=x=>typeof x==='string'?x:'';
const clean=x=>String(x??'').normalize('NFKC').trim().replace(/^\*+\s*/u,'').replace(/\s*\([\d,.\s]+(?:ppm|ppb|ppt|%)\)\s*$/iu,'');
// Exact ingredient families, not substring matches (e.g. phenoxyethanol
// is not the ingredient ethanol). Active-use review remains separate.
const specialIngredient=/^(?:레티놀|레티날|레틴알|retinol|retinal|retinoid|하이드록시피나콜론레티노에이트|살리실릭애씨드|살리실산|salicylic acid|카프릴로일살리실릭애씨드|카프릴로일살리실산|베타인살리실레이트|글라이콜릭애씨드|glycolic acid|락틱애씨드|lactic acid|만델릭애씨드|mandelic acid|글루코노락톤|gluconolactone|벤조일퍼옥사이드|benzoyl peroxide|파파인|브로멜라인|4-터피네올|석시닉애씨드|하이드롤라이즈드해면|스피큘|spicule|t-부틸알코올|tert-butyl alcohol)$/iu;
const additionalWarning=/^(?:fragrance\s*\(parfum\)|parfum\s*\(fragrance\)|벤질살리실레이트|benzyl salicylate|트라넥사믹애씨드|알파-알부틴|아스코빅애씨드|3-o-에틸아스코빅애씨드|멘톨|캄파|(?:티트리|라벤더|페퍼민트|베르가모트|로즈마리|레몬껍질|오렌지껍질|장미꽃|다마스크장미꽃|필리핀오렌지껍질).*(?:오일|oil))$/iu;
const dailyCautions=ingredients=>[...new Set(ingredients.map(clean).filter(x=>caution.isOrdinaryCautionIngredient(x)||additionalWarning.test(x)))];
// A skin-target marketing description is optional for the daily route. A
// real restriction or unresolved conflict remains a veto; do not broaden
// already reviewed target bands, or treat missing texture as measured fit.
const targetValues=new Set(['dry','normal','combination','oily','normal_dry','normal_combination','combination_oily']);
const targetRestriction=/전용|(?:만|에만)\s*(?:사용|권장|적합)|사용\s*(?:금지|하지|제한)|부적합|피할|피하|\b(?:only|avoid|contraindicated|not suitable|not for|do not use)\b/iu;
function dailyTarget({id,formula,hash,evidence,now=Date.now()}){
 const fact=evidence?.facts?.skinTarget;
 const reviewed=reviewEvidence.targetReview({id,formula,hash,evidence,now});
 if(reviewed?.bands.length)return {target:reviewed,hold:false};
 if(!Object.hasOwn(evidence?.facts??{},'skinTarget'))return {target:null,hold:false};
 if(!fact||!targetValues.has(fact.value)||!nonempty(fact.quote)||fact.unresolvedConflict===true||
  fact.sourceType!=='official_domestic_product_page'||fact.sourceUrl!==formula?.sourceUrl||
  targetRestriction.test(fact.quote))return {target:null,hold:true};
 // Known descriptive value but missing current validation or a required
 // texture for a stricter target profile: leave the optional fact unconfirmed.
 return {target:null,hold:false};
}
function assess({id,listing:p,formula:f,hash,evidence:e,resolved,alternate,functionalReviewRecord,now=Date.now()}={}){
 const hold=reason=>({review:null,reason});
 if(!p||!f||!nonempty(id)||!nonempty(hash)||!nonempty(p.brand)||!nonempty(f.name)||p.id!==id||p.name!==f.name||p.category!==f.category||p.officialUrl!==f.sourceUrl||!isHttps(f.sourceUrl)||!volumeCompatible(p.volume,f.volume)||(p.sourceMarket&&p.sourceMarket!=='KR'))return hold('daily_identity_or_source_review');
 if(!Object.hasOwn(scopes,f.category)||scopeCheck(p)||scopeCheck({...p,name:f.name})||availability(p,e))return hold('daily_scope_or_availability_review');
 if(!Array.isArray(f.ingredients)||!f.ingredients.length||f.ingredients.some(x=>!nonempty(x))||!current(f.checkedAt,now))return hold('daily_current_formula_review');
 if((e&&(e.lookupId!==id||e.formulaHash!==hash))||blocker(e)||blocker(alternate))return hold('identity_safety_or_source_review');
 const r=resolved??facts.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate,now});
 if(['canonical_identity_mismatch','declared_formula_conflict','existing_fact_conflict'].includes(r.reason)||r.graded?.conflicts?.some(k=>['facialUse','useDirections','role','routineFormat','precautions','skinTarget','format'].includes(k)))return hold('identity_safety_or_source_review');
 if(caution.classifyCautionNotes({formula:f,evidence:e}).status==='unresolved_review')return hold('unresolved_caution_note_review');
 const func=functional.classifyFunctional({id,hash,evidence:e,reviewRecord:functionalReviewRecord});
 const sun=f.category==='sunscreen';
 if(sun?functional.functionalGap(func,{isSun:true}):!practical.ordinaryFunctional(func))return hold('functional_review');
 // Keep previous higher-risk active review, not an inferred adverse reaction.
 if(f.ingredients.some(x=>specialIngredient.test(clean(x)))||functional.additionalActiveReview(f.ingredients.map(clean)))return hold('active_or_ingredient_review');
 const o=e?.observations??{},raw=e?.facts??{},k=r.facts??{},cleanser=f.category==='cleanser';
 const protection=k.sunProtection?.value,protectionGrade=r.graded?.descriptive?.sunProtection;
 if(sun&&(!protection||!/^(?:[1-9]|[1-4]\d|50\+?)$/.test(protection.spf??'')||!/^\+{1,4}$/.test(protection.pa??'')||protectionGrade?.tier!=='A'||protectionGrade.link!=='canonical_record'||r.graded.conflicts.includes('sunProtection')))return hold('official_spf_pa_review');
 const claims=[f.name,o.officialClaim,o.officialFormat,o.officialCaution,o.officialCautionQuote,o.internalCaution,o.caution,o.ingredientCaution,o.existingFormulaCaution,...functional.functionalClaimText(o),raw.role?.quote,raw.useDirections?.quote,raw.useDirections?.value,k.role?.quote,k.useDirections?.quote,k.useDirections?.value].filter(nonempty).join(' ');
 if(/(?:몸|바디|보디|신체|전신|눈가|입술|두피|손|발|유아|영유아)\s*전용|\bbody[ _-]*only\b/iu.test(claims))return hold('facial_scope_conflict');
 if(special.test(claims)||(cleanser&&/익스폴(?:레|리)이팅|익스폴리에이팅|\bexfoliating\b/iu.test(f.name))||(sun&&/선스틱|선스프레이|선쿠션|선파우더|선미스트|sunstick|sun spray|sun powder/iu.test(f.name)))return hold('special_use_outside_daily_scope');
 if(cleanser&&separateCleanser.test(claims))return hold('cleanser_subtype_review');
 // Optional details never become mandatory merely because absent. Explicit
 // contradictory information, including an unverified value, isn't ignored.
 for(const doc of [raw,k]){
  if(doc.facialUse&&doc.facialUse.value!=='face')return hold('facial_scope_conflict');
  if(doc.role&&doc.role.value!==(cleanser?'cleansing':sun?'uv_protection':'hydration'))return hold('daily_role_conflict');
  if(doc.routineFormat&&!(cleanser?['foam','gel','rinse_off']:['leave_on']).includes(doc.routineFormat.value))return hold('daily_format_conflict');
  if(doc.precautions&&doc.precautions.value!=='ordinary_use_precautions')return hold('precautions_review');
  const use=[text(doc.useDirections?.value),text(doc.useDirections?.quote)].join(' ');
  if(cleanser?noRinse.test(use):rinse.test(use)&&!noRinse.test(use))return hold('daily_directions_conflict');
 }
 if(dailyTarget({id,formula:f,hash,evidence:e,now}).hold)return hold('target_fact_review');
 return {reason:null,review:{version:VERSION,lookupId:id,formulaHash:hash,sourceUrl:f.sourceUrl,
  faceBasis:k.facialUse?.value==='face'?'reviewed_face':'verified_daily_category_inference',
  roleBasis:k.role?'reviewed_role':'verified_daily_category_inference',
  format:cleanser?'rinse_off_category_inference':'leave_on_category_inference',
  directionsBasis:k.useDirections?'reviewed_directions':'not_required_for_daily_eligibility',
  volumeBasis:nonempty(f.volume)&&nonempty(p.volume)?'verified_match':'not_required_for_daily_eligibility',
  functionalLabelStatus:func.status,cautionIngredients:dailyCautions(f.ingredients),
  ...(sun?{sunProtection:{spf:protection.spf,pa:protection.pa},sunProtectionBasis:"reviewed_official_label"}:{}),
  measuredPerformance:false,measuredTolerability:false,
  limitations:'검수된 국내 제품군·전성분 기준의 일반 성인 데일리 기본관리 후보. 실제 사용감, 세정력, 수분감, 개인 내약성 및 효능은 미확인.'}};
}
function buildRecord(args){
 const {id,listing:p,formula:f,hash,evidence:e,alternate,now=Date.now()}=args;
 const resolved=args.resolved??facts.resolveBasicCareFacts({id,formula:f,hash,evidence:e,alternate,now});
 const {review}=assess({...args,resolved});
 if(!review)return null;
 const {target}=dailyTarget({id,formula:f,hash,evidence:e,now});
 const expanded=target&&target.bands.some(b=>b!=='dry');
 return {lookupId:id,formulaHash:hash,status:'reviewed_basic',name:f.name,volume:nonempty(f.volume)?f.volume:nonempty(p.volume)?p.volume:null,sourceUrl:f.sourceUrl,
  checkedAt:f.checkedAt,sourceClass:resolved.alternateUsed?'reviewed_domestic_alternate_sources':'official_domestic_product_page',
  manufacturerPurpose:resolved.facts.role?.quote??'검수된 제품군에 따른 데일리 기본관리 분류 (효능 실측 아님)',
  ...(resolved.alternateUsed?{evidenceSources:facts.basicCareFactProvenance(resolved.facts,resolved.graded)}:{}),
  hydrationLevel:null,texture:null,tolerability:'unconfirmed',sensitivitySafe:false,
  scope:expanded?reviewEvidence.targetScopeBySlot[f.category==='moisturizer'?'cream':f.category]:target||args.legacyDryScope===true?scopes[f.category]:reviewEvidence.dailyScopeBySlot[f.category==='moisturizer'?'cream':f.category],
  ...(expanded?{skinTargetReview:target}:{}),limitations:review.limitations,dailyReview:review};
}
module.exports={VERSION,assess,buildRecord,volumeCompatible,dailyTarget};
