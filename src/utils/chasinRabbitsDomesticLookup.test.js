import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const reviewedProducts = [
  {
    id: "listed:2b74172f45bac1e023875d31",
    name: "체이싱래빗 애플잼 스크럽 비건 클렌징 폼",
    category: "cleanser",
    volume: "120ml",
    sourceProductId: "1000002335",
    ingredients: [
      "글리세린", "정제수", "소듐코코일이세티오네이트", "셀룰로오스", "1,2-헥산다이올",
      "소듐코코일글라이시네이트", "소듐메틸코코일타우레이트", "하이드록시프로필스타치포스페이트",
      "솔비톨", "시트릭애씨드", "베타인", "글리세릴스테아레이트", "소듐클로라이드",
      "사과추출물(3,000 ppm)", "카프릴릴글라이콜", "에틸헥실글리세린", "향료", "녹두가루",
      "사과식이섬유(1,000 ppm)", "잔탄검", "부틸렌글라이콜", "다이소듐이디티에이",
      "소듐코코일애플아미노산(25.5 ppm)", "황련뿌리추출물", "맥아추출물", "헥실렌글라이콜",
      "카프릴로일살리실릭애씨드", "글루코노락톤", "살리실릭애씨드", "프로판다이올",
      "테트라소듐이디티에이", "자일리틸글루코사이드", "안하이드로자일리톨", "비니거", "자일리톨",
      "얼룩파인애플추출물", "귤껍질추출물", "파파야열매추출물", "마트리카리아꽃추출물",
      "캐모마일꽃추출물", "포트마리골드꽃추출물", "히비스커스꽃추출물", "라벤더꽃추출물",
      "콘민트잎추출물", "로즈마리꽃추출물", "살비아잎추출물", "구아이아줄렌"
    ]
  },
  {
    id: "listed:4ff3d86885951aea7849cd0d",
    name: "체이싱래빗 매직뷰티슈룸 에센스",
    category: "serum",
    volume: "200ml",
    sourceProductId: "1000001841",
    ingredients: ["흰목이버섯추출물"]
  }
];

test.each(reviewedProducts)(
  "keeps the domestic CHASIN' RABBITS product searchable with its reviewed formula: $id",
  expected => {
    const product = getRoutineLookupProduct(expected.id);
    const query = product.name + " " + product.volume;

    expect(product).toMatchObject({
      id: expected.id,
      name: expected.name,
      brand: "체이싱래빗",
      category: expected.category,
      volume: expected.volume,
      sourceProductId: expected.sourceProductId,
      listingOnly: true,
      formulaVerified: false
    });
    expect(exactRoutineLookupProducts(query, expected.category)).toContain(product);
    expect(searchRoutineProducts(query, 20, false, [expected.category]).matches).toContain(product);
    expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
    expect(readOfficialFormula(null, product)).toEqual(expect.objectContaining({
      category: expected.category,
      volume: expected.volume,
      sourceUrl: product.listingUrl,
      ingredients: expected.ingredients
    }));
    expect(getRankedProductCandidates(expected.category, 20).map(candidate => candidate.id))
      .not.toContain(expected.id);
  }
);
