import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:d535a0e52a853fdd4622c8fe",
    "name": "톤28 시카 PDRN 미셀라 클렌징 워터",
    "category": "cleanser",
    "volume": "300ml"
  },
  {
    "id": "listed:f468f4efc2fa24627c330286",
    "name": "톤28 히알시카 토너",
    "category": "toner",
    "volume": "300ml"
  },
  {
    "id": "listed:bb95c11a32e54f3dfe094c21",
    "name": "톤28 해남404 펩타시카 토너",
    "category": "toner",
    "volume": "250ml"
  },
  {
    "id": "listed:036844a126de0025d97b2625",
    "name": "톤28 나이아신10% 판테놀 모공 세럼",
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "listed:2b2df789210f0bd5c2bc3c6c",
    "name": "톤28 히알시카 크림",
    "category": "moisturizer",
    "volume": "50g"
  },
  {
    "id": "listed:47275a695b3f3920bd9a29d9",
    "name": "톰 NMN 10엑스 포텐좀 포어 리프팅 세럼",
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "listed:79e2f499606b7ff52c25c4b5",
    "name": "톰 NMN 10엑스 포텐좀 포어 리프팅 크림",
    "category": "moisturizer",
    "volume": "60ml"
  }
];

test.each(listings)("looks up $name by name and category without formula or recommendation approval", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
