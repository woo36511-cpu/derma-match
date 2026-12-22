import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:3f0790c4840bb29bf021a058",
    "name": "편강율 진정 약산성 포밍 클렌저",
    "category": "cleanser",
    "volume": "280ml",
    "listingUrl": "https://pyunkangyul.com/product/%EC%A7%84%EC%A0%95-%EC%95%BD%EC%82%B0%EC%84%B1-%ED%8F%AC%EB%B0%8D-%ED%81%B4%EB%A0%8C%EC%A0%80-280ml/402/category/231/display/1/"
  },
  {
    "id": "listed:ec2ef386482ac9fe7595ba7d",
    "name": "편강율 에센스 토너",
    "category": "toner",
    "volume": "200ml",
    "listingUrl": "https://pyunkangyul.com/product/13-%ED%99%94%EC%9E%A5%EC%86%9C-160%EB%A7%A4-%EC%A6%9D%EC%A0%95-%EC%97%90%EC%84%BC%EC%8A%A4-%ED%86%A0%EB%84%88-200ml/38/category/227/display/1/"
  },
  {
    "id": "listed:b2616322796acd13737d2993",
    "name": "포들 오트 세라마이드 벨벳 장벽 크림",
    "category": "moisturizer",
    "listingUrl": "https://podl.co.kr/product/detail.html?product_no=153"
  },
  {
    "id": "listed:748ee9ffdf5ae5432e5eaf80",
    "name": "포들 청보리 히알루론산 워터팡 젤리토너",
    "category": "toner",
    "listingUrl": "https://podl.co.kr/product/new-%EC%B2%AD%EB%B3%B4%EB%A6%AC-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-%EC%9B%8C%ED%84%B0%ED%8C%A1-%EC%A0%A4%EB%A6%AC%ED%86%A0%EB%84%88/185/"
  },
  {
    "id": "listed:30c5e05bf6b7d11d3d432ded",
    "name": "포들 청보리 히알루로닉 프로즌40 에센스 패드",
    "category": "toner",
    "listingUrl": "https://www.podl.co.kr/product/%EC%B2%AD%EB%B3%B4%EB%A6%AC-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%9C%EB%8B%89-%ED%94%84%EB%A1%9C%EC%A6%8C40-%EC%97%90%EC%84%BC%EC%8A%A4-%ED%8C%A8%EB%93%9C/116/category/53/display/1/"
  },
  {
    "id": "listed:6e3647a5991d447b26464c08",
    "name": "포들 밤 PHA 포어 pH 밸런스 토너 패드",
    "category": "toner",
    "volume": "70매",
    "listingUrl": "https://www.podl.co.kr/product/%EB%B0%A4-pha-%ED%8F%AC%EC%96%B4-ph-%EB%B0%B8%EB%9F%B0%EC%8A%A4-%ED%86%A0%EB%84%88-%ED%8C%A8%EB%93%9C/199/category/1/display/3/?icid=MAIN.product_listmain_2"
  },
  {
    "id": "listed:6ccbe189bc71dbe731dc9053",
    "name": "포들 밤 NAD 포어 수분 밸런스 로션",
    "category": "moisturizer",
    "listingUrl": "https://www.podl.co.kr/product/%EB%AA%A8%EA%B3%B5-%ED%94%84%EB%9D%BC%EC%9D%B4%EB%A8%B8-%EC%88%98%EB%B6%84-%EB%A1%9C%EC%85%98/239/category/1/display/3/?icid=MAIN.product_listmain_2"
  }
];

test.each(listings)("finds and restores the domestic search product $name", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  const query = listing.volume ? `${listing.name} ${listing.volume}` : listing.name;
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toEqual(verifiedFormulas[product.id] ?? null);
  expect(getRankedProductCandidates(listing.category, 30).map(candidate => candidate.id)).not.toContain(listing.id);
});
