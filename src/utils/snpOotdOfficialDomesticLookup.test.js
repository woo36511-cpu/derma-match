import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "name": "OOTD 그린 플럼 약산성 클렌징 오일",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "182",
    "listingUrl": "https://ootdbeauty.kr/product/%EA%B7%B8%EB%A6%B0-%ED%94%8C%EB%9F%BC-%EC%95%BD%EC%82%B0%EC%84%B1-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-200ml/182/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:0af5685aa0a2c9779def95c5"
  },
  {
    "name": "OOTD 어성초 포어 제로 클렌징 오일",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "183",
    "listingUrl": "https://ootdbeauty.kr/product/%EC%96%B4%EC%84%B1%EC%B4%88-%ED%8F%AC%EC%96%B4-%EC%A0%9C%EB%A1%9C-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-200ml/183/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:dcf6c077f6a9230433e71762"
  },
  {
    "name": "OOTD 브라이트닝 키위 비타민씨 클렌징 오일",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "cleanser",
    "volume": "200ml",
    "sourceProductId": "256",
    "listingUrl": "https://ootdbeauty.kr/product/%EB%B8%8C%EB%9D%BC%EC%9D%B4%ED%8A%B8%EB%8B%9D-%ED%82%A4%EC%9C%84-%EB%B9%84%ED%83%80%EB%AF%BC%EC%94%A8-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-200ml/256/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:5870ff33bebc52c6b6e3ff85"
  },
  {
    "name": "OOTD 다크 스팟 비타민C 클렌징 젤",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "cleanser",
    "volume": "250ml",
    "sourceProductId": "268",
    "listingUrl": "https://ootdbeauty.kr/product/new-%EB%8B%A4%ED%81%AC-%EC%8A%A4%ED%8C%9F-%EB%B9%84%ED%83%80%EB%AF%BCc-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%A0%A4-250ml/268/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:ed7d8b756386194e62e30582"
  },
  {
    "name": "OOTD 펩타이드 스킨 배리어 크림",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "65",
    "listingUrl": "https://ootdbeauty.kr/product/%ED%8E%A9%ED%83%80%EC%9D%B4%EB%93%9C-%EC%8A%A4%ED%82%A8-%EB%B0%B0%EB%A6%AC%EC%96%B4-%ED%81%AC%EB%A6%BC-50ml/65/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:829a1695817bed0768c5f08e"
  },
  {
    "name": "OOTD 스네일 뮤신 리프팅 크림",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "moisturizer",
    "volume": "100ml",
    "sourceProductId": "66",
    "listingUrl": "https://ootdbeauty.kr/product/%EC%8A%A4%EB%84%A4%EC%9D%BC-%EB%AE%A4%EC%8B%A0-%EB%A6%AC%ED%94%84%ED%8C%85-%ED%81%AC%EB%A6%BC-100ml/66/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:24d2ca886cc938225b5f7b8c"
  },
  {
    "name": "OOTD 세라마이드 글로우 모이스처 크림",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "180",
    "listingUrl": "https://ootdbeauty.kr/product/%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C-%EA%B8%80%EB%A1%9C%EC%9A%B0-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%ED%81%AC%EB%A6%BC-50ml/180/category/47/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:de41d7aab0552ac14e09757a"
  },
  {
    "name": "OOTD 다크 스팟 비타민씨 크림",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "269",
    "listingUrl": "https://ootdbeauty.kr/product/new-%EB%8B%A4%ED%81%AC-%EC%8A%A4%ED%8C%9F-%EB%B9%84%ED%83%80%EB%AF%BC%EC%94%A8-%ED%81%AC%EB%A6%BC-50ml/269/category/56/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:9aef4f4ba8dace20dfb6d741"
  },
  {
    "name": "OOTD 다크스팟 비타민씨 토너",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "toner",
    "volume": "250ml",
    "sourceProductId": "108",
    "listingUrl": "https://ootdbeauty.kr/product/%EB%8B%A4%ED%81%AC%EC%8A%A4%ED%8C%9F-%EB%B9%84%ED%83%80%EB%AF%BC%EC%94%A8-%ED%86%A0%EB%84%88-250ml/108/category/53/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:06dd82234aae4151446a4240"
  },
  {
    "name": "OOTD 클래리파잉 나이아신아마이드 세럼",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "110",
    "listingUrl": "https://ootdbeauty.kr/product/%ED%81%B4%EB%9E%98%EB%A6%AC%ED%8C%8C%EC%9E%89-%EB%82%98%EC%9D%B4%EC%95%84%EC%8B%A0%EC%95%84%EB%A7%88%EC%9D%B4%EB%93%9C-%EC%84%B8%EB%9F%BC-50ml/110/category/55/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:2c8ed5ce958b42db0ad6c191"
  },
  {
    "name": "OOTD 카퍼 펩타이드 콜라겐 글래스 스킨 앰플",
    "brand": "OOTD",
    "brandAlias": "오오티디뷰티",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "306",
    "listingUrl": "https://ootdbeauty.kr/product/new-%EC%B9%B4%ED%8D%BC-%ED%8E%A9%ED%83%80%EC%9D%B4%EB%93%9C-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EA%B8%80%EB%9E%98%EC%8A%A4-%EC%8A%A4%ED%82%A8-%EC%95%B0%ED%94%8C-50ml/306/category/55/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:f66ade68a66f346b54869e29"
  },
  {
    "name": "SNP 히알루로닉 모공 타이트닝 코렉팅 세럼 리얼샷",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "serum",
    "volume": "30ml",
    "sourceProductId": "3794",
    "listingUrl": "https://snpmall.net/product/%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%9C%EB%8B%89-%EB%AA%A8%EA%B3%B5-%ED%83%80%EC%9D%B4%ED%8A%B8%EB%8B%9D-%EC%BD%94%EB%A0%89%ED%8C%85-%EC%84%B8%EB%9F%BC-%EB%A6%AC%EC%96%BC%EC%83%B7-30ml/3794/category/565/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:e0bec4e6c4ce4e3d64618ec7"
  },
  {
    "name": "SNP 히알루로닉 포어 리파인 코렉팅 세럼",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "3792",
    "listingUrl": "https://snpmall.net/product/%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%9C%EB%8B%89-%ED%8F%AC%EC%96%B4-%EB%A6%AC%ED%8C%8C%EC%9D%B8-%EC%BD%94%EB%A0%89%ED%8C%85-%EC%84%B8%EB%9F%BC-50ml/3792/category/565/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:f628d1866fdc62d7ce9d758f"
  },
  {
    "name": "SNP 콜라겐 바운스업 미스트 세럼",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "serum",
    "volume": "100ml",
    "sourceProductId": "3957",
    "listingUrl": "https://snpmall.net/product/%EB%AF%B8%EC%84%B8%EC%95%88%EA%B0%9C%EB%B6%84%EC%82%AC-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%B0%94%EC%9A%B4%EC%8A%A4%EC%97%85-%EB%AF%B8%EC%8A%A4%ED%8A%B8-%EC%84%B8%EB%9F%BC-100ml/3957/category/565/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:4c845ff6c43b9bebf2cd4c99"
  },
  {
    "name": "SNP 살리로닉 폼 클렌저",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "cleanser",
    "volume": "180ml",
    "sourceProductId": "3460",
    "listingUrl": "https://snpmall.net/product/%EC%82%B4%EB%A6%AC%EB%A1%9C%EB%8B%89-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80-180ml/3460/category/569/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:9905ee41d2d0fe9ed0585e30"
  },
  {
    "name": "SNP 콜라겐 바운스업 듀얼수분크림",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "moisturizer",
    "volume": "60ml",
    "sourceProductId": "3956",
    "listingUrl": "https://snpmall.net/product/%EC%86%8D%EA%B4%91%EB%93%80%EC%96%BC%ED%81%AC%EB%A6%BC-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%B0%94%EC%9A%B4%EC%8A%A4%EC%97%85-%EB%93%80%EC%96%BC%EC%88%98%EB%B6%84%ED%81%AC%EB%A6%BC-60ml/3956/category/566/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:290db25137caa0b971d390ab"
  },
  {
    "name": "SNP 콜라겐 바운스업 베리어 크림",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "3799",
    "listingUrl": "https://snpmall.net/product/%EC%9E%A5%EB%B2%BD%ED%83%84%EB%A0%A5%ED%81%AC%EB%A6%BC-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EB%B0%94%EC%9A%B4%EC%8A%A4%EC%97%85-%EB%B2%A0%EB%A6%AC%EC%96%B4-%ED%81%AC%EB%A6%BC-50ml/3799/category/566/display/2/?icid=PRODUCT_LIST.product_listrecommend",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:925bccabdb3e65a4d16cbe2c"
  },
  {
    "name": "SNP 프렙 펩타로닉 모이스처 수분크림",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "moisturizer",
    "volume": "55ml",
    "sourceProductId": "3926",
    "listingUrl": "https://snpmall.net/product/%ED%94%84%EB%A0%99-%ED%8E%A9%ED%83%80%EB%A1%9C%EB%8B%89-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%EC%88%98%EB%B6%84%ED%81%AC%EB%A6%BC-55ml/3926/category/566/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:a21e716f3b30e36edab5a9fb"
  },
  {
    "name": "SNP 프렙 펩타로닉 모이스처 수분 젤크림",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "moisturizer",
    "volume": "55ml",
    "sourceProductId": "3925",
    "listingUrl": "https://snpmall.net/product/%ED%94%84%EB%A0%99-%ED%8E%A9%ED%83%80%EB%A1%9C%EB%8B%89-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%EC%88%98%EB%B6%84-%EC%A0%A4%ED%81%AC%EB%A6%BC-55ml/3925/category/566/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:02dc5715f23cc9a23d11e039"
  },
  {
    "name": "SNP 프렙 살리로닉 크림",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "moisturizer",
    "volume": "55ml",
    "sourceProductId": "3458",
    "listingUrl": "https://snpmall.net/product/%ED%94%84%EB%A0%99-%EC%82%B4%EB%A6%AC%EB%A1%9C%EB%8B%89-%ED%81%AC%EB%A6%BC-55ml/3458/category/566/display/1/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:bcb887deb96ed9429630fd29"
  },
  {
    "name": "SNP 프렙 살리로닉 토너",
    "brand": "SNP",
    "brandAlias": "에스엔피",
    "category": "toner",
    "volume": "220ml",
    "sourceProductId": "3456",
    "listingUrl": "https://snpmall.net/product/snp-%ED%94%84%EB%A0%99-%EC%82%B4%EB%A6%AC%EB%A1%9C%EB%8B%89-%ED%86%A0%EB%84%88-220ml/3456/",
    "listingOnly": true,
    "formulaVerified": false,
    "id": "listed:1ac9dab10af34061ab9ad184"
  }
];

