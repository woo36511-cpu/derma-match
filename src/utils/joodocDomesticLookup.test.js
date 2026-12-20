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
    volume: "30ml"
  },
  {
    id: "listed:736005af96e30589e429516e",
    name: "주닥 히알루이드 C 수딩 앰플",
    sourceProductId: "27",
    category: "serum",
    volume: "30ml"
  },
  {
    id: "listed:cedc9a009b53c9fb125ca0e4",
    name: "주닥 시카 EGF 리페어 리치 크림",
    sourceProductId: "45",
    category: "moisturizer"
  },
  {
    id: "listed:07195f63fb419d14563ee756",
    name: "주닥 인텐스 모이스트 B5 소프트 크림",
    sourceProductId: "39",
    category: "moisturizer"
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
  expect(formula).toMatchObject({ id: undefined, category: "toner", volume: "250ml", sourceUrl: product.listingUrl });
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
