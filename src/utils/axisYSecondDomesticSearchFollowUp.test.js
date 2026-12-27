import { createHash } from "crypto";
import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  [
    "listed:a50af7d49841db7e1c42f978",
    "엑시스와이 레티놀 딥 퍼밍 세럼",
    "serum",
    "119",
    "30ml",
    "https://www.axis-y.co.kr/product/%EB%A0%88%ED%8B%B0%EB%86%80-%EB%94%A5-%ED%8D%BC%EB%B0%8D-%EC%84%B8%EB%9F%BC-30ml/119/category/24/display/1/"
  ],
  [
    "listed:7afb034ea83bcfc631890aba",
    "엑시스와이 코직 유자 클렌징 워터",
    "cleanser",
    "114",
    "250ml",
    "https://www.axis-y.co.kr/product/%EC%BD%94%EC%A7%81-%EC%9C%A0%EC%9E%90-%ED%81%B4%EB%A0%8C%EC%A7%95-%EC%9B%8C%ED%84%B0-250ml/114/category/24/display/1/"
  ],
  [
    "listed:8c14b69a68147931d28c5662",
    "엑시스와이 트리플 PDRN 젤 토너",
    "toner",
    "110",
    "270ml",
    "https://axis-y.co.kr/product/%ED%8A%B8%EB%A6%AC%ED%94%8C-pdrn-%EC%A0%A4-%ED%86%A0%EB%84%88-270ml/110/category/43/display/1/"
  ],
  [
    "listed:a416442665477e07a1bf9deb",
    "엑시스와이 바이옴 컴포팅 인퓨즈드 토너",
    "toner",
    "61",
    "200ml",
    "https://axis-y.co.kr/product/%EB%B0%94%EC%9D%B4%EC%98%B4-%EC%BB%B4%ED%8F%AC%ED%8C%85-%EC%9D%B8%ED%93%A8%EC%A6%88%EB%93%9C-%ED%86%A0%EB%84%88-200ml/61/category/43/display/1/"
  ],
  [
    "listed:a9a5df8df485978e0c30409e",
    "엑시스와이 어성초 마이타입 수분크림",
    "moisturizer",
    "58",
    "60ml",
    "https://www.axis-y.co.kr/product/%EC%96%B4%EC%84%B1%EC%B4%88-%EB%A7%88%EC%9D%B4%ED%83%80%EC%9E%85-%EC%88%98%EB%B6%84%ED%81%AC%EB%A6%BC-60ml/58/category/24/display/1/"
  ]
])(
  "registers a distinct AXIS-Y domestic item %s only for search",
  (id, name, category, sourceProductId, volume, listingUrl) => {
    expect(id).toBe("listed:" + createHash("sha256").update(listingUrl).digest("hex").slice(0,24));
    const item = getRoutineLookupProduct(id);
    expect(item).toMatchObject({id, category, sourceProductId, volume, listingUrl, listingOnly: true, formulaVerified: false});
    const query = name + " " + volume;
    expect(exactRoutineLookupProducts(query, category)).toContain(item);
    expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(item);
    const wrongCategory = category === "serum" ? "toner" : "serum";
    expect(searchRoutineProducts(query, 20, false, [wrongCategory]).matches).not.toContain(item);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
    expect(readOfficialFormula(null, item)).toBeNull();
    expect(products.some(product => product.id === id)).toBe(false);
    expect(getRankedProductCandidates(category, 30).map(product => product.id)).not.toContain(id);
  }
);

test("preserves existing AXIS-Y listing identities", () => {
  expect(getRoutineLookupProduct("listed:94d3e26995bfed56a6c73257")).toMatchObject({sourceProductId: "56", category: "cleanser"});
  expect(getRoutineLookupProduct("listed:ebfc137f506e49e7e762b239")).toMatchObject({sourceProductId: "116", category: "serum"});
  expect(getRoutineLookupProduct("listed:fa317d07e0027a01eafa9cea")).toMatchObject({category: "serum"});
});
