import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  {
    id: "listed:4edc9eb5983a310ed6723d7a",
    name: "주닥 포어 딥 엔자임 마이크로폴리언트",
    sourceProductId: "14",
    category: "cleanser"
  },
  {
    id: "listed:8ccfe24c3c5069277a8280ea",
    name: "주닥 저온추출 어성초 나이아신아마이드 토너",
    sourceProductId: "11",
    category: "toner",
    volume: "250ml",
    formulaAvailable: true
  },
  {
    id: "listed:c64ca06ce853a6c5e3357ce9",
    name: "주닥 펑션 No.1 녹차 토너",
    sourceProductId: "9",
    category: "toner"
  },
  {
    id: "listed:edefff3d7b16db4085f666ab",
    name: "주닥 프로폴리스 C 에너지 앰플",
    sourceProductId: "68",
    category: "serum",
    volume: "30ml"
  },
  {
    id: "listed:e39769dba2e12c4322b3293f",
    name: "주닥 안티에이지 EGF 리페어 앰플",
    sourceProductId: "54",
    category: "serum",
    formulaAvailable: true,
    volume: "30ml"
  },
  {
    id: "listed:736005af96e30589e429516e",
    name: "주닥 히알루이드 C 수딩 앰플",
    sourceProductId: "27",
    category: "serum",
    formulaAvailable: true,
    volume: "30ml"
  },
  {
    id: "listed:cedc9a009b53c9fb125ca0e4",
    name: "주닥 시카 EGF 리페어 리치 크림",
    sourceProductId: "45",
    category: "moisturizer",
    formulaAvailable: true
  },
  {
    id: "listed:07195f63fb419d14563ee756",
    name: "주닥 인텐스 모이스트 B5 소프트 크림",
    sourceProductId: "39",
    category: "moisturizer",
    formulaAvailable: true
  }
];

test.each(products)("keeps JOODOC product $id searchable and outside recommendations", ({ id, name, sourceProductId, category, volume, formulaAvailable }) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    brand: "주닥",
    brandAlias: "JOODOC",
    category,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false
  });
  expect(product.volume).toBe(volume);
  expect(product.listingUrl).toContain(`/${sourceProductId}/category/96/display/1/`);
  expect(searchRoutineProducts(name, 20, false, [category]).matches).toContain(product);
  const otherCategory = category === "cleanser" ? "toner" : "cleanser";
  expect(searchRoutineProducts(name, 20, false, [otherCategory]).matches).not.toContain(product);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(Boolean(readOfficialFormula(null, product))).toBe(Boolean(formulaAvailable));
  expect(getRankedProductCandidates(category, 20).map((row) => row.id)).not.toContain(id);
});


test("publishes the reviewed current domestic JOODOC heartleaf toner disclosure", () => {
  const id = "listed:8ccfe24c3c5069277a8280ea";
  const product = getRoutineLookupProduct(id);
  const formula = readOfficialFormula(null, product);
  expect(product).toMatchObject({ id, category: "toner", volume: "250ml", sourceProductId: "11" });
  expect(formula).toMatchObject({ category: "toner", volume: "250ml", sourceUrl: product.listingUrl });
  expect(formula.ingredients).toEqual([
    "약모밀추출물 (88%)",
    "나이아신아마이드 (5%)",
    "부틸렌글라이콜",
    "1,2-헥산다이올",
    "트레할로오스",
    "판테놀 (1%)",
    "소듐하이알루로네이트"
  ]);
  expect(getRankedProductCandidates("toner", 20).map((row) => row.id)).not.toContain(id);
});

