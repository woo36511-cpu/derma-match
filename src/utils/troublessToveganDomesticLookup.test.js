import retailListings from "../data/retailRoutineLookup.json";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:f652fa7c2996935ff5e32845",
    "name": "트러블레스 클리어 토너 패드",
    "category": "toner",
    "volume": "60매"
  },
  {
    "id": "listed:b51be60b5e4adce3143e95f0",
    "name": "트러블레스 마일드 젤 클렌저",
    "category": "cleanser",
    "volume": "120ml"
  },
  {
    "id": "listed:7a410a24d50539df7416488d",
    "name": "트러블레스 클리어 플러스 베리어 부스터 세럼",
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "listed:7c98cd639e0d2b0659bb9c78",
    "name": "트러블레스 클리어 플러스 스무드 휩드 클렌저",
    "category": "cleanser",
    "volume": "80ml"
  },
  {
    "id": "listed:863fb3daf26bf03cf3b1a9f9",
    "name": "트러블레스 클리어 플러스 브라이트 비타민씨 세럼",
    "category": "serum",
    "volume": "24ml"
  },
  {
    "id": "listed:d3b0f1854ed256894ed26b7a",
    "name": "트러블레스 클리어 플러스 포어 미니마이징 세럼",
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "listed:67bcab396fe4c48d96c4addb",
    "name": "트러블레스 클리어 플러스 글로우 PDRN 콜라겐 세럼",
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "listed:c4eaa170d1e409844138c734",
    "name": "트러블레스 하이드로 수딩 모이스처 크림",
    "category": "moisturizer",
    "volume": "80ml"
  },
  {
    "id": "listed:9d777dbe6c7bcbad76f8bac8",
    "name": "투비건 컬러푸드 핑크 퓨어 베리 클렌징 밀크",
    "category": "cleanser",
    "volume": "150ml"
  },
  {
    "id": "listed:448f1a94444cf78cacf6a03c",
    "name": "투비건 컬러푸드 시리즈 화이트 라이스 PDRN 글로우 앰플",
    "category": "serum",
    "volume": "30ml"
  },
  {
    "id": "listed:72d2a81e60e1f78f2a2b8e3b",
    "name": "투비건 컬러푸드 시리즈 퍼플 스파클링 버블 클렌저",
    "category": "cleanser",
    "volume": "150ml"
  }
];

test.each(listings)("finds $name in search and saved routines", listing => {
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
