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
    "id": "listed:5dbcc9af941540edf32f90b5",
    "volume": "125ml",
    "count": 47,
    "category": "moisturizer",
    "sourceProductId": "112",
    "hash": "62e640f9333423ed736e413d046db851be213b4f53d04cf49a33af4844837aa4"
  },
  {
    "id": "listed:37cd48a5125cb5466cc1348e",
    "volume": "125ml",
    "count": 41,
    "category": "moisturizer",
    "sourceProductId": "98",
    "hash": "ee7ed07fca9ca564f1b9872e182f1da3931a98fd8f6c44f25d30c1890622c193"
  },
  {
    "id": "listed:d92fecc54ada8c36eef4ccd8",
    "volume": "125ml",
    "count": 30,
    "category": "moisturizer",
    "sourceProductId": "94",
    "hash": "0cc58f12de9563d0a0ea22635c250841894b270670a34067a82b129049132ad7"
  }
])("connects the exact official domestic Hanyul 125ml SKU $sourceProductId", ({id, volume, count, category, sourceProductId, hash}) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  expect(product).toMatchObject({id, volume, category, listingOnly:true});
  expect(sources[id]).toMatchObject({sourceProductId, volume, listingUrl:product.listingUrl});
  expect(product.listingUrl).toContain(sourceProductId);
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(hash);
  expect(disclosures[id]).toMatchObject({ingredientHash:hash, volume, evidenceUrl:product.officialUrl});
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
  expect(readOfficialFormula(null, {...product, volume:"999ml"})).toBeNull();
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 50).map(candidate => candidate.id)).not.toContain(id);
});
test("does not activate a conflicting domestic Hanyul Songdam formula", () => {
  const id="listed:340c9cff6a3875d55b026ad3";
  expect(formulas[id]).toBeUndefined();
  expect(readOfficialFormula(null,getRoutineLookupProduct(id))).toBeNull();
});
