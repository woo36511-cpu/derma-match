import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  {
    id: "listed:bd2ef031a94051945279f3db",
    name: "코스노리 피디알엔 리페어 에센셜 플루이드",
    category: "moisturizer",
    volume: "120ml",
    sourceProductId: "518",
    listingUrl: "https://www.cosnori.com/product/detail.html?cate_no=89&display_group=1&product_no=518"
  },
  {
    id: "listed:a371c9e2b34dc35107af0a61",
    name: "코스노리 마이크로 액티브 클렌징 폼",
    category: "cleanser",
    volume: "150ml",
    sourceProductId: "152",
    listingUrl: "https://www.cosnori.com/product/detail.html?cate_no=89&display_group=1&product_no=152"
  }
];

test.each(products)("keeps the domestic COSNORI product searchable by its original ID: $id", expected => {
  const product = getRoutineLookupProduct(expected.id);
  expect(product).toMatchObject({ ...expected, brand: "코스노리", listingOnly: true, formulaVerified: false });
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, product.category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [product.category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(product.category, 20).map(candidate => candidate.id)).not.toContain(product.id);
});

test.each([
  {
    id: "listed:bd2ef031a94051945279f3db",
    name: "코스노리 피디알엔 리페어 에센셜 플루이드",
    category: "moisturizer",
    volume: "120ml",
    sourceUrl: "https://m.cosnori.com/product/detail.html?cate_no=43&display_group=3&product_no=518"
  },
  {
    id: "listed:a371c9e2b34dc35107af0a61",
    name: "코스노리 마이크로 액티브 클렌징 폼",
    category: "cleanser",
    volume: "150ml",
    sourceUrl: "https://m.cosnori.com/product/detail.html?cate_no=43&display_group=1&product_no=152"
  }
])("connects the reviewed domestic COSNORI formula without changing recommendation eligibility: $id", expected => {
  const { id, ...formula } = expected;
  const product = getRoutineLookupProduct(id);
  expect(readOfficialFormula(null, product)).toMatchObject(formula);
});

test.each(["lookup:cosnori:339", "lookup:cosnori:569", "listed:e1b7a04168e5bf1c686428b9"])(
  "preserves the existing COSNORI lookup ID %s",
  id => {
    const product = getRoutineLookupProduct(id);
    expect(product).toMatchObject({ id, brand: "코스노리" });
    expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  }
);
