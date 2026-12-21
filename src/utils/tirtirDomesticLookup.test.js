import retailListings from "../data/retailRoutineLookup.json";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const expectedProducts = [
  {
    "id": "listed:e972964b67202a31dd74ff30",
    "name": "티르티르 밀크 크리미 폼 클렌저",
    "category": "cleanser",
    "volume": "90g"
  },
  {
    "id": "listed:302aedba03a115ed2b23d617",
    "name": "티르티르 하이드로 부스트 엔자임 파우더 워시",
    "category": "cleanser",
    "volume": "75g"
  },
  {
    "id": "listed:ed135ebf4001a0c2321dc758",
    "name": "티르티르 비타 글루타치온 3X 토너",
    "category": "toner",
    "volume": "150ml"
  },
  {
    "id": "listed:23950c7ee5affa8c72eb1875",
    "name": "티르티르 비타 글루타치온 3X 크림",
    "category": "moisturizer",
    "volume": "50ml"
  },
  {
    "id": "listed:ef724275c097013ff9dd05af",
    "name": "티르티르 비타 글루타치온 3X 오일 투 폼",
    "category": "cleanser",
    "volume": "190ml"
  },
  {
    "id": "listed:87509a2bbe515c1afc5ec6f1",
    "name": "티르티르 포렉셀 세범 컨트롤 머드 폼",
    "category": "cleanser",
    "volume": "150ml"
  }
];

test.each(expectedProducts)("preserves the search and routine identity of $name", expected => {
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject(expected);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, expected.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [expected.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(retailListings.find(listing => listing.id === expected.id)).toMatchObject({
    listingOnly: true,
    formulaVerified: false,
  });
  expect(getRankedProductCandidates(expected.category, 30).map(candidate => candidate.id))
    .not.toContain(expected.id);
});
