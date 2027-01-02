import fs from "fs";
import path from "path";
import {createHash} from "crypto";
import {buildPriorityQueue} from "../../scripts/qualification/approvalQueue.mjs";
import {proposeBasicCareApprovals} from "../../scripts/qualification/proposeBasicCareApprovals.mjs";
import registry from "../data/basicCareRecommendationApprovals.json";
import baseListings from "../data/routineLookupProducts.json";
import expansion from "../data/routineLookupExpansion.json";
import retail from "../data/retailRoutineLookup.json";
import listedSources from "../data/listedFormulaSources.json";
import qualificationListings from "./qualificationListings";
import reviewEvidence from "./basicCareReviewEvidence";
import alternateEvidence from "../data/basicCareAlternateEvidence.json";
import factContract from "./basicCareEvidenceFacts";
import formulas from "../data/verifiedRoutineFormulas.json";
import archive from "../data/formulaRecheckArchive.json";
import evidence from "../data/catalogQualificationEvidence.json";
import approvals from "../data/catalogRecommendationApprovals.json";
import reviews from "../../scripts/qualification/basic-care-category-reviews.json";
import {products} from "../data/products";
import {getProductById} from "./productCatalog";
import {getRoutineLookupProduct,getCanonicalRoutineProductId,getListedExperienceReference} from "./routineLookup";
import {readOfficialFormula} from "../services/officialCosmetics";
import {expandedBasicCareKnownBlocker} from "./basicCareSlotPolicy";
import {selectReviewedBasicCare} from "./basicCareApprovedOptions";
import {getRecheckExperienceProducts} from "./recheckProductExperience";

