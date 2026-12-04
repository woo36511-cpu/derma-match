import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import {
  exactRoutineLookupProducts,
  getRoutineLookupProduct,
  searchRoutineProducts,
} from "./routineLookup";

test("the 70ml domestic ampoule can be found and recorded in a routine without recommendation eligibility", () => {
  const id = "listed:0cefa46fa4c17a0833699856";
  const product = getRoutineLookupProduct(id);
  const query = "리덴스 톤앤스팟 코렉터 앰플 대용량 70ml";

  expect(product).toMatchObject({
    id,
    brand: "리덴스",
    category: "serum",
    volume: "70ml",
    listingUrl: "https://www.redence.kr/product/detail.html?product_no=113",
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(query, "serum")).toEqual([product]);
  expect(searchRoutineProducts(query, 12, false, ["serum"]).matches).toContain(product);
  expect(searchRoutineProducts(query, 12, false, ["moisturizer"]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});

test("the existing 30ml retailer listing retains its exact search result and ID", () => {
  const id = "listed:3472876b1ae6cf34620670f3";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, brand: "리덴스", category: "serum" });
  expect(exactRoutineLookupProducts(product.name, "serum")).toEqual([product]);
  expect(searchRoutineProducts("리덴스 톤앤스팟 코렉터 앰플 30ml", 12, false, ["serum"]).matches).toContain(product);
});
