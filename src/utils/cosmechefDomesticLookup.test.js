import { createHash } from "crypto";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  ["listed:cc53f0a6b9f5a4419885648e", "코스메쉐프 흑당고 진액 영양 60초 고체 세안팩", "cleanser", "105g", "906"],
  ["listed:28715f1ae88ae221d8760e27", "코스메쉐프 수향 세콜지 클렌징 오일", "cleanser", "200ml", "653"],
  ["listed:794ddc79143678e55ee31016", "코스메쉐프 백당고 막걸리 광채 버블 에센스", "serum", "120ml", "654"],
  ["listed:dbfa99cfc251f0ea72cfec3b", "코스메쉐프 백당고 막걸리 광채 앰플 미스트", "serum", "100ml", "872"],
  ["listed:555ce1cfb704d27f7f7c21f9", "코스메쉐프 백당고 막걸리 백옥빛 크림", "moisturizer", "50ml", "303"],
  ["listed:3a7f06d7dabb321c374274d3", "코스메쉐프 흑당고 진액 영양 탄력크림", "moisturizer", "50ml", "169"]
];

test.each(products)("keeps the domestic COSMECHEF product searchable by its stable ID: %s", (id, name, category, volume, sourceProductId) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    brand: "코스메쉐프",
    brandAlias: "COSMECHEF",
    category,
    volume,
    sourceProductId,
    listingOnly: true,
    formulaVerified: false
  });
  expect(id).toBe(`listed:${createHash("sha256").update(product.listingUrl).digest("hex").slice(0, 24)}`);
  const query = product.name + " " + product.volume;
  expect(exactRoutineLookupProducts(query, category)).toContain(product);
  expect(searchRoutineProducts(query, 20, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 20, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test.each([
  "listed:cc53f0a6b9f5a4419885648e",
  "listed:28715f1ae88ae221d8760e27",
  "listed:794ddc79143678e55ee31016"
])("keeps the unreviewed COSMECHEF formula pending: %s", id => {
  expect(readOfficialFormula(null, getRoutineLookupProduct(id))).toBeNull();
});

test.each([
  ["listed:dbfa99cfc251f0ea72cfec3b", "코스메쉐프 백당고 막걸리 광채 앰플 미스트", "serum", "100ml", 45],
  ["listed:555ce1cfb704d27f7f7c21f9", "코스메쉐프 백당고 막걸리 백옥빛 크림", "moisturizer", "50ml", 53],
  ["listed:3a7f06d7dabb321c374274d3", "코스메쉐프 흑당고 진액 영양 탄력크림", "moisturizer", "50ml", 29]
])("connects the reviewed domestic COSMECHEF formula without changing recommendation eligibility: %s", (id, name, category, volume, ingredientCount) => {
  const formula = readOfficialFormula(null, getRoutineLookupProduct(id));
  expect(formula).toMatchObject({ name, category, volume });
  expect(formula.ingredients).toHaveLength(ingredientCount);
});

test.each([
  "listed:94d9786a83b6da78059fcc34",
  "listed:6d24c9f9f6bb8f0cdd00d72b",
  "listed:d37ed240609a464d03a47b94",
  "listed:da55156be0ee4cc50b3e7bbd"
])("preserves the existing COSMECHEF lookup ID %s", id => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand: "코스메쉐프" });
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
});
