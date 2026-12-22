import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:9aec064fc72a04451b4cfb78",
    "name": "포레스트 서울 히알 피톤시카 세럼패드",
    "category": "toner",
    "volume": "70매",
    "listingUrl": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000214510"
  },
  {
    "id": "listed:2bf724335b0687e83c956c04",
    "name": "포레스트 서울 귤타민 나이아신 잡티 캡슐세럼",
    "category": "serum",
    "volume": "50ml",
    "listingUrl": "https://www.29cm.co.kr/products/4402510"
  },
  {
    "id": "listed:ef878ad81fdc467cf499b260",
    "name": "포레스트 서울 귤타민 나이아신 잡티 젤리 세럼패드",
    "category": "toner",
    "volume": "75매",
    "listingUrl": "https://www.29cm.co.kr/products/4402523"
  },
  {
    "id": "listed:3abf6bc434665da1d3be5cd5",
    "name": "포맨트 시그니처 올인원 에센스 모이스처 플러스",
    "category": "moisturizer",
    "volume": "150ml",
    "listingUrl": "https://theforment.com/product/detail.html?product_no=113"
  }
];

test.each(listings)("finds and restores the domestic search product $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(`${listing.name} ${listing.volume}`, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
