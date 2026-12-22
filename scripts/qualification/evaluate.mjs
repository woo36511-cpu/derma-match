import { manualApprovalReviewReason } from './manualApprovalReview.mjs';
import { readUsageProfile } from './cleanserUsageProfile.mjs';
import functionalReview from '../../src/utils/qualificationFunctionalReview.js';
import functionalRecords from '../../src/utils/qualificationFunctionalReviewRecords.js';
import { createHash } from 'node:crypto';
import qualificationAvailabilityBlocked from '../../src/utils/qualificationAvailabilityBlocked.js';
import sameReviewedProductPage from '../../src/utils/sameReviewedProductPage.js';
import isReviewedInternalFit from '../../src/utils/reviewedInternalFit.js';
import { holisticReview } from './holisticReview.mjs';
import factContract from '../../src/utils/basicCareEvidenceFacts.js';
import qualificationEvidenceBlocker from '../../src/utils/qualificationEvidenceBlocker.js';

export const RULE_VERSION = 'qualification-draft-v1';
const categories = new Set(['cleanser','toner','serum','moisturizer','sunscreen']);
const normalize = s => String(s).normalize('NFKC').trim();
const bare = s => normalize(s).replace(/\s*\([\d,.\s]+(?:ppm|%)\)\s*$/iu,'');
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const https = s => { try { return new URL(s).protocol === 'https:'; } catch { return false; } };
export const fingerprint = f => createHash('sha256').update(JSON.stringify([
  f.name,f.category,f.volume,f.sourceUrl,f.ingredients
])).digest('hex');
const ingredientRules = {
  humectants: /^(글리세린|부틸렌글라이콜|프로판다이올|베타인|판테놀|소듐하이알루로네이트|하이알루로닉애씨드)$/u,
  emollients: /^(스쿠알란|미네랄오일|카프릴릭\/카프릭트라이글리세라이드|세테아릴알코올)$/u,
  barrierRelated: /^(세라마이드[\p{L}]+|콜레스테롤|피토스핑고신)$/u,
  soothingRelated: /^(판테놀|알란토인|베타-글루칸|약모밀추출물)$/u,
  toneRelated: /^(나이아신아마이드|트라넥사믹애씨드|알파-알부틴|아스코빅애씨드|소듐아스코빌포스페이트|마그네슘아스코빌포스페이트)$/u,
  cleansingAbsorbents: /^(카올린|벤토나이트|숯가루|일라이트|몬모릴로나이트)$/u,
  cautionSignals: /^(향료|티트리잎오일|4-터피네올|석시닉애씨드|살리실릭애씨드|살리실산|글라이콜릭애씨드|레티놀|레티날|에탄올|변성알코올)$/u,
};
const templates = {
  dry_rich: { hydrationLevel: 3, texture:'rich', skinTypes:['건성'], hydrationSupport:5, lightweightFit:2 },
  normal_medium: { hydrationLevel: 5, texture:'medium', skinTypes:['중성'], hydrationSupport:4, lightweightFit:5 },
  combination_light: { hydrationLevel: 6, texture:'light', skinTypes:['중성','복합성'], hydrationSupport:3, lightweightFit:7 },
  oily_rinse: { hydrationLevel: 8, texture:'medium', skinTypes:['지성','복합성'], hydrationSupport:0, lightweightFit:5 },
  dry_rich_rinse: { hydrationLevel: 3, texture:'rich', skinTypes:['건성'], hydrationSupport:0, lightweightFit:2 },
  dry_medium_rinse: { hydrationLevel: 4, texture:'medium', skinTypes:['건성'], hydrationSupport:0, lightweightFit:5 },
  normal_rinse: { hydrationLevel: 5, texture:'medium', skinTypes:['중성'], hydrationSupport:0, lightweightFit:5 },
  combination_rinse: { hydrationLevel: 6, texture:'light', skinTypes:['중성','복합성'], hydrationSupport:0, lightweightFit:7 },
};
const required = ['facialUse','useDirections','texture','tolerabilityReview'];
const caution = ['처음에는 좁은 부위에 소량 사용하고 따가움·붉어짐 등이 나타나면 중단하세요.'];
const excludedName = /클렌징\s*밤|\bcleansing[\s-]*balm\b|두피|핸드크림|바디\s*전용|유아용|키즈/iu;

// Evidence is supplied by a trusted, separate product-evidence reviewer/collector.
// This checks its contract, not the authenticity of a remote page or a study.
function evidenceItem(e, key, f, hash) {
  const x = e?.facts?.[key];
  return e?.formulaHash === hash && e?.lookupId && x?.sourceUrl === f.sourceUrl &&
    x?.sourceType === 'official_domestic_product_page' && x?.verification === 'reviewed' &&
    typeof x.quote === 'string' && x.quote.trim() &&
    Number.isFinite(Date.parse(x.checkedAt)) && typeof x.value !== 'undefined' ? x : null;
}

