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
    "id": "listed:e5c84ce1da7d991818357a3c",
    "volume": "200ml",
    "count": 35,
    "category": "toner",
    "sourceProductId": "32",
    "hash": "8189cdaedaad04b826825c00091f50ccf848eee8359d1eea3984ecd09c82517d"
  },
  {
    "id": "listed:29a62122f3ee9ddcb876f1cd",
    "volume": "30ml",
    "count": 33,
    "category": "serum",
    "sourceProductId": "84",
    "hash": "e81830375992024214429caeffb4c8311a323da509ee9b140c0543f1d4917df9"
  },
  {
    "id": "listed:7cbfb019ec06688180e603d7",
    "volume": "30ml",
    "count": 35,
    "category": "serum",
    "sourceProductId": "82",
    "hash": "8407410542ba7ae78020dc6392c92095c181fe5fbed75fc1a815e9546b41bc70"
  },
  {
    "id": "listed:fad4e7a370f641ca7ed0afe1",
    "volume": "100ml",
    "count": 48,
    "category": "serum",
    "sourceProductId": "29",
    "hash": "ba37e37dd547274e99caac60c81c3d519fbfc90d928f3d6fd4c3f27cdc77f0dd"
  },
  {
    "id": "listed:f4424a63f649ef5855f870ca",
    "volume": "100ml",
    "count": 22,
    "category": "serum",
    "sourceProductId": "28",
    "hash": "2baa09bdb34bc437fabcdfc3a336154dd294df0621e1c803c5f95f986e7103a7"
  }
])("connects the exact official domestic Hamel SKU $sourceProductId", ({id, volume, count, category, sourceProductId, hash}) => {
  const product = getRoutineLookupProduct(id);
  const formula = formulas[id];
  expect(product).toMatchObject({id, volume, category, listingOnly:true});
  expect(sources[id]).toMatchObject({sourceProductId, volume, listingUrl:product.listingUrl});
  expect(product.listingUrl).toContain(`product_no=${sourceProductId}`);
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