const fingerprint=async f=>createHash("sha256").update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest("hex");
const norm=x=>String(x??"").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
const inputs={safety:{blocked:false},context:{isSensitive:false,troubleScore:0,mainConcern:"dehydration",level:3},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}};
const confirmation={adult:true,dry:true,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[]};
test("actual catalog: append-only basic proposals pass real runtime and exact experience identity",async()=>{
 const now=Date.now(),before=JSON.stringify({registry,formulas,evidence,approvals,reviews,alternateEvidence});
 const select=records=>selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now});
 const selectTarget=(records,band)=>selectReviewedBasicCare({inputs:{...inputs,context:{...inputs.context,level:({dry:3,balanced:5,oily:8})[band],mainConcern:band==='oily'?'oiliness':'none'}},confirmation:{...confirmation,dry:band==='dry'},records,fingerprint,now});
 const occupiedCheck=(id,f)=>{
  const resolved=getRoutineLookupProduct(id),canonical=getCanonicalRoutineProductId(id);
  return Boolean(getProductById(id)||!resolved||String(resolved.id)!==id||(canonical!=null&&String(canonical)!==id)||products.some(x=>norm(x.name)===norm(f.name)&&norm(x.volume)===norm(f.volume)));
 };
 const experienceCheck=async (p,f)=>{
  const used=getRecheckExperienceProducts([{id:p.id,reaction:"comfortable"}],[],{[p.id]:{status:"consistent"}});
  const never=getRecheckExperienceProducts([{id:p.id}],[],{[p.id]:{status:"never_used"}});
  return used.length===1&&used[0].id===p.id&&used[0].volume===f.volume&&!!used[0].catalogFormula&&await fingerprint(used[0].catalogFormula)===p.formulaHash&&never.length===0;
 };
 const proposalArgs={registry,formulas,evidenceById:evidence,strictApprovals:approvals,categoryReviews:reviews,alternateEvidenceById:alternateEvidence,occupiedCheck,select,selectTarget,experienceCheck,now};
 const previous=await proposeBasicCareApprovals(proposalArgs);
 const practicalResult=await proposeBasicCareApprovals({...proposalArgs,allowPractical:true});
 const experienceUnavailableCheck=async p=>{const used=getRecheckExperienceProducts([{id:p.id}],[],{[p.id]:{status:"consistent"}});return used.length===1&&!used[0].experienceLookupId&&!used[0].catalogFormula;};
 // Replay the exact authorized December 21 cohort; the former five-record
 // proposal is a subset. The immutable identity manifest excludes seven later proposals.
 const authorized=registry.records.slice(5,227);
 expect(authorized).toHaveLength(222);
 expect(new Set(authorized.map(p=>p.lookupId)).size).toBe(222);
 expect(createHash("sha256").update(JSON.stringify(authorized.map(p=>[p.lookupId,p.formulaHash]))).digest("hex")).toBe("01bf8de9eaf0b6fbbf8a3b7dc3dea03a5b0e9447deac0c115038cc2f06490f10");
 const authorizedIds=new Set(authorized.map(p=>p.lookupId));
 const preCohort={...registry,records:registry.records.filter(p=>!authorizedIds.has(p.lookupId))};
 const replay=await proposeBasicCareApprovals({...proposalArgs,registry:preCohort,allowPractical:true,allowDailyMinimum:true,listings:qualificationListings(baseListings,expansion,retail,listedSources),occupiedProducts:products,experienceUnavailableCheck});

 const bands=["dry","balanced","oily"];
 // Replay original approved records against their retained exact formula, not
 // against a fabricated active state. Separately test the real current runtime.
 const originalFormulas={...formulas};
 const held=new Set();
 for(const record of [...authorized,...registry.records.slice(227,242)]){
  if(formulas[record.lookupId])continue;
  const id=record.lookupId,row=archive.products[id];
  expect(row).toMatchObject({eligibility:"review_only",currentlyActive:false});
  expect(row.latestRecheck.reason).toBe("full_formula_or_identity_unconfirmed");
  expect(row.versions[row.latestRecheck.previousEvidenceHash].previousVerified).toBeDefined();
  const matches=[];
  for(const v of Object.values(row.versions))if(v.previousVerified&&await fingerprint(v.previousVerified)===record.formulaHash)matches.push(v.previousVerified);
  expect(matches.length).toBeGreaterThan(0);
  const original=matches.find(f=>f.checkedAt===record.checkedAt)??matches[0];
  expect(original).toMatchObject({name:record.name,volume:record.volume,sourceUrl:record.sourceUrl});
  originalFormulas[id]=original;
  held.add(id);
 }
 const historicalArgs=(formulaData)=>({
  ...proposalArgs,formulas:formulaData,
  select:records=>selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now,formulaData}),
  selectTarget:(records,band)=>selectReviewedBasicCare({inputs:{...inputs,context:{...inputs.context,level:({dry:3,balanced:5,oily:8})[band],mainConcern:band==='oily'?'oiliness':'none'}},confirmation:{...confirmation,dry:band==='dry'},records,fingerprint,now,formulaData}),
  experienceCheck:async(p,f)=>{
   if(!held.has(p.id))return experienceCheck(p,f);
   const product=getRoutineLookupProduct(p.id);
   expect(product).toMatchObject({id:p.id,volume:f.volume,officialUrl:f.sourceUrl});
   // Only the synchronous historical experience read sees the fixture;
   // keep real live recommendation and experience maps untouched.
   formulas[p.id]=f;
   let used;
   try{used=getRecheckExperienceProducts([{id:p.id,reaction:"comfortable"}],[],{[p.id]:{status:"consistent"}});}
   finally{delete formulas[p.id];}
   expect(readOfficialFormula(null,product,now)).toBeNull();
   return used.length===1&&used[0].id===p.id&&used[0].volume===f.volume&&!!used[0].catalogFormula&&await fingerprint(used[0].catalogFormula)===p.formulaHash;
  }
 });
 // Five exact domestic rechecks preserve the immutable authorized snapshot.
 // Verify the original fingerprint and date first; only the historical fixture
 // uses the approval-time checkedAt. Live proposals must carry the true new date.
 const recheckedDec21={
  "listed:770acc5977d3969eab1f6e7c":{"checkedAt":"2026-12-14T11:48:00+09:00","recheckedAt":"2027-01-01T21:51:28Z","formulaHash":"a99093c1c2aa8f38a51e4f09db504d59ab6c5e63dc4b35892af7d6ea8764d0f5"},
  "listed:d21eb8d8b6b46cc9deaffa0c":{"checkedAt":"2026-12-17T09:49:00+09:00","recheckedAt":"2027-01-01T13:45:04Z","formulaHash":"c90edf91b6dcae7c89897a17078550d11e8c1e4d27a205f7f249d4990538b660"},
  "listed:ad2c21b50aca72b095d2b402":{"checkedAt":"2026-12-16T08:42:00Z","recheckedAt":"2027-01-01T14:55:41Z","formulaHash":"fa3b6d191ba5bfb58955e01c98d4726a2c01a472da555f77c5e3f56f2e5c9801"},
  "listed:3e939419099ca5435bc38420":{"checkedAt":"2026-12-16T13:41:17.075Z","recheckedAt":"2027-01-02T00:43:43Z","formulaHash":"dd5933acf1667c72f652faca3fd198e0618aea57a244fb7b436d29eb61fb05e6"},
  "listed:ca5b02576eb692158cf96d56":{"checkedAt":"2026-12-16T13:41:17.075Z","recheckedAt":"2027-01-02T00:43:47Z","formulaHash":"32bc3025026246dc13ca45d7034c42541b6589f1755b1e25dba96a403ab764b1"}
 };
 const historicalDec21Formulas={...originalFormulas};
 for(const [id,proof] of Object.entries(recheckedDec21)){
  const recorded=authorized.find(record=>record.lookupId===id);
  expect(recorded).toMatchObject({checkedAt:proof.checkedAt,formulaHash:proof.formulaHash});
  expect(await fingerprint(originalFormulas[id])).toBe(proof.formulaHash);
  expect(Date.parse(originalFormulas[id].checkedAt)).toBeGreaterThanOrEqual(Date.parse(proof.checkedAt));
  historicalDec21Formulas[id]={...originalFormulas[id],checkedAt:proof.checkedAt};
 }
 for(const [id,proof] of Object.entries(recheckedDec21).filter(([id])=>formulas[id])){
  expect(Date.parse(formulas[id].checkedAt)).toBeGreaterThanOrEqual(Date.parse(proof.recheckedAt));
 }
 const historicalReplay=await proposeBasicCareApprovals({...historicalArgs(historicalDec21Formulas),registry:preCohort,allowPractical:true,allowDailyMinimum:true,listings:qualificationListings(baseListings,expansion,retail,listedSources),occupiedProducts:products,experienceUnavailableCheck});
 expect(historicalReplay.added.filter(p=>authorizedIds.has(p.lookupId))).toEqual(authorized);
 const assertHeld=async record=>{
  const id=record.lookupId;
  expect(formulas[id]).toBeUndefined();
  const product=getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,volume:record.volume,officialUrl:record.sourceUrl});
  expect(getListedExperienceReference(product)).toBeNull();
  expect(readOfficialFormula(null,product,now)).toBeNull();
  expect(await experienceUnavailableCheck({id})).toBe(true);
  expect(getRecheckExperienceProducts([{id}],[],{[id]:{status:"never_used"}})).toEqual([]);
 };
 const byBand=Object.fromEntries(await Promise.all(bands.map(async band=>[band,await selectTarget(registry.records,band)])));
 expect(replay.added.filter(p=>authorizedIds.has(p.lookupId))).toEqual(authorized.filter(r=>!held.has(r.lookupId)).map(record=>recheckedDec21[record.lookupId]?{...record,checkedAt:formulas[record.lookupId].checkedAt}:record));
 for(const record of authorized.filter(r=>held.has(r.lookupId))){
  await assertHeld(record);
  expect(bands.every(band=>!byBand[band].some(p=>p.id===record.lookupId))).toBe(true);
 }
 for(const record of authorized.filter(r=>!held.has(r.lookupId))){
  expect(record.formulaHash).toBe(await fingerprint(formulas[record.lookupId]));
  const allowed=record.skinTargetReview?.bands??(Object.values(reviewEvidence.dailyScopeBySlot).includes(record.scope)?bands:["dry"]);
  const actual=bands.filter(band=>byBand[band].some(p=>p.id===record.lookupId&&p.formulaHash===record.formulaHash));
  expect(actual.sort()).toEqual([...allowed].sort());
  const candidate=byBand[actual[0]].find(p=>p.id===record.lookupId);
  expect(candidate).toMatchObject({formulaHash:record.formulaHash,hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
  expect(await experienceCheck(candidate,formulas[record.lookupId])||Boolean(record.dailyReview&&await experienceUnavailableCheck(candidate))).toBe(true);
 }
 expect((await selectReviewedBasicCare({inputs,confirmation:{...confirmation,priorProductReaction:true},records:registry.records,fingerprint,now})).some(p=>authorizedIds.has(p.id))).toBe(false);
 expect((await selectReviewedBasicCare({inputs,confirmation:{...confirmation,sensitive:true},records:registry.records,fingerprint,now})).some(p=>authorizedIds.has(p.id))).toBe(false);
 console.log("DEC21_AUTHORIZED_222_REPLAY "+JSON.stringify({matched:authorized.length,historicalMatched:authorized.length,activeMatched:authorized.filter(r=>!held.has(r.lookupId)).length,held:authorized.filter(r=>held.has(r.lookupId)).length,mainApprovalEffect:"proposal_only",productionEffect:"none",bandCounts:Object.fromEntries(bands.map(band=>[band,byBand[band].filter(p=>authorizedIds.has(p.id)).length]))}));

 // Exact approved 12/22 subset from artifact 17475134081; seven unresolved
 // candidates deliberately remain outside this append-only proposal.
 const dec22=registry.records.slice(227,242);
 expect(dec22).toHaveLength(15);
 expect(createHash("sha256").update(JSON.stringify(dec22)).digest("hex")).toBe("b6233edeac81ad59edde2b60f43a5d24ca3120da15988fb26ea60146c8649ba7");
 const dec22Ids=new Set(dec22.map(p=>p.lookupId));
 expect(dec22Ids.size).toBe(15);
 const preDec22={...registry,records:registry.records.filter(p=>!dec22Ids.has(p.lookupId))};
 const replayDec22=await proposeBasicCareApprovals({...proposalArgs,registry:preDec22,allowPractical:true,allowDailyMinimum:true,listings:qualificationListings(baseListings,expansion,retail,listedSources),occupiedProducts:products,experienceUnavailableCheck});
 // The historical approval snapshot must remain immutable even after an
 // exact same-formula recheck. Check both historical and live proposals.
 const recheckedDec22={
  "listed:bd2ef031a94051945279f3db":{checkedAt:"2026-12-21T03:43:20Z",recheckedAt:"2027-01-01T11:54:53Z",formulaHash:"49ed1b69b5f48a500813a27922195829ddb9b6779edafe54a2769783fbc55bbb"},
  "listed:26dcabf5db4dd8d196f5c1a5":{checkedAt:"2026-12-21T15:49:34.000Z",recheckedAt:"2026-12-28T09:45:36Z",formulaHash:"388a16dcd3c9bfbf736a91ec11eff63b9d090cfbea658496c692ff64a2a977af"},
  "listed:c5fbfbab9ee2b2819a452f7d":{checkedAt:"2026-12-21T15:49:34.000Z",recheckedAt:"2026-12-28T09:45:36Z",formulaHash:"d28e946961918241625f31ef167bae0d89d90380818c5c191049f2847915e63a"}
 };
 const historicalFormulas={...originalFormulas};
 for(const [id,proof] of Object.entries(recheckedDec22)){
  const recorded=dec22.find(record=>record.lookupId===id);
  expect(recorded).toMatchObject({checkedAt:proof.checkedAt,formulaHash:proof.formulaHash});
  expect(await fingerprint(originalFormulas[id])).toBe(proof.formulaHash);
  expect(Date.parse(originalFormulas[id].checkedAt)).toBeGreaterThanOrEqual(Date.parse(proof.checkedAt));
  historicalFormulas[id]={...originalFormulas[id],checkedAt:proof.checkedAt};
 }
 for(const [id,proof] of Object.entries(recheckedDec22).filter(([id])=>formulas[id])){
  expect(Date.parse(formulas[id].checkedAt)).toBeGreaterThanOrEqual(Date.parse(proof.recheckedAt));
 }
 const historicalReplayDec22=await proposeBasicCareApprovals({...historicalArgs(historicalFormulas),registry:preDec22,allowPractical:true,allowDailyMinimum:true,listings:qualificationListings(baseListings,expansion,retail,listedSources),occupiedProducts:products,experienceUnavailableCheck});
 expect(historicalReplayDec22.added.filter(p=>dec22Ids.has(p.lookupId))).toEqual(dec22);
 expect(replayDec22.added.filter(p=>dec22Ids.has(p.lookupId))).toEqual(dec22.filter(r=>!held.has(r.lookupId)).map(record=>recheckedDec22[record.lookupId]?{...record,checkedAt:formulas[record.lookupId].checkedAt}:record));
 for(const record of dec22.filter(r=>held.has(r.lookupId))){
  await assertHeld(record);
  expect(bands.every(band=>!byBand[band].some(p=>p.id===record.lookupId))).toBe(true);
 }
 for(const record of dec22.filter(r=>!held.has(r.lookupId))){
  expect(record.formulaHash).toBe(await fingerprint(formulas[record.lookupId]));
  const actual=bands.filter(band=>byBand[band].some(p=>p.id===record.lookupId&&p.formulaHash===record.formulaHash));
  expect(actual.sort()).toEqual([...bands].sort());
  const candidate=byBand[actual[0]].find(p=>p.id===record.lookupId);
  expect(candidate).toMatchObject({formulaHash:record.formulaHash,hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
  expect(await experienceCheck(candidate,formulas[record.lookupId])||Boolean(record.dailyReview&&await experienceUnavailableCheck(candidate))).toBe(true);
 }
 expect((await selectReviewedBasicCare({inputs,confirmation:{...confirmation,priorProductReaction:true},records:registry.records,fingerprint,now})).some(p=>dec22Ids.has(p.id))).toBe(false);
 expect((await selectReviewedBasicCare({inputs,confirmation:{...confirmation,sensitive:true},records:registry.records,fingerprint,now})).some(p=>dec22Ids.has(p.id))).toBe(false);
 console.log("DEC22_AUTHORIZED_SUBSET_REPLAY "+JSON.stringify({matched:dec22.length,held:7,historicalMatched:dec22.length,activeMatched:dec22.filter(r=>!held.has(r.lookupId)).length,heldAfterRecheck:dec22.filter(r=>held.has(r.lookupId)).length,originallyUnapproved:7,mainApprovalEffect:"proposal_only",productionEffect:"none",bandCounts:Object.fromEntries(bands.map(band=>[band,byBand[band].filter(p=>dec22Ids.has(p.id)).length]))}));
 const result=await proposeBasicCareApprovals({...proposalArgs,allowPractical:true,allowDailyMinimum:true,listings:qualificationListings(baseListings,expansion,retail,listedSources),occupiedProducts:products,experienceUnavailableCheck});
 expect(result.added.slice(0,practicalResult.added.length)).toEqual(practicalResult.added);
 console.log("DAILY_MINIMUM_CENSUS "+JSON.stringify({verified:Object.keys(formulas).length,previous:practicalResult.added.length,current:result.added.length,daily:result.dailyAudit,blocked:result.dailyReviewResults.reduce((a,r)=>{a[r.reason]=(a[r.reason]??0)+1;return a;},{})}));
 console.log("PRACTICAL_BASIC_CARE_BEFORE_AFTER "+JSON.stringify({verified:Object.keys(formulas).length,before:{added:previous.added.length,blocked:previous.blocked.length,needsEvidence:previous.needsEvidence.length},after:{added:result.added.length,blocked:result.blocked.length,needsEvidence:result.needsEvidence.length},practical:result.practicalAudit,approvalEffect:"proposal_only"}));
 expect(result.registry.records.slice(0,registry.records.length)).toEqual(registry.records);
 expect(JSON.stringify({registry,formulas,evidence,approvals,reviews,alternateEvidence})).toBe(before);
 const legacyFunctionalIds=Object.keys(evidence).filter(id=>formulas[id]&&typeof evidence[id].observations?.functionalStatus==="string"&&evidence[id].observations.functionalStatus.trim());
 const apotheId="listed:d5c9f38df60393e5e18fd70a";
 expect(legacyFunctionalIds).toContain(apotheId);
 expect(result.added.filter(p=>legacyFunctionalIds.includes(p.lookupId))).toEqual([]);
 expect(result.blocked).toContainEqual({lookupId:apotheId,reason:"functional_identity_review_pending"});
 // Exercise the runtime with the previously proposed limited profile. This is
 // a regression-only object; no registry or actual approvals are written.
 const f=formulas[apotheId], e=evidence[apotheId];
 const unsafeTrial={lookupId:apotheId,formulaHash:await fingerprint(f),status:"reviewed_basic",name:f.name,volume:f.volume,sourceUrl:f.sourceUrl,checkedAt:e.facts.role.checkedAt,sourceClass:"official_domestic_product_page",manufacturerPurpose:e.facts.role.quote,hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false,scope:"general_adult_dry_basic_moisturizing_only",limitations:"Regression fixture only"};
 expect((await select([...registry.records,unsafeTrial])).some(p=>p.id===apotheId)).toBe(false);
 console.log("LEGACY_FUNCTIONAL_GUARD "+JSON.stringify({legacyFunctionalIds,blockedCandidate:apotheId,approvalEffect:"none"}));
 const old=await select(registry.records),after=await select(result.registry.records);
 const allAfter=[...after,...await selectTarget(result.registry.records,'balanced'),...await selectTarget(result.registry.records,'oily')];
 const bridged=qualificationListings(baseListings,expansion,retail,listedSources).products.filter(p=>p.id.startsWith('listed:')&&formulas[p.id]&&formulas[p.id].sourceUrl===p.officialUrl);
 expect(bridged.length).toBeGreaterThan(0);
 console.log('REALISTIC_BASIC_CARE_AUDIT '+JSON.stringify({listedVerifiedBridge:bridged.length,derivedCategoryReviews:Object.entries(formulas).filter(([id,f])=>reviewEvidence.deriveCategoryReview({id,formula:f,hash:createHash('sha256').update(JSON.stringify([f.name,f.category,f.volume,f.sourceUrl,f.ingredients])).digest('hex'),evidence:evidence[id],now})).length,proposed:result.added.map(p=>({id:p.lookupId,scope:p.scope,bands:p.skinTargetReview?.bands??(Object.values(reviewEvidence.dailyScopeBySlot).includes(p.scope)?['dry','balanced','oily']:['dry'])})),actualExistingDry:old.map(p=>p.id)}));
 expect(old.every(p=>after.some(q=>q.id===p.id&&q.formulaHash===p.formulaHash))).toBe(true);
 for(const p of result.added.filter(p=>Object.values(reviewEvidence.dailyScopeBySlot).includes(p.scope)))expect(allAfter.filter(q=>q.id===p.lookupId&&q.formulaHash===p.formulaHash).map(q=>q.formulaFit.band).sort()).toEqual(["balanced","dry","oily"]);
 for(const p of result.added){expect(allAfter.some(q=>q.id===p.lookupId&&q.formulaHash===p.formulaHash)).toBe(true);expect(p.sensitivitySafe).toBe(false);expect(p.hydrationLevel).toBeNull();}
 expect(await selectReviewedBasicCare({inputs,confirmation:{...confirmation,sensitive:true},records:result.registry.records,fingerprint,now})).toEqual([]);
 // Report actual resolver-filtered candidates, not another name-based catalog estimate.
 const knownBlockers={};
 for(const x of result.needsEvidence){
  const id=x.lookupId,f=formulas[id],e=evidence[id];
  const resolved=factContract.resolveBasicCareFacts({id,formula:f,hash:await fingerprint(f),evidence:e,alternate:alternateEvidence[id],now});
  const reason=expandedBasicCareKnownBlocker({slot:x.category,formula:f,evidence:{...e,facts:resolved.facts,observations:resolved.observations},directions:resolved.facts.useDirections?.value});
  if(reason)knownBlockers[id]=reason;
 }
 const groups=buildPriorityQueue(result,formulas,12,knownBlockers);
 expect(groups.every(g=>g.pending===g.actionable+g.deferredCount&&g.next.every(x=>!knownBlockers[x.lookupId]))).toBe(true);
 const knownCases=["lookup:bioderma:1263","lookup:bioderma:1329","lookup:numbuzin:20","lookup:bioderma:1433","lookup:manyo:1867"].filter(id=>result.needsEvidence.some(x=>x.lookupId===id));
 expect(knownCases.filter(id=>!knownBlockers[id])).toEqual([]);
 console.log("BASIC_CARE_PRIORITY_QUEUE "+JSON.stringify(groups));
 result.priorityQueue=groups;
 // Count actual field grades from the shared contract, never convert partial
 // evidence or fixture tests into production approvals.
 const grades={},gaps={};
 for(const [id,f] of Object.entries(formulas)){
  const c=grades[f.category]??={verifiedIds:0,S:0,A:0,B:0,C:0,D:0,limitedDescriptions:0,conflicts:0,sourceReviewPending:0};
  c.verifiedIds++;
  const resolved=factContract.resolveBasicCareFacts({id,formula:f,hash:await fingerprint(f),evidence:evidence[id],alternate:alternateEvidence[id],now});
  for(const items of Object.values(resolved.graded.fields))for(const x of items){c[x.tier]++;if(x.use==="limited_product_description"||x.link==="product_only")c.limitedDescriptions++;}
  if(["canonical_identity_mismatch","declared_formula_conflict","existing_fact_conflict"].includes(resolved.reason)||resolved.graded.conflicts.length)c.conflicts++;
  if(resolved.reason==="source_review_pending")c.sourceReviewPending++;
 }
 for(const x of result.needsEvidence){const g=gaps[x.category]??={};for(const field of x.missing)g[field]=(g[field]??0)+1;}
 const comparisons=await selectReviewedBasicCare({inputs:{...inputs,context:{...inputs.context,careNeeds:{lightTextureNeed:8}}},confirmation,records:result.registry.records,fingerprint,now});
 expect(new Set(comparisons.map(x=>x.id)).size).toBe(comparisons.length);
 expect(comparisons.map(x=>x.id).sort()).toEqual(after.map(x=>x.id).sort());
 for(const p of comparisons){
  expect(await experienceCheck(p,formulas[p.id])||Boolean(p.dailyReview&&await experienceUnavailableCheck(p))).toBe(true);
  expect(p.hydrationLevel).toBeNull();expect(p.texture).toBeNull();expect(p.sensitivitySafe).toBe(false);
  expect(p.comparison!=="description_matches_preference"||p.manufacturerFinish==="light").toBe(true);
 }
 const gradeAudit={grades,gaps,existingEligible:old.map(x=>x.id),proposed:result.added.map(x=>x.lookupId),comparison:comparisons.map(x=>({id:x.id,slot:x.slot,comparison:x.comparison,evidenceGrades:x.evidenceGrades})),mainApprovalEffect:"none",productionEffect:"none"};
 console.log("FIELD_EVIDENCE_INTEGRATED_AUDIT "+JSON.stringify(gradeAudit));
 result.fieldEvidenceAudit=gradeAudit;
 // Reuse actual selector runs already performed above: one census per band,
 // no extra proposal runs, and no change to approved records or rank scores.
 const policyAudit={formulaCount:Object.keys(formulas).length,registryCount:registry.records.length,
  approvedOrProposedBands:Object.fromEntries(bands.map(band=>{
   const existing=byBand[band], next=allAfter.filter(q=>q.formulaFit?.band===band);
   const slotRanks=rows=>{const counters={};return rows.map(p=>({id:p.id,formulaHash:p.formulaHash,slot:p.slot,rank:counters[p.slot]=(counters[p.slot]??0)+1,confidence:p.publicEvidence?.confidence??null}));};
   expect(existing.every(p=>next.some(q=>q.id===p.id&&q.formulaHash===p.formulaHash))).toBe(true);
   return [band,{before:slotRanks(existing),after:slotRanks(next)}];
  })),dailyReviewResults:result.dailyReviewResults,approvalEffect:"proposal_only",productionEffect:"none"};
 result.publicMinimumConfidenceAudit=policyAudit;
 console.log("PUBLIC_MINIMUM_CONFIDENCE_CENSUS "+JSON.stringify({formulaCount:policyAudit.formulaCount,registryCount:policyAudit.registryCount,proposed:result.added.length,bands:Object.fromEntries(bands.map(b=>[b,{before:policyAudit.approvedOrProposedBands[b].before.length,after:policyAudit.approvedOrProposedBands[b].after.length}]))}));
 const output=process.env.BASIC_CARE_PROPOSAL_PATH;
 console.log("BASIC_CARE_APPROVAL_PROPOSAL "+JSON.stringify({added:result.added.map(x=>({id:x.lookupId,name:x.name,formulaHash:x.formulaHash})),blocked:result.blocked.length,needsEvidence:result.needsEvidence.length,existing:old.length}));
 if(output){const resolved=path.resolve(output),relative=path.relative(process.cwd(),resolved);if(!relative.startsWith(".."+path.sep)||path.isAbsolute(relative))throw Error("Output must be outside checkout");fs.writeFileSync(resolved,JSON.stringify(result,null,2)+"\n",{flag:"wx"});}
});
test("synthetic reviewed facts open a proposal only after runtime and experience checks",async()=>{
 const id="lookup:fixture:basic",sourceUrl="https://example.com/basic",checkedAt="2026-12-05",now=Date.parse("2026-12-06T12:00:00Z");
 const f={name:"기본 보습 크림",category:"moisturizer",volume:"50ml",sourceUrl,checkedAt,ingredients:["정제수","글리세린","스쿠알란"],hydrationSignal:true};
 const h=await fingerprint(f),fact=value=>({value,quote:"synthetic fixture",sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",checkedAt});
 const e={lookupId:id,formulaHash:h,facts:{facialUse:fact("face"),useDirections:fact("얼굴에 펴 바름"),role:fact("hydration")}};
 const args={registry:{records:[]},formulas:{[id]:f},evidenceById:{[id]:e},occupiedCheck:()=>false,select:async records=>records.map(x=>({...x,id:x.lookupId})),experienceCheck:async()=>true,now};
 const result=await proposeBasicCareApprovals(args);expect(result.added).toHaveLength(1);
 expect((await proposeBasicCareApprovals({...args,registry:result.registry})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,select:async()=>[]})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,experienceCheck:async()=>false})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,occupiedCheck:()=>true})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,strictApprovals:[{lookupId:id,catalogAudit:{status:"recheck_hold"}}]})).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...args,evidenceById:{[id]:{...e,formulaHash:"stale"}}})).added).toHaveLength(0);
 const toner={...f,category:"toner"},th=await fingerprint(toner);
 const tArgs={...args,formulas:{[id]:toner},evidenceById:{[id]:{...e,formulaHash:th}}};
 expect((await proposeBasicCareApprovals(tArgs)).added).toHaveLength(0);
 expect((await proposeBasicCareApprovals({...tArgs,categoryReviews:{[id]:{lookupId:id,formulaHash:th,sourceUrl,reviewedAt:checkedAt,ordinaryUseConfirmed:true,unresolvedCautions:false,format:"leave_on",rinseOff:false,reviewNote:"Synthetic test only"}}})).added).toHaveLength(1);
});

