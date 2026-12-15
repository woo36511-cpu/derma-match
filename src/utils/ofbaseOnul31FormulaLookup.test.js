import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const verifiedId = "listed:6989ab6b8ef655581ea8709f";
const heldIds = [
  "listed:a4fea509a8f90e6e6b1aa55f",
  "listed:16d38f5d8960917c8b07f2d0",
  "listed:b83a5654d5363f2d8305f426",
];

test("publishes the reviewed domestic OFBASE toner without recommendation eligibility", () => {
  const item = getRoutineLookupProduct(verifiedId);
  expect(item).toMatchObject({
    id: verifiedId,
    brand: "오브베이스",
    category: "toner",
    volume: "200ml",
    sourceProductId: "9",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(item.name, "toner")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["toner"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("toner", 10).map(candidate => candidate.id)).not.toContain(verifiedId);

  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[verifiedId]);
  expect(formula).toMatchObject({
    name: "오브베이스 라이스 엑소좀 미백 토너 200ml",
    category: "toner",
    volume: "200ml",
  });
  expect(new URL(formula.sourceUrl).pathname).toContain("/9/");
  expect(formula.ingredients).toHaveLength(37);

  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(233056645);
  expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
});

test.each(heldIds)("keeps the ONUL31 formula %s unavailable without a readable full official declaration", id => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, brand: "오늘31", listingOnly: true, formulaVerified: false });
  expect(searchRoutineProducts(item.name, 12, false, [item.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates(item.category, 10).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});
