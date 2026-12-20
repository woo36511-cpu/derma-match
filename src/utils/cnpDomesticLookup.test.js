import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const expectedListings = [
  {
    "id": "listed:1aef618752cbac812a68cdea",
    "category": "toner",
    "volume": "200ml",
    "sourceProductId": "1794"
  },
  {
    "id": "listed:80a778ed0ecd05501506e24c",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "1995"
  },
  {
    "id": "listed:5ab78c0973bbb47da4e10560",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "931"
  },
  {
    "id": "listed:04e414bd4bd8cd3eb1e85eb2",
    "category": "cleanser",
    "volume": "150ml",
    "sourceProductId": "917"
  },
  {
    "id": "listed:4b7ca304747c3c17d2b95a9f",
    "category": "cleanser",
    "volume": "300ml",
    "sourceProductId": "918"
  },
  {
    "id": "listed:c6a1ebe0d2d371d742e35bed",
    "category": "cleanser",
    "volume": "70g",
    "sourceProductId": "1788"
  },
  {
    "id": "listed:8cf76bf9dc99c1bb74ebeef9",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "1513"
  },
  {
    "id": "listed:ec9bd1abb64129783da015cc",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "1722"
  },
  {
    "id": "listed:ad6a9dc97bb5f6f6a1364c94",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "1055"
  },
  {
    "id": "listed:e92115b2f2180f546eac41ea",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "2045"
  },
  {
    "id": "listed:7dc0cac04711c06231fd0f74",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "1221"
  }
];

test.each(expectedListings)("keeps CNP SKU $sourceProductId searchable without recommendation approval", ({ id, category, volume, sourceProductId }) => {
  const product = getRoutineLookupProduct(id);
  const query = `${product.name} ${volume}`;

  expect(product).toMatchObject({ id, brand: "차앤박", category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(query, category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test("preserves existing CNP retailer IDs and both Deep Cleansing Perfecta purchase sizes", () => {
  expect(getRoutineLookupProduct("listed:f35dbcc53d0b6d28c81f56ef").id).toBe("listed:f35dbcc53d0b6d28c81f56ef");
  expect(exactRoutineLookupProducts("차앤박 딥 클렌징 퍼펙타", "cleanser")
    .map(product => product.volume)).toEqual(expect.arrayContaining(["150ml", "300ml"]));
});
