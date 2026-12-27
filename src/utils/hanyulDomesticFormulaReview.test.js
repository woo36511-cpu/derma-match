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
    "id": "listed:0ae2fe4588ed49b2586d67d7",
    "volume": "30ml",
    "count": 63,
    "category": "cleanser",
    "sourceProductId": "A000000267895",
    "hash": "7e31f949277bf901cb34bddbd1b19731ef1f3f4ca16bb629df356bb658b717ec"
  },
  {
    "id": "listed:fb8ee2d8742007e9b99d3ea3",
    "volume": "30ml",
    "count": 53,
    "category": "cleanser",
    "sourceProductId": "A000000267893",
    "hash": "499281088c97fad5490bba68c09f35c43287cae618b85a865d4dd8ee6684e3d0"
  }
])("connects only the individually sold domestic Hanyul SKU $sourceProductId", ({id, volume, count, category, sourceProductId, hash}) => {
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
test("does not borrow evidence for mixed offers or conflicting product versions", () => {
  for (const id of ["listed:1a41d6ed98192c313b51449a","listed:555c3a8c3696e3f1c4cfb827","listed:893bb0e8f853dbae74be6ac6","listed:3f6445faaccb97f5639ad395","listed:658d1440108ffaa9f2fb5a5c"]) {
    expect(formulas[id]).toBeUndefined();
    expect(readOfficialFormula(null,getRoutineLookupProduct(id))).toBeNull();
  }
});
