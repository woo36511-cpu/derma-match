import retailListings from "../data/retailRoutineLookup.json";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:68faecef9e8c5039c13fc387",
    "name": "티엘스 콤부차 하이드로 글로우 에센스",
    "category": "serum",
    "volume": "150ml"
  },
  {
    "id": "listed:1a9fb476853f6f9991255a05",
    "name": "티엘스 콤부차 하이드로 글로우 크림",
    "category": "moisturizer",
    "volume": "50ml"
  },
  {
    "id": "listed:246a5280ca3f81118420a8b9",
    "name": "티엘스 화이트 티트리 아크 플러스 세럼",
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "listed:a02d08a20672b085d313e966",
    "name": "티엘스 화이트 티트리 아크 플러스 클렌징 폼",
    "category": "cleanser",
    "volume": "150ml"
  },
  {
    "id": "listed:3e3468072936b47ba630ec70",
    "name": "티엘스 블랙 빈 세라마이드 세럼",
    "category": "serum",
    "volume": "50ml"
  },
  {
    "id": "listed:a8a520b920a6fb8ec55c4eda",
    "name": "티엘스 블랙 빈 세라마이드 크림",
    "category": "moisturizer",
    "volume": "50ml"
  },
  {
    "id": "listed:68d9345cae7787605f674203",
    "name": "티엘스 레드 오렌지 나이아신아마이드 팩 클렌저",
    "category": "cleanser",
    "volume": "100ml"
  }
];

test.each(listings)("supports searchable and saved routine lookup for $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(retailListings.find(row => row.id === listing.id)).toMatchObject({
    listingOnly: true,
    formulaVerified: false,
  });
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id))
    .not.toContain(listing.id);
});