test("published Manyo milk proposal equals actual planner output and retains exact experience identity",async()=>{
 const id="lookup:manyo:1000000395",f=formulas[id],now=Date.now(),record=registry.records.find(x=>x.lookupId===id);
 expect(record).toBeDefined();
 const previous={...registry,records:registry.records.filter(x=>x.lookupId!==id)};
 const select=records=>selectReviewedBasicCare({inputs,confirmation,records,fingerprint,now});
 const occupiedCheck=(key,formula)=>{const resolved=getRoutineLookupProduct(key),canonical=getCanonicalRoutineProductId(key);return Boolean(getProductById(key)||!resolved||String(resolved.id)!==key||(canonical!=null&&String(canonical)!==key)||products.some(x=>norm(x.name)===norm(formula.name)&&norm(x.volume)===norm(formula.volume)));};
 const experienceCheck=async (p,formula)=>{const used=getRecheckExperienceProducts([{id:p.id,reaction:"comfortable"}],[],{[p.id]:{status:"consistent"}});const never=getRecheckExperienceProducts([{id:p.id}],[],{[p.id]:{status:"never_used"}});return used.length===1&&used[0].id===p.id&&used[0].volume===formula.volume&&!!used[0].catalogFormula&&await fingerprint(used[0].catalogFormula)===p.formulaHash&&never.length===0;};
 const result=await proposeBasicCareApprovals({registry:previous,formulas,evidenceById:evidence,strictApprovals:approvals,categoryReviews:reviews,alternateEvidenceById:alternateEvidence,occupiedCheck,select,experienceCheck,now});
 expect(result.added.find(x=>x.lookupId===id)).toEqual(record);
 const before=await select(previous.records),after=await select(registry.records),p=after.find(x=>x.id===id);
 expect(p).toMatchObject({slot:"cleanser",formulaHash:await fingerprint(f),hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
 expect(before.every(x=>after.some(y=>y.id===x.id&&y.formulaHash===x.formulaHash))).toBe(true);
 expect(await experienceCheck(p,f)).toBe(true);
 expect(await selectReviewedBasicCare({inputs,confirmation:{...confirmation,sensitive:true},records:registry.records,fingerprint,now})).toEqual([]);
});

test("functional review blocks conflicting cream proposals without promoting unknown labels",async()=>{
 const id="lookup:fixture:functional",sourceUrl="https://example.test/functional",checkedAt="2026-12-05",now=Date.parse("2026-12-06T12:00:00Z");
 const f={name:"가상 기본 크림",category:"moisturizer",volume:"50ml",sourceUrl,checkedAt,ingredients:["정제수","글리세린","스쿠알란"]};
 const fact=value=>({value,quote:"synthetic fixture",sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",checkedAt});
 const hash=await fingerprint(f);
 for(const [label,pass] of [["기능성 심사/보고 N 표시",true],["미백 기능성 미확인",true],["기능성 심사 또는 보고 표시; 세부 기능 미확인",false],["미백·주름개선 이중 기능성 / 고시 해당 없음",false]]){
  const result=await proposeBasicCareApprovals({registry:{records:[]},formulas:{[id]:f},evidenceById:{[id]:{lookupId:id,formulaHash:hash,observations:{functionalLabel:label},facts:{facialUse:fact("face"),useDirections:fact("얼굴에 펴 바름"),role:fact("hydration")}}},occupiedCheck:()=>false,select:async rows=>rows.map(x=>({...x,id:x.lookupId})),experienceCheck:async()=>true,now});
  expect(result.added).toHaveLength(pass?1:0);
 }
});

test("legacy functional observations require review without creating regulatory claims",()=>{
 const functional=require("./qualificationFunctionalReview");
 const id="lookup:fixture:legacy",hash="test-hash";
 for(const functionalStatus of ["미백·주름개선 기능성 표시로 보이나 이미지 저해상도 및 공식 기능성 검토 필요.","상품 고시의 기능성 해당사항 없음 표시; 공식 기능성 판정 별도 검토."]){
  const evidence={lookupId:id,formulaHash:hash,observations:{functionalStatus}};
  const result=functional.classifyFunctional({id,hash,evidence});
  expect(result.status).toBe("unknown");
  expect(result.assertions).toEqual([]);
  expect(functional.functionalGap(result)).toBe("functional_identity_review_pending");
  expect(functional.functionalGap(functional.classifyFunctional({id,hash:"different",evidence}))).toBeNull();
 }
 const verified=functional.classifyFunctional({id,hash,evidence:{lookupId:id,formulaHash:hash,observations:{functionalLabel:"해당없음"}}});
 expect(verified.status).toBe("not_applicable");
 expect(functional.functionalGap(verified)).toBeNull();
});

test("practical route keeps public-use inference and soft cautions separate from hard eligibility",async()=>{
 const practical=require("./practicalBasicCareReview");
 const id="lookup:fixture:practical", checkedAt="2026-12-05",now=Date.parse("2026-12-06T12:00:00Z"),sourceUrl="https://example.com/practical";
 const f={name:"테스트 수분 토너",category:"toner",volume:"100ml",sourceUrl,checkedAt,hydrationSignal:true,ingredients:["정제수","글리세린","향료"]};
 const hash=await fingerprint(f),fact=(value,quote)=>({value,quote,sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",checkedAt});
 const e={lookupId:id,formulaHash:hash,facts:{useDirections:fact("세안 후 얼굴에 펴 바르고 흡수","세안 후 얼굴에 펴 바르고 흡수")},observations:{functionalLabel:"미백·주름개선 기능성"}};
 const resolve=(formula,entry)=>factContract.resolveBasicCareFacts({id,formula,hash:entry.formulaHash,evidence:entry,now});
 const get=(formula,entry)=>practical.derive({id,formula,hash:entry.formulaHash,evidence:entry,resolved:resolve(formula,entry),now});
 const review=get(f,e);
 expect(review).toMatchObject({faceBasis:"reviewed_directions_explicit_face",roleBasis:"verified_formula_and_usage_inference",functionalLabelStatus:"confirmed",cautionIngredients:["향료"],measuredPerformance:false,measuredTolerability:false});
 const p={id,name:f.name,category:f.category,volume:f.volume,officialUrl:sourceUrl,brand:"테스트"};
 const select=records=>selectReviewedBasicCare({inputs,confirmation,records,listingData:{products:[p],discontinued:[]},formulaData:{[id]:f},evidenceData:{[id]:e},strictApprovals:[],fingerprint,resolveProduct:()=>p,catalogProduct:()=>undefined,now});
 const args={registry:{records:[]},formulas:{[id]:f},evidenceById:{[id]:e},occupiedCheck:()=>false,select,experienceCheck:async()=>true,now,allowPractical:true};
 const result=await proposeBasicCareApprovals(args);
 expect(result.added).toHaveLength(1);
 expect(result.added[0]).toMatchObject({practicalReview:review,hydrationLevel:null,texture:null,sensitivitySafe:false,tolerability:"unconfirmed"});
 expect(await select([{...result.added[0],practicalReview:{...review,cautionIngredients:[]}}])).toEqual([]);
 expect((await select(result.added))[0]).toMatchObject({cautionIngredients:["향료"]});
 for(const row of [
  {...e,observations:{functionalLabel:"미백 기능성 / 고시 해당 없음"}},
  {...e,observations:{functionalStatus:"미백 표시 불명확"}},
  {...e,observations:{functionalLabel:"기능성 심사 또는 보고 표시"}},
  {...e,observations:{confirmedSafetyIssue:true}},
  {...e,unresolvedConflict:true},
  {...e,facts:{...e.facts,facialUse:fact("body","몸 전용")}},
  {...e,facts:{...e.facts,routineFormat:fact("foam","거품")}},
  {...e,facts:{useDirections:fact("얼굴에 바르고 물로 헹굼","얼굴에 바르고 물로 헹굼")}}
 ])expect(get(f,row)).toBeNull();
 for(const active of ["레티놀","살리실릭애씨드","카프릴로일살리실릭애씨드","하이드롤라이즈드해면"]){
  const variant={...f,ingredients:[...f.ingredients,active]};
  const vh=await fingerprint(variant);
  expect(get(variant,{...e,formulaHash:vh})).toBeNull();
 }
 expect((await proposeBasicCareApprovals({...args,experienceCheck:async()=>false})).added).toEqual([]);
});

test("legacy and practical routes share explicit safety vetoes while ordinary caution does not prevent collecting missing public use",async()=>{
 const practical=require("./practicalBasicCareReview");
 const id="lookup:fixture:unified",sourceUrl="https://example.com/unified",checkedAt="2026-12-05",now=Date.parse("2026-12-06T12:00:00Z");
 const f={name:"가상 보습 크림",category:"moisturizer",volume:"50ml",sourceUrl,checkedAt,hydrationSignal:true,ingredients:["정제수","글리세린","스쿠알란"]};
 const hash=await fingerprint(f),fact=value=>({value,quote:String(value),sourceUrl,sourceType:"official_domestic_product_page",verification:"reviewed",checkedAt});
 const e={lookupId:id,formulaHash:hash,facts:{facialUse:fact("face"),useDirections:fact("얼굴에 펴 바름"),role:fact("hydration")}};
 const args={registry:{records:[]},formulas:{[id]:f},evidenceById:{[id]:e},occupiedCheck:()=>false,select:async records=>records.map(x=>({...x,id:x.lookupId})),experienceCheck:async()=>true,now,allowPractical:true};
 expect((await proposeBasicCareApprovals(args)).added).toHaveLength(1);
 for(const flagged of [{...e,observations:{confirmedAdverseReaction:true}},{...e,unresolvedConflict:true},{...e,facts:{...e.facts,role:{...e.facts.role,unresolvedConflict:true}}}]){
  const result=await proposeBasicCareApprovals({...args,evidenceById:{[id]:flagged}});
  expect(result.added).toEqual([]);expect(result.practicalResearch).toEqual([]);
 }
 const fragranced={...f,ingredients:[...f.ingredients,"향료"]},h=await fingerprint(fragranced);
 const missing={lookupId:id,formulaHash:h,facts:{}};
 const resolved=factContract.resolveBasicCareFacts({id,formula:fragranced,hash:h,evidence:missing,now});
 expect(practical.assess({id,formula:fragranced,hash:h,evidence:missing,resolved,now})).toMatchObject({review:null,missing:["official_use_directions"]});
 const pending=await proposeBasicCareApprovals({...args,formulas:{[id]:fragranced},evidenceById:{[id]:missing}});
 expect(pending.added).toEqual([]);
 expect(pending.practicalResearch).toEqual([expect.objectContaining({lookupId:id,missing:["official_use_directions"]})]);
 for(const name of ["가상 BHA 크림","가상 클렌징 밤"]){
  const v={...fragranced,name},vh=await fingerprint(v),ve={...missing,formulaHash:vh};
  expect(practical.assess({id,formula:v,hash:vh,evidence:ve,resolved:factContract.resolveBasicCareFacts({id,formula:v,hash:vh,evidence:ve,now}),now}).missing).toEqual([]);
 }
});
