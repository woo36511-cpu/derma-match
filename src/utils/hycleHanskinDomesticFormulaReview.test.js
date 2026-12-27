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
    "id": "listed:507b12e36e2e1fe56ee96211",
    "volume": "150ml",
    "count": 15,
    "category": "cleanser",
    "sourceProductId": "A000000265227",
    "hash": "a33f4df662fa44b545cb4b95d6d2f330acf4152e3e934d4697fdcf9b5210d97a"
  },
  {
    "id": "listed:fbad81e6ed157e71dfa1e641",
    "volume": "30ml",
    "count": 18,
    "category": "serum",
    "sourceProductId": "A000000249672",
    "hash": "2e8b119134ce1f76474799dbeda9dd2e868d5da31cbcc333bc09e0c45e1f878e"
  },
  {
    "id": "listed:f3bcfca52e5737154310a1ac",
    "volume": "400ml",
    "count": 29,
    "category": "cleanser",
    "sourceProductId": "A000000207657",
    "hash": "34d4b31fff156b96af2846e83815bdfa507a133599adbda702cf3b4836cba526"
  }
])("connects only the inspected domestic Hycle and Hanskin SKU $sourceProductId", ({id, volume, count, category, sourceProductId, hash}) => {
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
test("does not borrow formula evidence for conflicts or ambiguous domestic configurations", () => {
  for (const id of ["listed:797a7e900b2da4bd1276033c","listed:5400975df4bb11ed8d5452b4","listed:67559f070560b8b83962a712"]) {
    expect(formulas[id]).toBeUndefined();
    expect(readOfficialFormula(null,getRoutineLookupProduct(id))).toBeNull();
  }
});
