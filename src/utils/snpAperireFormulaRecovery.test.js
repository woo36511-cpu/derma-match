import { createHash } from "crypto";
import archived from "../data/formulaRecheckArchive.json";
import formulas from "../data/verifiedRoutineFormulas.json";
import basicApprovals from "../data/basicCareRecommendationApprovals.json";
import generalApprovals from "../data/catalogRecommendationApprovals.json";
import { selectReviewedBasicCare } from "./basicCareApprovedOptions";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const cases = [
  ["listed:1ac9dab10af34061ab9ad184", "SNP 프렙 살리로닉 토너", "toner", "220ml", 33,
    "4beec78029a5e1f2109e86f4711fcc04413e1bd6c6df1dc8057c4170276647cd"],
  ["lookup:aperire:13", "아페리레 바운싱 루트 오리진 크림", "moisturizer", "45ml", 39,
    "b8ac286f82571f3f8cf969531c0a7e0ef8f7d52c0734b7bd12311f4119be4eab"],
];

test.each(cases)("exposes the reviewed domestic formula on the existing search ID %s", (id, name, category, volume, count, fingerprint) => {
  const product = getRoutineLookupProduct(id);
  const record = formulas[id];
  expect(product).toMatchObject({ id, name, category, volume });
  expect(searchRoutineProducts(name, 30, false, [category]).matches.some(item => item.id === id)).toBe(true);
  expect(readOfficialFormula(null, product, Date.parse("2026-12-29T01:00:00Z"))).toEqual(record);
  expect(record.ingredients).toHaveLength(count);
  expect(hash([name, category, volume, record.sourceUrl, record.ingredients])).toBe(fingerprint);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
});

test("preserves the historical Aperire disclosure and exact ingredient order", () => {
  const historical = archived.products["lookup:aperire:13"];
  expect(historical).toMatchObject({ eligibility: "review_only", currentlyActive: true });
  expect(historical.latestRecheck).toMatchObject({
    failureReason: "identity_fields_missing_or_unparseable",
    previousEvidenceHash: "a4dd0de37bbcedbdf562247d52162497cbc621fb223c36f8774b102b4a55e9da",
  });
  const previous = historical.versions[historical.latestRecheck.previousEvidenceHash].previousVerified;
  expect(previous.checkedAt).toBe("2026-12-04T05:49:03.116Z");
  expect(previous.ingredients).toEqual(formulas["lookup:aperire:13"].ingredients);
  expect(formulas["lookup:aperire:13"].checkedAt).toBe("2026-12-28T21:51:06.036Z");
});

test("SNP remains outside basic approval; only the authorized Aperire exact formula is added", () => {
  expect(basicApprovals.records.filter(row => row.lookupId === cases[0][0])).toEqual([]);
  expect(basicApprovals.records.filter(row => row.lookupId === cases[1][0])).toEqual([
    expect.objectContaining({lookupId:cases[1][0], name:cases[1][1], volume:cases[1][3], formulaHash:cases[1][5], status:"reviewed_basic", scope:"general_adult_daily_formula_moisturizing", hydrationLevel:null, texture:null, tolerability:"unconfirmed", sensitivitySafe:false}),
  ]);
});

const authorizedBatch = [
  ["listed:086400a1745c1b1811423eeb", "0a32aeeadd019d582e9fcd595f5b6a631de0879a50713f364e2014ed73a69f38"],
  ["listed:8664c330f89ee9f6ac14078e", "c67e2356e0538d1d4f6ceb1d308479ce60ef0589988beb45cb42a5d377f8e09e"],
  ["lookup:abib:142", "f83d027dd21d3274f2c5fccc61c8c812f2089054acdc4da16cda83d6c81acc6e"],
  ["lookup:abib:200", "62d57ef93fabfb7627fbaa359e3d150d3350de4a510a63bd212b32471e8fa45c"],
  ["lookup:abib:306", "1c1f27f05571819fad47196c21e256c063ef8b1b0951d720a641c8dc279c4787"],
  ["lookup:aperire:13", "b8ac286f82571f3f8cf969531c0a7e0ef8f7d52c0734b7bd12311f4119be4eab"],
];
test.each(authorizedBatch)("authorized current basic batch %s is selectable only through a matching reviewed record", async (id, formulaHash) => {
  const records = basicApprovals.records.filter(row => row.lookupId === id);
  expect(records).toEqual([expect.objectContaining({lookupId:id, formulaHash, status:"reviewed_basic", hydrationLevel:null, texture:null, tolerability:"unconfirmed", sensitivitySafe:false})]);
  expect(JSON.stringify(generalApprovals)).not.toContain(id);
  const fingerprint = async f => hash([f.name,f.category,f.volume,f.sourceUrl,f.ingredients]);
  expect(await fingerprint(formulas[id])).toBe(formulaHash);
  const now = Date.parse("2026-12-30T20:01:27Z");
  const select = (level, selectedRecords, extraConfirmation={}) => selectReviewedBasicCare({
    inputs:{safety:{blocked:false}, context:{isSensitive:false,troubleScore:0,mainConcern:"none",level},routineReview:{safetyBlocked:false,personalProductFeedback:{avoided:new Set()}},retained:[],slotReviews:{}},
    confirmation:{adult:true,dry:level===3,sensitive:false,activeSkinProblem:false,irritated:false,barrierCompromised:false,priorProductReaction:false,knownAllergies:[],...extraConfirmation},
    records:selectedRecords,fingerprint,now,
  });
  const bands=[3,5,8];
  const eligible=(await Promise.all(bands.map(level=>select(level,records)))).flat();
  expect(eligible.length).toBeGreaterThan(0);
  for(const candidate of eligible) expect(candidate).toMatchObject({id,formulaHash,hydrationLevel:null,texture:null,tolerability:"unconfirmed",sensitivitySafe:false});
  const excluded=(await Promise.all(bands.flatMap(level=>[
    select(level,[]),
    select(level,[{...records[0],formulaHash:"0".repeat(64)}]),
    select(level,records,{sensitive:true}),
    select(level,records,{priorProductReaction:true}),
  ]))).flat();
  expect(excluded).toEqual([]);
});
