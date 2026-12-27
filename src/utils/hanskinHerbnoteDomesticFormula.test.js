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
    "id": "listed:31ef7dbc6e9c9796bbe67fe5",
    "volume": "115ml",
    "count": 68,
    "category": "moisturizer",
    "sourceProductId": "A000000259098",
    "hash": "d16858e34cb14174eaab11552fa21a1e1ef96e9fe623ade13f36c26ad2819c5f"
  },
  {
    "id": "listed:192ba3d0ca9575598403b3a2",
    "volume": "50ml",
    "count": 28,
    "category": "moisturizer",
    "sourceProductId": "72",
    "hash": "cee5846db39c9b995871c004349c015c8a34ee98449d2c9367bfb9a087e5ac1b"
  },
  {
    "id": "listed:0cce2b5dec61971259bdcac8",
    "volume": "150g",
    "count": 12,
    "category": "cleanser",
    "sourceProductId": "75",
    "hash": "17656053450eb078b585c66f76ebcb024e713521e0e7821cdd6dae170159362c"
  }
])("connects the exact domestic Hanskin/Herbnote SKU $sourceProductId", ({id, volume, count, category, sourceProductId, hash}) => {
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
