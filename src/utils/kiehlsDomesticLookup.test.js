import { createHash } from "crypto";
import formulas from "../data/verifiedRoutineFormulas.json";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const listings = [
  {
    "id": "listed:f6dbe9b87b011eebcbd72f2e",
    "name": "키엘 미드나잇 클렌징오일",
    "category": "cleanser",
    "brand": "키엘",
    "brandAlias": "Kiehl's",
    "volume": "175ml",
    "sourceProductId": "KHL919",
    "listingUrl": "https://www.kiehls.co.kr/kr/%ED%82%A4%EC%97%98-%EB%AF%B8%EB%93%9C%EB%82%98%EC%9E%87-%ED%81%B4%EB%A0%8C%EC%A7%95%EC%98%A4%EC%9D%BC/KHL919.html?dwvar_KHL919_size=175_ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:9e58c8190830b60a91bf7b4c",
    "name": "키엘 밀크 필링 토너",
    "category": "toner",
    "brand": "키엘",
    "brandAlias": "Kiehl's",
    "volume": "200ml",
    "sourceProductId": "WW0115KIE",
    "listingUrl": "https://www.kiehls.co.kr/kr/daily-refining-milk-peel-toner/WW0115KIE.html?dwvar_WW0115KIE_size=200ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:76436e1ec8fa0de081c3b34c",
    "name": "키엘 수퍼 세럼",
    "category": "serum",
    "brand": "키엘",
    "brandAlias": "Kiehl's",
    "volume": "50ml",
    "sourceProductId": "WW0116KIE",
    "listingUrl": "https://www.kiehls.co.kr/kr/%ED%82%A4%EC%97%98-%EC%88%98%ED%8D%BC-%EC%84%B8%EB%9F%BC/WW0116KIE.html?dwvar_WW0116KIE_size=50ml",
    "listingOnly": true,
    "formulaVerified": false
  },
  {
    "id": "listed:7c321cffb307d440b561610a",
    "name": "키엘 수퍼 소프트 크림",
    "category": "moisturizer",
    "brand": "키엘",
    "brandAlias": "Kiehl's",
    "volume": "50ml",
    "sourceProductId": "WW0250KIE",
    "listingUrl": "https://www.kiehls.co.kr/kr/%ED%82%A4%EC%97%98-%EC%88%98%ED%8D%BC-%EC%86%8C%ED%94%84%ED%8A%B8-%ED%81%AC%EB%A6%BC/WW0250KIE.html?dwvar_WW0250KIE_size=50ml",
    "listingOnly": true,
    "formulaVerified": false
  }
];

const verified = {
  "listed:f6dbe9b87b011eebcbd72f2e": {
    "url": "https://www.kiehls.co.kr/kr/%ED%82%A4%EC%97%98-%EB%AF%B8%EB%93%9C%EB%82%98%EC%9E%87-%ED%81%B4%EB%A0%8C%EC%A7%95%EC%98%A4%EC%9D%BC/KHL919.html?dwvar_KHL919_size=175_ml",
    "count": 24,
    "hash": "1f11ce97cf0d6ee16b484e1646bb854536bbc6e099e409656d4bef599dd9aa52"
  },
  "listed:9e58c8190830b60a91bf7b4c": {
    "url": "https://www.kiehls.co.kr/kr/daily-refining-milk-peel-toner/WW0115KIE.html",
    "count": 26,
    "hash": "80ceb408ffa7667b843b4ea318bd8b9c52a1d304a0ac6235e3abb5fbe778257a"
  },
  "listed:76436e1ec8fa0de081c3b34c": {
    "url": "https://www.kiehls.co.kr/kr/%ED%82%A4%EC%97%98-%EC%88%98%ED%8D%BC-%EC%84%B8%EB%9F%BC/WW0116KIE.html",
    "count": 36,
    "hash": "e4d790cf7826352a5a31e352db65641f84136793fac8125ec064092809fd46dc"
  },
  "listed:7c321cffb307d440b561610a": {
    "url": "https://www.kiehls.co.kr/kr/%ED%82%A4%EC%97%98-%EC%88%98%ED%8D%BC-%EC%86%8C%ED%94%84%ED%8A%B8-%ED%81%AC%EB%A6%BC/WW0250KIE.html",
    "count": 37,
    "hash": "55f995c28ba4bbe0f477c06722e6c622f66eeebcf194cd9edd8cdf6f05294247"
  }
};

test.each(listings)("preserves $name search and routine access with exact domestic formula but without recommendation approval", listing => {
  const product = getRoutineLookupProduct(listing.id);
  expect(product).toMatchObject(listing);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, listing.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [listing.category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  const proof = verified[listing.id];
  const formula = readOfficialFormula(null, product);
  expect(formula).toBe(formulas[listing.id]);
  expect(product.officialUrl).toBe(proof.url);
  expect(formula.sourceUrl).toBe(proof.url);
  expect(formula.evidenceUrl).toBe(proof.url);
  expect(formula.ingredients).toHaveLength(proof.count);
  expect(createHash("sha256").update(JSON.stringify(formula.ingredients)).digest("hex")).toBe(proof.hash);
  expect(getRankedProductCandidates(listing.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});
