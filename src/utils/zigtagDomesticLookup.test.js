import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const expectedListings = [
  {
    "id": "listed:e17f1c37ffbf560824470d62",
    "category": "cleanser",
    "volume": "90g",
    "sourceProductId": "71"
  },
  {
    "id": "listed:ba562e81be89b385f6f0e314",
    "category": "serum",
    "volume": "24ml",
    "sourceProductId": "60"
  },
  {
    "id": "listed:56e1b9af7352f032d0e4e72a",
    "category": "toner",
    "volume": "140ml",
    "sourceProductId": "38"
  },
  {
    "id": "listed:8b3baf80cb4639b902faca63",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "11"
  }
];

test.each(expectedListings)("keeps ZIGTAG SKU $sourceProductId searchable without recommendation approval", ({ id, category, volume, sourceProductId }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, sourceProductId, brand: "직택", listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["moisturizer"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});
