import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const verifiedId = "listed:48fec4b00a814fc5ba2ccaeb";
const heldId = "listed:5bfdba56b64570c4b04f03fa";

test("publishes the reviewed domestic Oganacell Calm Active Cleanser without recommendation eligibility", () => {
  const item = getRoutineLookupProduct(verifiedId);
  expect(item).toMatchObject({ id: verifiedId, brand: "오가나셀", category: "cleanser", volume: "120ml", sourceProductId: "715", listingOnly: true });
  expect(exactRoutineLookupProducts(item.name, "cleanser")).toContain(item);
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(getRankedProductCandidates("cleanser", 10).map(candidate => candidate.id)).not.toContain(verifiedId);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[verifiedId]);
  expect(formula.ingredients).toHaveLength(46);
  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  expect(hash).toBe(3536158006);
  expect(readOfficialFormula(null, { ...item, volume: "1ml" })).toBeNull();
});

test("holds the new Tone Balancing Cleanser when the official page omits its full ingredient declaration", () => {
  const item = getRoutineLookupProduct(heldId);
  expect(item).toMatchObject({ id: heldId, brand: "오가나셀", category: "cleanser", volume: "120ml", sourceProductId: "806", listingOnly: true });
  expect(searchRoutineProducts(item.name, 12, false, ["cleanser"]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(readOfficialFormula(null, item)).toBeNull();
});
