import { products } from "../data/products";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  [
    "listed:d19ecbaf012883690150b8bf",
    "슬로소피 핑크 랩프팅 세럼",
    "serum",
    "30ml"
  ],
  [
    "listed:4c06b06cf63d0f65c78adbf4",
    "슬로소피 NAD 브라운 트러플 멜팅 크림",
    "moisturizer",
    "50ml"
  ]
])(
  "registers Slosophy domestic search entry %s",
  (id, name, category, volume) => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id, name, category, volume, listingOnly: true, formulaVerified: false });
    expect(exactRoutineLookupProducts(name, category)).toContain(product);
    expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
    expect(products.some(candidate => candidate.id === id)).toBe(false);
  },
);