test.each(listings)("searches, filters, and restores $name", listing => {
  const item = getRoutineLookupProduct(listing.id);
  const category = listing.category;
  const query = `${listing.name} ${listing.volume}`;
  const otherCategory = category === "toner" ? "cleanser" : "toner";
  expect(item).toMatchObject(listing);
  expect(item.id).toBe(`listed:${createHash("sha256").update(item.listingUrl).digest("hex").slice(0, 24)}`);
  expect(exactRoutineLookupProducts(query, category)).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(item);
  expect(searchRoutineProducts(query, 20, false, [otherCategory]).matches).not.toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(products.some(candidate => candidate.id === item.id)).toBe(false);
  expect(getRankedProductCandidates(category, 30).map(candidate => candidate.id)).not.toContain(item.id);
});

test("links only the exact 220ml SNP domestic disclosure without approving recommendations", () => {
  const item = getRoutineLookupProduct("listed:1ac9dab10af34061ab9ad184");
  const reviewedAt = Date.parse("2026-12-29T01:00:00Z");
  const formula = readOfficialFormula(null, item, reviewedAt);
  expect(formula).toMatchObject({
    name: "SNP 프렙 살리로닉 토너", category: "toner", volume: "220ml",
    checkedAt: "2026-12-29T00:50:21Z",
    sourceUrl: "https://www.snpmall.net/product/%ED%94%84%EB%A0%99-%EC%82%B4%EB%A6%AC%EB%A1%9C%EB%8B%89-%ED%86%A0%EB%84%88-220ml/3456/category/562/display/1/",
  });
  expect(formula.ingredients).toHaveLength(33);
  expect(createHash("sha256").update(JSON.stringify([
    item.name, item.category, item.volume, formula.sourceUrl, formula.ingredients,
  ])).digest("hex")).toBe("4beec78029a5e1f2109e86f4711fcc04413e1bd6c6df1dc8057c4170276647cd");
  expect(readOfficialFormula(null, { ...item, volume: "999ml" }, reviewedAt)).toBeNull();
});

test.each(listings.filter(listing => ![
  "listed:1ac9dab10af34061ab9ad184",
  "listed:f628d1866fdc62d7ce9d758f",
  "listed:9aef4f4ba8dace20dfb6d741",
].includes(listing.id)))(
  "keeps the unverified formula unavailable for $name",
  listing => expect(readOfficialFormula(null, getRoutineLookupProduct(listing.id))).toBeNull(),
);

test("retains existing OOTD and SNP retail identities", () => {
  expect(getRoutineLookupProduct("listed:17ca6421228c396136bbca23")).toMatchObject({ brand: "OOTD" });
  expect(getRoutineLookupProduct("listed:406f6fcb35863ba3951802fa")).toMatchObject({ brand: "SNP" });
  expect(getRoutineLookupProduct("listed:c594f1a43f619bb391feb1c4")).toMatchObject({ brand: "SNP" });
});
