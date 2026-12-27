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
    "id": "listed:c069064fbe3e96d249cc7af4",
    "volume": "150ml",
    "category": "toner",
    "sourceProductId": "130",
    "count": 66,
    "hash": "5d319223f318deb691394e7535ce38a4593553ed9afebe0927399b924fece4a1",
    "evidenceUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdCode=111070001744&onlineProdSn=60459",
    "sourceUrl": "https://hera.com/product/%EC%97%90%EC%9D%B4%EC%A7%80-%EC%96%B4%EC%9B%A8%EC%9D%B4-%EC%97%90%EC%8A%A4%ED%85%8C%ED%8B%B1bx-%EC%9B%8C%ED%84%B0/130/category/88/display/1/"
  },
  {
    "id": "listed:16d26983bae5bdef25365f4e",
    "volume": "100ml",
    "category": "moisturizer",
    "sourceProductId": "3414742",
    "count": 24,
    "hash": "801d74175e80ab4e010ad1e5a667472910a2f1c804d913698026a2872c4ce50d",
    "evidenceUrl": "https://www.musinsa.com/products/3414742",
    "sourceUrl": "https://www.musinsa.com/products/3414742"
  },
  {
    "id": "listed:bfdc7d137234f6e054adabb0",
    "volume": "43ml",
    "category": "serum",
    "sourceProductId": "3913582",
    "count": 36,
    "hash": "4770db634a663775d3fe6f58b21ebda9660a4c77d381cf0efbc2b8703950dd41",
    "evidenceUrl": "https://www.musinsa.com/products/3913582",
    "sourceUrl": "https://www.musinsa.com/products/3913582"
  },
  {
    "id": "listed:2627b753cbdedb0f0bebd064",
    "volume": "200ml",
    "category": "toner",
    "sourceProductId": "2139959657",
    "count": 13,
    "hash": "dff4ed836fbb0ce5ab2aecbb09f7b657a3a9b939104583b473ddda689579ccd6",
    "evidenceUrl": "https://cosdebaha.co.kr/products/gs-toner-200/",
    "sourceUrl": "https://cosdebaha.co.kr/products/gs-toner-200/"
  }
])("connects exact domestic listed SKU $sourceProductId", ({id, volume, count, category, sourceProductId, hash, evidenceUrl, sourceUrl}) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  expect(product).toMatchObject({id, volume, category, listingOnly:true});
  expect(sources[id]).toMatchObject({sourceProductId, volume, listingUrl:product.listingUrl, officialUrl:sourceUrl});
  expect(product.listingUrl).toContain(sourceProductId);
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(hash);
  expect(disclosures[id]).toMatchObject({ingredientHash:hash, volume, evidenceUrl, officialUrl:sourceUrl});
  expect(readOfficialFormula(null, product, Date.parse(formula.checkedAt))).toEqual(formula);
  expect(readOfficialFormula(null, {...product, volume:"999ml"})).toBeNull();
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 30, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 50).map(candidate => candidate.id)).not.toContain(id);
});
