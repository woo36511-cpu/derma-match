import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";
import { readOfficialFormula } from "../services/officialCosmetics";

test.each([
  [
    "listed:77590c861390f3816b07dea4",
    "cleanser",
    "180ml",
    "44"
  ],
  [
    "listed:8f3742df70cce866a93db4e4",
    "toner",
    "125ml",
    "80"
  ],
  [
    "listed:6d0976810fef42c815f224be",
    "serum",
    "30ml",
    "117"
  ],
  [
    "listed:3661abd5a6970d4960e646f3",
    "moisturizer",
    "50ml",
    "81"
  ]
])(
  "preserves the AXIS-Y search-only identity %s",
  (id, category, volume, sourceProductId) => {
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({ id, brand: "엑시스와이", category, volume, sourceProductId, listingOnly: true, formulaVerified: false });
    expect(new URL(item.listingUrl).pathname).toContain(`/${sourceProductId}/`);
    expect(new URL(item.image).origin).toBe("https://www.axis-y.co.kr");
    expect(exactRoutineLookupProducts(item.name, category)).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, [category]).matches).toContain(item);
    expect(searchRoutineProducts(item.name, 12, false, ["sunscreen"]).matches).not.toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(getRankedProductCandidates(category, 5).map(candidate => candidate.id)).not.toContain(id);
    expect(readOfficialFormula(null, item)).toBeNull();
  },
);
