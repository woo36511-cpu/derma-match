import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:5fa1286373d9400876a33eca","toner","70매"],
  ["listed:cc29bc8b890cab015f4d3086","cleanser","200ml"],
  ["listed:5632d61d3482bffe739c2b4f","moisturizer","50ml"],
  ["listed:a2bf05f05ae68af137ad01f7","serum","15g"],
  ["listed:ddf16a04d06e600a4d9351a4","toner","300ml"],
  ["listed:4fb0e3991258350a902866ec","serum","30ml"],
  ["listed:516e4b6a91b0356798d9f35a","moisturizer","50ml"],
  ["listed:a22bb20e0e3e4b3a3a6b5f86","serum","50ml"],
])("the domestic listing %s is searchable and available for routine recording", (id, category, volume) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category, listingOnly: true, formulaVerified: false });
  expect(product.volume).toBe(volume ?? undefined);
  const query = volume ? product.name + " " + volume : product.name;
  expect(exactRoutineLookupProducts(query, category)).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test.each(["listed:42f7118a2b59173b99a4d37b","listed:d7f9f389807ddd3fc0bc85d0","listed:8f0a254fade84dda65f5799d","listed:66bd9cc2cd715f3e7c66d20c"])(
  "existing search ID %s still resolves",
  (id) => {
    const product = getRoutineLookupProduct(id);
    expect(product?.id).toBe(id);
    expect(exactRoutineLookupProducts(product.name, product.category)).toContain(product);
  },
);

test("Molvany Articica remains the same non-recommended listing in the serum filter", () => {
  const product = getRoutineLookupProduct("listed:66bd9cc2cd715f3e7c66d20c");
  expect(product).toMatchObject({category:"serum",listingOnly:true,formulaVerified:false,listingUrl:"https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000219966"});
  expect(exactRoutineLookupProducts(product.name,"serum")).toContain(product);
  expect(searchRoutineProducts(product.name,12,false,["toner"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(products.some(candidate => candidate.id === product.id)).toBe(false);
});
