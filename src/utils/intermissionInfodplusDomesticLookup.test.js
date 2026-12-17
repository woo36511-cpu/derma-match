import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

test.each([
  ["listed:f0d3413c481921eaa41c1460","68","moisturizer","70ml","https://m.intermissiontime.co.kr/product/%EC%9D%B8%ED%84%B0%EB%AF%B8%EC%85%98-%EB%A0%88%EC%8A%A4%ED%8A%B8-%EC%97%85-%EC%84%B8%EB%9F%BC%ED%81%AC%EB%A6%BC-70ml/68/category/1/display/2/","https://m.intermissiontime.co.kr/web/product/big/202510/36093a4c09b9b838248c9423a9360138.jpg"],
  ["listed:62b8c00011aa762a57d5483e","69","cleanser","220ml","https://m.intermissiontime.co.kr/product/%EC%9D%B8%ED%84%B0%EB%AF%B8%EC%85%98-%EB%A0%88%EC%8A%A4%ED%8A%B8-%EC%97%85-%ED%81%B4%EB%A0%8C%EC%A7%95%EC%84%B8%EB%9F%BC-220ml/69/category/59/display/1/","https://m.intermissiontime.co.kr/web/product/big/202201/67dc58f49b6fce1bfad5edbccccd530b.jpg"],
  ["listed:f77fdbe5f2196236c9e44332","14","moisturizer","50ml","https://www.infodplus.com/product/detail.html?cate_no=60&display_group=1&product_no=14","https://ecimg.cafe24img.com/pg1016b35658482023/infodplus/web/product/big/20260313/6cbd6544388928d19afd2883454c9cd1.jpg"],
  ["listed:fe34e922b97fe18e61652e20","118","serum","95ml","https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=118","https://ecimg.cafe24img.com/pg1016b35658482023/infodplus/web/product/big/20260820/00aacea40717ad9531057647a41f0bac.jpg"],
  ["listed:ec8b7dcd48c6f522263a33f1","50","serum","30ml","https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=50","https://ecimg.cafe24img.com/pg1016b35658482023/infodplus/web/product/big/20260313/887b29484238c11b241d158d7b65b68d.jpg"],
  ["listed:6c085552e831c174e28b5a10","51","serum","30ml","https://infodplus.com/product/detail.html?cate_no=58&display_group=1&product_no=51","https://ecimg.cafe24img.com/pg1016b35658482023/infodplus/web/product/big/20260313/c685c863422906ce7af73cd61e0bf44e.jpg"],
])("keeps the official domestic face-care listing %s searchable without recommendation eligibility", (id, sourceProductId, category, volume, listingUrl, image) => {
  const product = getRoutineLookupProduct(id);

  expect(product).toMatchObject({
    id,
    sourceProductId,
    category,
    volume,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.listingUrl).toBe(listingUrl);
  expect(product.image).toBe(image);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category === "moisturizer" ? "cream" : category, 20).map(candidate => candidate.id)).not.toContain(id);
});

test("keeps the Intermission cleanser formula unverified when the full declaration is not public", () => {
  const product = getRoutineLookupProduct("listed:62b8c00011aa762a57d5483e");

  expect(readOfficialFormula(null, product)).toBeNull();
});

test.each([
  ["listed:f0d3413c481921eaa41c1460", "병풀잎추출물", "다이소듐이디티에이", 37],
  ["listed:f77fdbe5f2196236c9e44332", "정제수", "토코페롤", 46],
  ["listed:fe34e922b97fe18e61652e20", "버지니아풍년화잎수", "덱스트린", 35],
  ["listed:ec8b7dcd48c6f522263a33f1", "알로에베라잎수(563,859ppm)", "스쿠알렌(0.01ppm)", 29],
  ["listed:6c085552e831c174e28b5a10", "버지니아풍년화잎수(392,000ppm)", "레티날(0.001ppm)", 39],
])("reads the verified current domestic formula for %s without granting recommendation eligibility", (id, firstIngredient, lastIngredient, ingredientCount) => {
  const formula = readOfficialFormula(null, getRoutineLookupProduct(id));

  expect(formula).toBeTruthy();
  expect(formula.ingredients).toHaveLength(ingredientCount);
  expect(formula.ingredients[0]).toBe(firstIngredient);
  expect(formula.ingredients.at(-1)).toBe(lastIngredient);
});
