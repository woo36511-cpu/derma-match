import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { getRoutineLookupProduct } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:60f0c1149d11dfdffa73286b",
    "volume": "100ml",
    "category": "cleanser",
    "count": 38,
    "last": "페룰릭애씨드"
  },
  {
    "id": "listed:f92be308990d0679829b53cb",
    "volume": "500ml",
    "category": "toner",
    "count": 31,
    "last": "향료"
  },
  {
    "id": "listed:a6754ad55c054172c1273d5c",
    "volume": "280ml",
    "category": "toner",
    "count": 63,
    "last": "세라마이드이오피"
  },
  { id: "listed:98d83bcf0b767ec7de39a2ab", volume: "50g", category: "cleanser", count: 16, first: "옥수수전분", last: "티트리잎추출물" }
];

test.each(listings)("connects the verified Korean declaration for $id", ({ id, volume, category, count, first = "정제수", last }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, volume, category });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula.ingredients).toHaveLength(count);
  expect(formula.ingredients[0]).toBe(first);
  expect(formula.ingredients.at(-1)).toBe(last);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(id);
});
