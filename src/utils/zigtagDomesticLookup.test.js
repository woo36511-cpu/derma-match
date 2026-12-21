import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const expectedListings = [
  {
    "id": "listed:e17f1c37ffbf560824470d62",
    "category": "cleanser",
    "volume": "90g",
    "sourceProductId": "71",
    "formulaAvailable": true
  },
  {
    "id": "listed:ba562e81be89b385f6f0e314",
    "category": "serum",
    "volume": "24ml",
    "sourceProductId": "60"
  },
  {
    "id": "listed:56e1b9af7352f032d0e4e72a",
    "category": "toner",
    "volume": "140ml",
    "sourceProductId": "38"
  },
  {
    "id": "listed:8b3baf80cb4639b902faca63",
    "category": "toner",
    "volume": "100ml",
    "sourceProductId": "11"
  }
];

test.each(expectedListings)("keeps ZIGTAG SKU $sourceProductId searchable without recommendation approval", ({ id, category, volume, sourceProductId, formulaAvailable }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, volume, sourceProductId, brand: "직택", listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["moisturizer"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(Boolean(readOfficialFormula(null, product))).toBe(Boolean(formulaAvailable));
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test("publishes the reviewed current domestic ZIGTAG cleanser disclosure", () => {
  const id = "listed:e17f1c37ffbf560824470d62";
  const product = getRoutineLookupProduct(id);
  const formula = readOfficialFormula(null, product);
  expect(formula).toMatchObject({ category: "cleanser", volume: "90g", sourceUrl: product.listingUrl });
  expect(formula.ingredients).toEqual([
    "정제수", "글리세린", "셀룰로오스", "소듐코코일글라이시네이트", "소듐라우로일글루타메이트", "카올린",
    "다이소듐코코암포다이아세테이트", "1,2-헥산다이올", "오일팜오일", "하이드레이티드실리카", "라우릴베타인",
    "소듐클로라이드", "소듐메틸코코일타우레이트", "얼룩파인애플", "에틸헥실글리세린", "향료",
    "하이드록시아세토페논", "포트마리골드꽃", "아크릴레이트/C10-30알킬아크릴레이트크로스폴리머", "부틸렌글라이콜",
    "시트릭애씨드", "폴리글리세릴-3", "얼룩파인애플추출물", "소듐디엔에이", "헥실렌글라이콜",
    "하이드로제네이티드레시틴", "병풀추출물", "무화과추출물", "옥수수배아오일", "베타-글루칸",
    "세라마이드엔피", "카프릴릭/카프릭트라이글리세라이드", "카프릴로일살리실릭애씨드", "감나무잎추출물",
    "포도추출물", "잇꽃꽃추출물", "호장근뿌리추출물", "커피콩추출물", "녹차추출물", "밤껍질추출물",
    "초피나무열매추출물", "펜타에리스리틸테트라-다이-t-부틸하이드록시하이드로신나메이트"
  ]);
  expect(getRankedProductCandidates("cleanser", 20).map(candidate => candidate.id)).not.toContain(id);
});
