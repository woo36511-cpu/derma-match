import { buildDynamicRoutine } from "./routineRecommendation";
import { applyRequestedRoutine } from "./requestedRoutine";
import { getCurrentRoutineProduct, makeManualRoutineEntry } from "./currentRoutineReview";
import { reconcileRecheckEntries, readRecheckDetails, recheckAdjustmentRows, recheckSlot, recheckSelectionPreferences, reconcileSavedRecheckEntries } from "./recheckRoutineAdjustment";
const product = (id,category="cleanser") => ({id,name:id,category});
const resolve = entry => entry.id !== "missing" ? entry : null;
test("registered and confirmed products are retained; stopped and never used products are not active", () => {
  const targets=[{product:product("wash")},{product:product("cream","moisturizer")},{product:product("stop")},{product:product("unused")},{product:product("new")},{product:product("missing")}];
  const rows=[{id:"wash",reaction:null},{id:"stop",reaction:null},{id:"unused",reaction:"comfortable"}];
  const usage={wash:{status:"consistent",routineReaction:"wash_tight"},cream:{status:"occasional",routineReaction:"comfortable"},
    stop:{status:"stopped",stopReason:"irritation"},unused:{status:"never_used"},new:{status:"never_used"},missing:{status:"consistent"}};
  const result=reconcileRecheckEntries(rows,targets,usage,resolve);
  expect(result.active).toEqual([{id:"wash",reaction:"wash_tight"},{id:"cream",reaction:"comfortable"}]);
  expect(result.review).toContainEqual({id:"stop",reaction:"irritation"});
  expect(rows[0].reaction).toBeNull();
});
test("prior or contradictory irritation takes priority over a comfort answer", () => {
  const targets=[{product:product("wash")},{product:product("serum","serum")}];
  const result=reconcileRecheckEntries([{id:"wash",reaction:"irritation"}],targets,
    {wash:{status:"consistent",routineReaction:"comfortable"},serum:{status:"consistent",routineReaction:"comfortable",irritationObserved:true}},resolve);
  expect(result.active.map(e=>e.reaction)).toEqual(["irritation","irritation"]);
});
test("never used and wrong-category details do not enter the personal record", () => {
  expect(readRecheckDetails({status:"never_used",routineReaction:"irritation"},"cleanser")).toEqual({routineReaction:null,perceivedChange:null,cleansingResult:null});
  expect(readRecheckDetails({status:"consistent",routineReaction:"wash_tight",cleansingResult:"residue",perceivedChange:"unknown"},"cream")).toEqual({routineReaction:null,perceivedChange:"unknown",cleansingResult:null});
  expect(readRecheckDetails({status:"consistent",routineReaction:"wash_tight",cleansingResult:"residue"},"gel_cleanser")).toMatchObject({routineReaction:"wash_tight",cleansingResult:"residue"});
  expect(recheckSlot("cleansing_milk")).toBe("cleanser");
});
test("actual cleanser problems guide adjustment, unknown never implies effective, and no-use is omitted", () => {
  const targets=[{product:product("wash")},{product:product("other")},{product:product("unknown")},{product:product("unused")},{product:product("cream","moisturizer")}];
  const rows=recheckAdjustmentRows(targets,{wash:{status:"consistent",routineReaction:"wash_tight"},other:{status:"consistent",cleansingResult:"residue"},unknown:{status:"consistent"},
    unused:{status:"never_used"},cream:{status:"consistent",routineReaction:"comfortable",perceivedChange:"same"}});
  expect(rows.map(row=>row.action)).toEqual(["세안 조정","세안 방법 확인","관찰 유지","현재 제품 유지"]);
  expect(rows[1].detail).toContain("이중 세안을 권하지 않아요");
});

test("recheck selector retains comfortable sunscreen and opens a newly uncomfortable slot even outside the initial request", () => {
  const context = { rowsBySlot:{cream:[{reaction:"moisture_tight"}]}, slotReactions:{cream:"moisture_tight"},
    comfortableSunscreen:true, hasSunscreen:true, basicOnly:true, mainConcern:"none", isSensitive:false };
  const selection = recheckSelectionPreferences(["sunscreen"],context,{suppressedSlots:new Set()},null);
  expect(selection.requestedSlots).toEqual(["sunscreen","cream"]);
  expect(selection.suppressedSlots.has("sunscreen")).toBe(true);
  const runtime = {...context,...selection};
  const result = applyRequestedRoutine(buildDynamicRoutine(3,runtime),selection.requestedSlots,runtime);
  expect(result.products.sunscreen).toBeNull();
  expect(result.products.cream?.category).toBe("cream");
  expect(Object.keys(result.products)).toEqual(["sunscreen","cream"]);
});
test("a saved manual product is recovered from its own snapshot, not the live routine", () => {
  const manual = makeManualRoutineEntry("기록한 크림","moisturizer");
  const saved = reconcileSavedRecheckEntries([{productId:manual.id,productNameSnapshot:manual.name,category:"cream",
    actualUsage:{status:"consistent",routineReaction:"comfortable"}}],getCurrentRoutineProduct);
  expect(saved.active).toEqual([{...manual,reaction:"comfortable"}]);
});
test("adjustment summary cannot present comfort over a known prior irritation", () => {
  const rows = recheckAdjustmentRows([{product:product("wash"),currentEntry:{id:"wash",reaction:"irritation"}}],
    {wash:{status:"consistent",routineReaction:"comfortable"}});
  expect(rows[0].action).toBe("자극 우선 확인");
});
