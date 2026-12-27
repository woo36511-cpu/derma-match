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
    "id": "listed:b095b1f7ee53d8e57ef09ed4",
    "volume": "50ml",
    "count": 33,
    "category": "moisturizer",
    "sourceProductId": "85",
    "hash": "cb9b43a5e1d88d7ecee61991c8480da9474c2219d0a8e73820b2ba1ff6714ee2"
  },
  {
    "id": "listed:f3f5da3aaea1dc9209621635",
    "volume": "50ml",
    "count": 52,
    "category": "moisturizer",
    "sourceProductId": "83",
    "hash": "710139fde64bc0f23981cd78c57dea454fe86fb679b6916aa1de020d6c17821b"
  },
  {
    "id": "listed:595dc656e6fb257548d8614c",
    "volume": "80ml",
    "count": 39,
    "category": "moisturizer",
    "sourceProductId": "38",
    "hash": "57bc8f756d4af744033028dbd2913468dd523ae770dfc9def70b450304e91901"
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
