import {createHash} from "crypto";
import verifiedFormulas from "../data/verifiedRoutineFormulas.json";
import {readOfficialFormula} from "../services/officialCosmetics";
import {getRoutineLookupProduct} from "./routineLookup";
import {getCurrentRoutineProduct,makeCurrentRoutineEntry} from "./currentRoutineReview";
import {getRankedProductCandidates} from "./routineRecommendation";

const rows = [
  {
    "id": "listed:e972964b67202a31dd74ff30",
    "volume": "90g",
    "category": "cleanser",
    "listingUrl": "https://www.tirtir.co.kr/product/%EB%B0%80%ED%81%AC-%ED%81%AC%EB%A6%AC%EB%AF%B8-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80/1841/category/204/display/1/",
    "evidenceUrl": "https://www.tirtir.co.kr/product/%EB%B0%80%ED%81%AC-%ED%81%AC%EB%A6%AC%EB%AF%B8-%ED%8F%BC-%ED%81%B4%EB%A0%8C%EC%A0%80/1841/category/204/display/1/",
    "count": 47,
    "hash": "bc225aad641d491123efcd03cd7d108c8cadc77a4a4b840edc9430afd4c7725f"
  },
  {
    "id": "listed:302aedba03a115ed2b23d617",
    "volume": "75g",
    "category": "cleanser",
    "listingUrl": "https://www.tirtir.co.kr/product/%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%B6%80%EC%8A%A4%ED%8A%B8-%EC%97%94%EC%9E%90%EC%9E%84-%ED%8C%8C%EC%9A%B0%EB%8D%94-%EC%9B%8C%EC%8B%9C/1998/category/204/display/1/",
    "evidenceUrl": "https://www.tirtir.co.kr/product/%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%B6%80%EC%8A%A4%ED%8A%B8-%EC%97%94%EC%9E%90%EC%9E%84-%ED%8C%8C%EC%9A%B0%EB%8D%94-%EC%9B%8C%EC%8B%9C/1998/category/204/display/1/",
    "count": 19,
    "hash": "923d8ee8d48ef3c60352a6a2132f4da1a5f73a3f0c2ba05aaed0c2373a754223"
  },
  {
    "id": "listed:ed135ebf4001a0c2321dc758",
    "volume": "150ml",
    "category": "toner",
    "listingUrl": "https://www.tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%86%A0%EB%84%88/2029/category/205/display/1/",
    "evidenceUrl": "https://tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%86%A0%EB%84%88/2029/category/203/display/1/",
    "count": 91,
    "hash": "9a2d3a0a6d7e6a5a3789c0bf2737b4d08008cd2cd5b26dce6cdcf275e0cc68fc"
  },
  {
    "id": "listed:23950c7ee5affa8c72eb1875",
    "volume": "50ml",
    "category": "moisturizer",
    "listingUrl": "https://www.tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%81%AC%EB%A6%BC/2030/category/218/display/1/",
    "evidenceUrl": "https://tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%81%AC%EB%A6%BC/2030/category/203/display/1/",
    "count": 103,
    "hash": "ac05dfe24acec78cfb1426ff49cee08a0e0f1636cccbe9608818b9cc6b7a604d"
  },
  {
    "id": "listed:ef724275c097013ff9dd05af",
    "volume": "190ml",
    "category": "cleanser",
    "listingUrl": "https://www.tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-%ED%88%AC-%ED%8F%BC/2032/category/204/display/1/",
    "evidenceUrl": "https://www.tirtir.co.kr/product/%EB%B9%84%ED%83%80-%EA%B8%80%EB%A3%A8%ED%83%80%EC%B9%98%EC%98%A8-3x-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%98%A4%EC%9D%BC-%ED%88%AC-%ED%8F%BC/2032/category/204/display/1/",
    "count": 51,
    "hash": "cf6fd9bf0d8bed0919f1935a33e06370a4e4ea73a15c2afa292608ac1767a86c"
  },
  {
    "id": "listed:87509a2bbe515c1afc5ec6f1",
    "volume": "150ml",
    "category": "cleanser",
    "listingUrl": "https://www.tirtir.co.kr/product/%ED%8F%AC%EB%A0%89%EC%85%80-%EC%84%B8%EB%B2%94-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%EB%A8%B8%EB%93%9C-%ED%8F%BC/2094/category/204/display/1/",
    "evidenceUrl": "https://www.tirtir.co.kr/product/%ED%8F%AC%EB%A0%89%EC%85%80-%EC%84%B8%EB%B2%94-%EC%BB%A8%ED%8A%B8%EB%A1%A4-%EB%A8%B8%EB%93%9C-%ED%8F%BC/2094/category/204/display/1/",
    "count": 56,
    "hash": "eb240fb86d539656bb5d78a4daa3a2bab82153b024437f6eb08c3412e7a4e6fa"
  }
];

test.each(rows)("keeps the exact Korean TIRTIR disclosure and search identity for $id", ({id,volume,category,listingUrl,evidenceUrl,count,hash}) => {
  const product=getRoutineLookupProduct(id);
  expect(product).toMatchObject({id,volume,category,listingUrl});
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const formula=readOfficialFormula(null,product);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula.evidenceUrl).toBe(evidenceUrl);
  expect(formula.ingredients).toHaveLength(count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(hash);
  expect(getRankedProductCandidates(category,30).map(candidate=>candidate.id)).not.toContain(id);
});