const reviewedDomesticFormulas = [
  {
    id: "listed:e39769dba2e12c4322b3293f",
    category: "serum",
    volume: "30ml",
    sourceProductId: "54",
    ingredients: [
      "정제수",
      "글리세린",
      "나이아신아마이드 (3%)",
      "글라이코실트레할로우스",
      "하이드로제네이티드스타치하이드롤리세이트",
      "베타글루칸",
      "벼캘러스배양추출물",
      "판테놀 (1%)",
      "바실러스/소이빈발효추출물",
      "1,2-헥산다이올",
      "소듐하이알루로네이트",
      "식물재추출물",
      "만니톨",
      "벼에스에이치-올리고펩타이드-1 (10ppm)",
      "아데노신"
    ]
  },
  {
    id: "listed:736005af96e30589e429516e",
    category: "serum",
    volume: "30ml",
    sourceProductId: "27",
    ingredients: [
      "다마스크장미꽃수",
      "정제수",
      "나이아신아마이드 (3%)",
      "에리스리톨",
      "부틸렌글라이콜",
      "1,2-헥산다이올",
      "3-O-에틸아스코빅애씨드 (1%)",
      "프로판다이올",
      "판테놀",
      "소듐하이알루로네이트(3010 ppm)",
      "폴리글리세릴-10라우레이트",
      "폴리글리세릴-4라우레이트",
      "베타인",
      "소듐시트레이트",
      "알란토인",
      "카프릴릴/카프릴글루코사이드",
      "에틸헥실글리세린",
      "아데노신",
      "아시아티코사이드",
      "다이소듐이디티에이",
      "다이프로필렌글라이콜",
      "덱스트린",
      "비사보롤",
      "시트릭애씨드",
      "토코페롤",
      "아이소프로필미리스테이트",
      "다마스크장미꽃오일",
      "하이드록시프로필트라이모늄하이알루로네이트 (1ppm)",
      "소듐아세틸레이티드하이알루로네이트(0.1ppm)",
      "하이드롤라이즈드하이알루로닉애씨드 (0.1ppm)",
      "하이알루로닉애씨드(0.025ppm)",
      "소듐하이알루로네이트크로스폴리머(0.01ppm)",
      "하이드롤라이즈드소듐하이알루로네이트(0.01ppm)",
      "포타슘하이알루로네이트(0.002ppm)",
      "아세틸헥사펩타이드-8",
      "팔미토일트라이펩타이드-1"
    ]
  },
  {
    id: "listed:cedc9a009b53c9fb125ca0e4",
    category: "moisturizer",
    sourceProductId: "45",
    ingredients: [
      "병풀잎수(50%)",
      "병풀추출물",
      "부틸렌글라이콜",
      "카프릴릭/카프릭트라이글리세라이드",
      "세테아릴알코올",
      "1,2-헥산다이올",
      "판테놀(3%)",
      "나이아신아마이드(3%)",
      "시어버터",
      "폴리글리세릴-2스테아 레이트",
      "부틸렌글라이콜다이카프릴레이트/다이카프레이트",
      "글리세릴스테아레이트",
      "페닐트라이메티콘",
      "정제수",
      "스테아릴알코올",
      "글리세린",
      "스쿠알란",
      "락토바실러스발효물",
      "에틸헥실글리세린",
      "시트릭애씨드",
      "미리스틱애씨드",
      "팔미틱애씨드",
      "다이메티콘",
      "트레할로오스",
      "세라마이드엔피",
      "에스에이치-올리고펩타이드-1",
      "아세틸헥사펩타이드-8",
      "팔미토일펜타펩타이드-4",
      "알지닌",
      "카보머",
      "포도씨오일",
      "헥사데케인",
      "암모늄아크릴로일다이메틸타우레이트/브이피코폴리머",
      "테트라데케인",
      "아데노신",
      "도데칸",
      "카프릴릴글라이콜",
      "옥타데케인",
      "에이코세인",
      "소듐하이알루로네이트",
      "토코페롤",
      "폴리글리세릴-4카프레이트",
      "하이드로제네이티드 레시틴",
      "스테아릭애씨드",
      "아시아티코사이드",
      "마데카소사이드",
      "호호바씨오일",
      "로즈힙열매오일",
      "달맞이꽃오일",
      "콜레스테롤"
    ]
  },
  {
    id: "listed:07195f63fb419d14563ee756",
    category: "moisturizer",
    sourceProductId: "39",
    ingredients: [
      "정제수", "부틸렌글라이콜", "카프릴릭/카프릭트라이글리세라이드", "글리세린", "나이아신아마이드",
      "다이카프릴릴카보네이트", "세테아릴알코올", "메틸글루세스-20", "판테놀", "해바라기씨오일",
      "글리세릴스테아레이트", "1,2-헥산다이올", "하이드로제네이티드레시틴", "트레할로오스", "마데카소사이드",
      "폴리아크릴레이트-13", "비즈왁스", "폴리아이소부텐", "콜레스테롤", "에틸헥실글리세린",
      "카프릴릴글라이콜", "스쿠알란", "보리지씨오일", "세라마이드 엔피", "세라마이드엔지",
      "세라마이드에이피", "세라마이드이오피", "세라마이드에이에스", "피토스핑고신", "엑토인",
      "아데노신", "소듐하이알루로네이트", "폴리솔베이트20", "솔비탄아이소스테아레이트", "펜틸렌글라이콜",
      "스테아릭애씨드"
    ]
  }
];

test.each(reviewedDomesticFormulas)(
  "publishes the reviewed current domestic JOODOC disclosure for $id",
  ({ id, category, volume, sourceProductId, ingredients }) => {
    const product = getRoutineLookupProduct(id);
    const formula = readOfficialFormula(null, product);
    expect(product).toMatchObject({ id, category, sourceProductId });
    expect(product.volume).toBe(volume);
    expect(formula).toMatchObject({ category, sourceUrl: product.listingUrl });
    expect(formula.volume).toBe(volume);
    expect(formula.ingredients).toEqual(ingredients);
    expect(getRankedProductCandidates(category, 20).map((row) => row.id)).not.toContain(id);
  }
);

