import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import sources from "../data/listedFormulaSources.json";
import disclosures from "../../data/reviewed-retailer-formula-disclosures.json";
import { createHash } from "crypto";

test.each([
  {
    "id": "listed:64eadc9cb3dc8918b82aba17",
    "volume": "100g",
    "count": 38,
    "category": "moisturizer",
    "sourceProductId": "A000000258315",
    "hash": "42309479a615319717a90b2aec00bbaba8f0c9724c024b1ef5ee91a4a8c9320b"
  },
  {
    "id": "listed:bfb3a4d4825945a4a29a5da1",
    "volume": "200ml",
    "count": 12,
    "category": "cleanser",
    "sourceProductId": "A000000003939",
    "hash": "1c70f6cc98dfa8ebce09ee904a32895b2e66d65c032d3a615306c743b671abad"
  },
  {
    "id": "listed:a71cb2a694f23f73a1bbc5ca",
    "volume": "140ml",
    "count": 22,
    "category": "moisturizer",
    "sourceProductId": "A000000144917",
    "hash": "1c46b659df8d3f77296908e624c7255f2812e6edad452d294030a87973c4713a"
  }
])("connects only the inspected domestic Hada Labo SKU $sourceProductId", ({id, volume, count, category, sourceProductId, hash}) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  expect(product).toMatchObject({id, volume, category, listingOnly:true});
  expect(sources[id]).toMatchObject({sourceProductId, volume, listingUrl:product.listingUrl});
  expect(product.listingUrl).toContain(sourceProductId);
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(hash);
  expect(disclosures[id]).toMatchObject({ingredientHash:hash, volume, evidenceUrl:product.listingUrl});
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
  expect(readOfficialFormula(null, {...product, volume:"999ml"})).toBeNull();
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 50).map(candidate => candidate.id)).not.toContain(id);
});
test("does not borrow formulas for the confusable cream, Coupang gel, gel/foam cleansers or oil bundle", () => {
  for (const id of ["listed:3fc887d47960f8fc717d2bfd","listed:f73d6f933ddc412eda1d0f6a","listed:6794ffeeaa3582f24a694a22","listed:5b051dc7220df61ab0f3efaf","listed:2290506e711ac389c38d9081"]) {
    expect(formulas[id]).toBeUndefined();
    expect(readOfficialFormula(null,getRoutineLookupProduct(id))).toBeNull();
  }
});