// Reuse the same verified alternate-source contract used by basic-care planner/runtime.
 // Only descriptive fields may be supplemented; safety, fit estimates, and efficacy
 // still require their existing canonical evidence. Never replace a canonical fact.
export function qualificationFactResolver({lookupId,formula:f,hash,evidence:e,alternate,now=Date.now()}) {
  const canonical=key=>e?.lookupId===lookupId ? evidenceItem(e,key,f,hash) : null;
  if(!alternate)return {get:canonical,conflict:false};
  const resolved=factContract.resolveBasicCareFacts({id:lookupId,formula:f,hash,evidence:e,alternate,now});
  const fields=new Set(['facialUse','useDirections','role','texture','skinTarget','routineFormat','precautions']);
  const conflict=['canonical_identity_mismatch','declared_formula_conflict','existing_fact_conflict'].includes(resolved.reason) ||
    (!resolved.reason && resolved.graded.conflicts.some(key=>fields.has(key)));
  const get=key=>{
    const primary=canonical(key);
    if(primary||conflict||resolved.reason||!fields.has(key)||Object.hasOwn(e?.facts??{},key))return primary;
    const fact=resolved.facts[key];
    if(!fact)return null;
    const grade=resolved.graded.fields[key]?.find(x=>x.sourceUrl===fact.sourceUrl&&x.quote===fact.quote&&x.link==='declared_formula_match'&&['A','B'].includes(x.tier));
    return grade?{...fact,evidenceTier:grade.tier,evidenceLink:grade.link}:null;
  };
  return {get,conflict};
}
export function evaluate({lookupId, listing, formula:f, existing, evidence:e, alternate, functionalReviewRecord, excluded=false, scopeIssue=null, now=Date.now(), allowUnknownTexture=true, includeCleanserUsage=false}) {
  const base = {lookupId,ruleVersion:RULE_VERSION};
  const stop = (status,gaps,extra={}) => ({...base,status,gaps,...extra});
  if (!listing || !f) return stop('hold',['missing_listing_or_formula']);
  if (excluded || scopeIssue || excludedName.test(listing.name) || qualificationAvailabilityBlocked(listing,e) ||
      (listing.sourceMarket && listing.sourceMarket !== 'KR') || !categories.has(listing.category))
    return stop('excluded',['out_of_scope_or_discontinued']);
  if (listing.id !== lookupId || listing.name !== f.name || listing.category !== f.category ||
      (Boolean(listing.volume)&&Boolean(f.volume)&&listing.volume !== f.volume) || listing.officialUrl !== f.sourceUrl || !https(f.sourceUrl) ||
      !Number.isFinite(Date.parse(f.checkedAt)) || !Array.isArray(f.ingredients) || !f.ingredients.length ||
      f.ingredients.some(x => typeof x !== 'string' || !x.trim())) return stop('hold',['formula_identity_mismatch']);
  const hash = fingerprint(f);
  base.formulaHash = hash;
  // Volume is still required for a scored or experience-linked profile. An
  // exact verified identity without a size may be reviewed by the daily route.
  if(!listing.volume||!f.volume){const veto=qualificationEvidenceBlocker(e);return stop('hold',veto?[veto]:['strict_volume_unverified']);}
  const signals = Object.fromEntries(Object.entries(ingredientRules).map(([k,re]) => [k,f.ingredients.filter(x => re.test(bare(x)))]));
  const facts = {name:f.name,volume:f.volume,category:f.category,sourceUrl:f.sourceUrl,checkedAt:f.checkedAt,
    ingredientCount:f.ingredients.length,ingredients:f.ingredients,hydrationSignal:f.hydrationSignal ?? null,
    disclosedAmounts:f.ingredients.filter(x=>/\([\d,.\s]+(?:ppm|%)\)/iu.test(x)),
    // Ingredient presence only; the function classifications below are not product efficacy.
    matchedIngredientNames:signals};
  const estimates = { hydration:signals.humectants.length ? '보습 관련 성분 함유; 실제 수분감 미확인' : '미확인',
    activeRoles: ['toneRelated','soothingRelated','barrierRelated','cleansingAbsorbents'].filter(k=>signals[k].length),
    texture:'미확인', irritation:signals.cautionSignals.length ? '개별 성분 주의 신호; 실제 자극도 미확인' : '실제 자극도 미확인',
    hydrationLevel:null, sensitivitySafe:false };
  const cleanserUsageProfile = includeCleanserUsage ? readUsageProfile({lookupId,formula:f,evidence:e,hash,now}) : null;
  const details = {facts,estimates,...(cleanserUsageProfile && {cleanserUsageProfile})};
  const functional=functionalReview.classifyFunctional({id:lookupId,hash,evidence:e,reviewRecord:functionalReviewRecord??functionalRecords[lookupId]});
  const functionalBlock=functionalReview.functionalGap(functional,{isSun:f.category==='sunscreen'});
  const hardVeto=qualificationEvidenceBlocker(e);
  if (existing?.catalogAudit?.status === 'reviewed') {
    const locked = same(existing.fullIngredients,f.ingredients) && existing.name===listing.name && existing.volume===f.volume &&
      existing.brand===listing.brand && sameReviewedProductPage(existing.link,f.sourceUrl) && existing.category===(f.category==='moisturizer'?'cream':f.category);
    if(locked&&hardVeto)return stop('hold',[hardVeto],{...details,existingReviewRequired:true});
    return stop(locked?'existing_reviewed':'hold',locked?[]:['existing_profile_identity_or_formula_changed'],functional.status==='source_conflict'||functional.pendingIdentityReview?{...details,functionalRecheck:functionalBlock}:details);
  }
  const manualReview=manualApprovalReviewReason(lookupId,hash);
  if(hardVeto)return stop('hold',[hardVeto,...(manualReview?[manualReview]:[])],details);
  const {get,conflict}=qualificationFactResolver({lookupId,formula:f,hash,evidence:e,alternate,now});
  if(conflict)return stop('hold',['alternate_source_conflict_review',...(manualReview?[manualReview]:[])],details);
  const gaps = required.filter(k=>!get(k));
  if(manualReview)gaps.push(manualReview);
  if(functionalBlock)gaps.push(functionalBlock);
  if (get('facialUse')?.value !== 'face') gaps.push('adult_face_use_unconfirmed');
  if (!String(get('useDirections')?.value??'').trim()) gaps.push('usage_unconfirmed');
  if (get('tolerabilityReview')?.value !== 'general_use_no_unresolved_signal') gaps.push('tolerability_review_incomplete');
  const isSun = f.category === 'sunscreen';
  const isCleanser = f.category === 'cleanser';
  const role = get('role')?.value;
  const internal = e?.facts?.fitBand;
  const reviewedFit = e?.lookupId===lookupId && e.formulaHash===hash && internal?.sourceUrl===f.sourceUrl &&
    Number.isFinite(Date.parse(internal?.checkedAt)) && isReviewedInternalFit(internal,hash) &&
    internal.basisFields.every(k=>get(k)) ? internal : null;
  const fitFact = get('fitBand') ?? reviewedFit;
  const fit = fitFact?.value;
  const t = Object.hasOwn(templates,fit) ? templates[fit] : null;
  const texture = get('texture')?.value;
  if (!['light','medium','rich'].includes(texture)) gaps.push('texture_fit_unconfirmed');
  if ((signals.cautionSignals.length || functionalReview.additionalActiveReview(f.ingredients)) && get('riskResolution')?.value !== 'reviewed_general_use_with_cautions') gaps.push('ingredient_caution_review');
  // No automatic special-treatment claims from ingredient presence, no pad-to-toner substitution.
  if (f.category==='toner' && /패드|\bpad\b/iu.test(f.name)) gaps.push('pad_routine_compatibility_review');
  if (!isSun && !isCleanser && signals.toneRelated.some(x=>/트라넥사믹애씨드|알파-알부틴/u.test(x))) gaps.push('functional_addon_review');
  let sunProtection;
  if (isSun) {
    sunProtection=get('sunProtection')?.value;
    if (!/^(?:[1-9]|[1-4]\d|50\+?)$/.test(sunProtection?.spf??'') || !/^\+{1,4}$/.test(sunProtection?.pa??'')) gaps.push('official_spf_pa_unconfirmed');
    if (role!=='uv_protection') gaps.push('official_uv_role_unconfirmed');
  } else {
    if (!t || t.texture!==texture || (isCleanser ? !fit?.endsWith('_rinse') : fit?.endsWith('_rinse'))) gaps.push('hydration_and_finish_fit');
    if (role !== (isCleanser?'cleansing':'hydration')) gaps.push('official_basic_role_unconfirmed');
    const rinseReview = {oily_rinse:'reviewed_for_oily_no_tightness',dry_rich_rinse:'reviewed_for_dry_rinse',dry_medium_rinse:'reviewed_for_dry_rinse',normal_rinse:'reviewed_for_normal_rinse',combination_rinse:'reviewed_for_combination_rinse'};
    if (isCleanser && (!Object.hasOwn(rinseReview,fit) || get('rinseComfort')?.value!==rinseReview[fit])) gaps.push('post_rinse_comfort_unconfirmed');
    if (!isCleanser && !signals.humectants.length && !signals.emollients.length) gaps.push('hydration_formula_support');
  }
  // Preserve all earlier unresolved recheck requirements until explicitly resolved.
  if (existing?.catalogAudit?.status==='recheck_hold') {
    gaps.push('existing_recheck_hold_requires_explicit_resolution');
  }
  // An independent ordinary-care route needs explicit official target, format and
  // precautions, not a synthetic fitBand/tolerability claim. It cannot rescue a
  // prior hold or a special-use, mismatched or high-caution product.
  if (gaps.length && !manualReview && !functionalBlock && !existing && e?.lookupId===lookupId && e.formulaHash===hash &&
      ['skinTarget','routineFormat','precautions'].every(k=>get(k))) {
    const holistic=holisticReview({lookupId,listing,formula:f,hash,evidence:e,get,existing,now,allowUnknownTexture,functionalReviewRecord:functionalReviewRecord??functionalRecords[lookupId]});
    if(holistic.status==='ready_for_review')return stop('ready_for_integration',[],{...details,estimates:{...estimates,hydrationLevel:holistic.draft.hydrationLevel,texture:holistic.draft.texture,careProfile:holistic.draft.careProfile},draft:holistic.draft});
  }
  if (gaps.length) return stop('hold',[...new Set(gaps)],details);
  const category=f.category==='moisturizer'?'cream':f.category;
  const careProfile={hydrationSupport:isSun?0:t.hydrationSupport,lightweightFit:isSun?0:t.lightweightFit,
    soothingSupport:0,congestionSupport:0,barrierSupport:0};
  const evidenceKeys=[...new Set([...required,'role','fitBand','riskResolution','rinseComfort','sunProtection'])];
  const basis=Object.fromEntries(evidenceKeys.map(k=>[k,k==='fitBand'?fitFact:get(k)]).filter(([,x])=>x));
  const draft={lookupId,name:f.name,brand:listing.brand,category,volume:f.volume,usageArea:'face',
    ...(isSun?{sunProtection}:{hydrationLevel:t.hydrationLevel}),texture,
    concerns:isSun?[]:[role],ingredients:[...new Set(Object.values(signals).flat())],fullIngredients:f.ingredients,
    careProfile,skinTypes:isSun?['중성']:t.skinTypes,shortReason:'공식 용도 및 제형에 근거한 보수적 비교 후보',
    caution,sensitivitySafe:false,beginnerFriendly:signals.cautionSignals.length===0&&!functionalReview.additionalActiveReview(f.ingredients),link:f.sourceUrl,
    usageType:category,usage:{when:'공식 사용법에 따름',howToUse:[get('useDirections').value],caution},
    catalogAudit:{status:'reviewed',reviewedAt:String(get('useDirections').checkedAt).slice(0,10),formulaStatus:'domestic_official',
      careProfileSource:'internal_conservative_assessment',careProfileNote:'공식 동일 제품 용도·제형·적합도 근거를 보수적 내부 템플릿으로 변환. 임상 효능 및 자극 확률이 아님.',
      qualificationRuleVersion:RULE_VERSION,formulaHash:hash,assessmentBasis:basis,fitAssessmentKind:reviewedFit?'reviewed_internal_estimate':'reviewed_official_basis', measuredHydration:false, measuredTolerability:false, unknownScorePolicy:'zero ranking contribution, not zero efficacy'}};
  return stop('ready_for_integration',[],{...details,estimates:{...estimates,hydrationLevel:isSun?null:t.hydrationLevel,texture,careProfile},draft});
}

export function evaluateBatch({listings,formulas,approvals=[],evidenceById={},alternateEvidenceById={},scopeCheck=()=>null,allowUnknownTexture=true,includeCleanserUsage=false}) {
  const byId=new Map();
  for(const p of listings.products){if(byId.has(p.id)) throw Error(`Duplicate listing: ${p.id}`);byId.set(p.id,p);}
  const existing=new Map();
  for(const p of approvals){if(existing.has(p.lookupId)) throw Error(`Duplicate approval: ${p.lookupId}`);existing.set(p.lookupId,p);}
  const excluded=new Set((listings.discontinued??[]).map(p=>p.id));
  return Object.keys(formulas).sort().map(lookupId=>evaluate({lookupId,listing:byId.get(lookupId),formula:formulas[lookupId],
    existing:existing.get(lookupId),evidence:evidenceById[lookupId],alternate:alternateEvidenceById[lookupId],excluded:excluded.has(lookupId),scopeIssue:scopeCheck(byId.get(lookupId)),allowUnknownTexture,includeCleanserUsage}));
}
