import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const rows = [
  {
    "id": "listed:59b4e2153bad785b617a45d9",
    "name": "오가나셀 더마알엑스 리바이탈 텐션 스킨부스터 50ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "767",
    "listingUrl": "https://www.oganacell.com/product/%EC%98%A4%EA%B0%80%EB%82%98%EC%85%80-%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%A6%AC%EB%B0%94%EC%9D%B4%ED%83%88-%ED%85%90%EC%85%98-%EC%8A%A4%ED%82%A8%EB%B6%80%EC%8A%A4%ED%84%B0-50ml/767/category/94/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:d13432e52936d7517ed57c92",
    "name": "오가나셀 더마알엑스 코어 토닝 스킨부스터 50ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "766",
    "listingUrl": "https://www.oganacell.com/product/%EC%98%A4%EA%B0%80%EB%82%98%EC%85%80-%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EC%BD%94%EC%96%B4-%ED%86%A0%EB%8B%9D-%EC%8A%A4%ED%82%A8%EB%B6%80%EC%8A%A4%ED%84%B0-50ml/766/category/94/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:3a5e048f28eda5d3692b4424",
    "name": "오가나셀 더마알엑스 하이드라 볼륨 스킨부스터 50ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "50ml",
    "sourceProductId": "765",
    "listingUrl": "https://www.oganacell.com/product/%EC%98%A4%EA%B0%80%EB%82%98%EC%85%80-%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%9D%BC-%EB%B3%BC%EB%A5%A8-%EC%8A%A4%ED%82%A8%EB%B6%80%EC%8A%A4%ED%84%B0-50ml/765/category/94/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:50ca56904b4ffb327d7e4e62",
    "name": "오가나셀 바이오 액티옴 젤 크림 50ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "moisturizer",
    "volume": "50ml",
    "sourceProductId": "543",
    "listingUrl": "https://www.oganacell.com/product/%EB%B0%94%EC%9D%B4%EC%98%A4-%EC%95%A1%ED%8B%B0%EC%98%B4-%EC%A0%A4-%ED%81%AC%EB%A6%BC-50ml/543/category/94/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:774406945c2e6bad006669dc",
    "name": "오가나셀 펩타이드 리커버리 크림 250ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "moisturizer",
    "volume": "250ml",
    "sourceProductId": "570",
    "listingUrl": "https://www.oganacell.com/product/%EC%9E%AC%EC%9E%85%EA%B3%A0-%ED%8E%A9%ED%83%80%EC%9D%B4%EB%93%9C-%EB%A6%AC%EC%BB%A4%EB%B2%84%EB%A6%AC-%ED%81%AC%EB%A6%BC-250ml/570/category/46/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:ddaccb7db0d3f75fb8f722cf",
    "name": "오가나셀 더마알엑스 캄 액티브 클렌저 30ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "cleanser",
    "volume": "30ml",
    "sourceProductId": "801",
    "listingUrl": "https://www.oganacell.com/product/%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EC%BA%84-%EC%95%A1%ED%8B%B0%EB%B8%8C-%ED%81%B4%EB%A0%8C%EC%A0%80-30ml/801/category/107/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:17d914f7d9fb4c9b8daa9b51",
    "name": "오가나셀 더마알엑스 브이모드 하이드레이트 업 120ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "120ml",
    "sourceProductId": "744",
    "listingUrl": "https://www.oganacell.com/product/%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A0%88%EC%9D%B4%ED%8A%B8-%EC%97%85-120ml/744/category/94/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:2a545f89936c0f75faa02f08",
    "name": "오가나셀 더마알엑스 브이모드 카밍 업 120ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "120ml",
    "sourceProductId": "743",
    "listingUrl": "https://www.oganacell.com/product/%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-%EC%B9%B4%EB%B0%8D-%EC%97%85-120ml/743/category/110/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:b4fb5bf187f0178701c44637",
    "name": "오가나셀 더마알엑스 브이모드 밸런싱 업 120ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "120ml",
    "sourceProductId": "815",
    "listingUrl": "https://www.oganacell.com/product/new-%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-%EB%B0%B8%EB%9F%B0%EC%8B%B1-%EC%97%85-120ml/815/category/110/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:4aade9ad1e765ffc3198ef39",
    "name": "오가나셀 더마알엑스 브이모드 토닝 업 120ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "120ml",
    "sourceProductId": "814",
    "listingUrl": "https://www.oganacell.com/product/new-%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-%ED%86%A0%EB%8B%9D-%EC%97%85-120ml/814/category/110/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:152bfb3ec70c2c893bdfecb8",
    "name": "오가나셀 더마알엑스 브이모드 퍼밍 업 120ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "120ml",
    "sourceProductId": "813",
    "listingUrl": "https://www.oganacell.com/product/new-%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-%ED%8D%BC%EB%B0%8D-%EC%97%85-120ml/813/category/110/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:9fa74ae5e96fe03ec559a8d6",
    "name": "오가나셀 더마알엑스 브이모드 리바이탈 업 120ml",
    "brand": "오가나셀",
    "brandAlias": "OGANACELL",
    "category": "serum",
    "volume": "120ml",
    "sourceProductId": "812",
    "listingUrl": "https://www.oganacell.com/product/new-%EB%8D%94%EB%A7%88%EC%95%8C%EC%97%91%EC%8A%A4-%EB%B8%8C%EC%9D%B4%EB%AA%A8%EB%93%9C-%EB%A6%AC%EB%B0%94%EC%9D%B4%ED%83%88-%EC%97%85-120ml/812/category/110/display/1/",
    "listingOnly": true,
    "formulaVerified": false
  }
];

test.each(rows)("looks up the exact Korean OGANACELL listing $sourceProductId", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  expect(product.id).toBe("listed:" + createHash("sha256").update(listing.listingUrl).digest("hex").slice(0, 24));
  expect(exactRoutineLookupProducts(listing.name, listing.category)).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category]).matches).toContain(product);
  expect(searchRoutineProducts(listing.name, 20, false, [listing.category === "serum" ? "moisturizer" : "serum"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(getRankedProductCandidates(listing.category, 50).map(candidate => candidate.id)).not.toContain(product.id);
});

