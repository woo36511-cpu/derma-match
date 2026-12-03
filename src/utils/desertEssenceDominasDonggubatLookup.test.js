import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:b678aff44a0075f2366efc4c","데저트에센스 딥포어 클렌져","cleanser",null,"https://desertessence.co.kr/product/%EB%8D%B0%EC%A0%80%ED%8A%B8%EC%97%90%EC%84%BC%EC%8A%A4-%EB%94%A5%ED%8F%AC%EC%96%B4-%ED%81%B4%EB%A0%8C%EC%A0%B8/137/category/25/display/1/"],
  ["listed:d7673c17d30231f09480644d","데저트에센스 세라마이드 클렌저","cleanser",null,"https://desertessence.co.kr/product/%EB%8D%B0%EC%A0%80%ED%8A%B8%EC%97%90%EC%84%BC%EC%8A%A4-%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C-%ED%81%B4%EB%A0%8C%EC%A0%80/140/category/25/display/1/"],
  ["listed:836f231926e8f4e6b319702c","데저트에센스 세라마이드 크림","moisturizer","60ml","https://desertessence.co.kr/product/%EB%8D%B0%EC%A0%80%ED%8A%B8%EC%97%90%EC%84%BC%EC%8A%A4-%EC%84%B8%EB%9D%BC%EB%A7%88%EC%9D%B4%EB%93%9C-%ED%81%AC%EB%A6%BC/139/category/25/display/1/"],
  ["listed:6f97e67349db322b94e8f6cd","데저트에센스 내추럴 티트리 오일 페이셜 클렌징 패드","cleanser","50매","https://desertessence.co.kr/product/%EB%8D%B0%EC%A0%80%ED%8A%B8%EC%97%90%EC%84%BC%EC%8A%A4-%EB%82%B4%EC%B6%94%EB%9F%B4-%ED%8B%B0%ED%8A%B8%EB%A6%AC-%EC%98%A4%EC%9D%BC-%ED%8E%98%EC%9D%B4%EC%85%9C-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%8C%A8%EB%93%9C/63/category/25/display/1/"],
  ["listed:c0ef110e8d951bc9e9de3c67","데저트에센스 젠틀 너리싱 오가닉 클렌저","cleanser",null,"https://desertessence.co.kr/product/%EB%8D%B0%EC%A0%80%ED%8A%B8%EC%97%90%EC%84%BC%EC%8A%A4-%EC%A0%A0%ED%8B%80-%EB%84%88%EB%A6%AC%EC%8B%B1-%EC%98%A4%EA%B0%80%EB%8B%89-%ED%81%B4%EB%A0%8C%EC%A0%80/62/category/25/display/1/"],
  ["listed:b57ec7cc145512140961b578","도미나스 3X 플럼핑 NMN 세럼","serum","30ml","https://dominas.co.kr/product/%EB%8F%84%EB%AF%B8%EB%82%98%EC%8A%A4-3x-%ED%94%8C%EB%9F%BC%ED%95%91-nmn-%EC%84%B8%EB%9F%BC/130/category/65/display/1/"],
  ["listed:0151368821ee3073bbc44104","도미나스 다크스팟 트리트먼트 앰플 컨센트레이트","serum","70ml","https://dominas.co.kr/product/%EB%8F%84%EB%AF%B8%EB%82%98%EC%8A%A4-%EB%8B%A4%ED%81%AC%EC%8A%A4%ED%8C%9F-%ED%8A%B8%EB%A6%AC%ED%8A%B8%EB%A8%BC%ED%8A%B8-%EC%95%B0%ED%94%8C-%EC%BB%A8%EC%84%BC%ED%8A%B8%EB%A0%88%EC%9D%B4%ED%8A%B8-70ml/128/category/65/display/1/"],
  ["listed:7edfb4284346240be8d589d3","동구밭 다래 앰플","serum","30ml","https://www.donggubat.co.kr/product/%EB%8F%99%EA%B5%AC%EB%B0%AD-%EB%8B%A4%EB%9E%98-%EC%95%B0%ED%94%8C-30ml/525/category/91/display/1/"],
  ["listed:80ded8ef6667f36a3391d3ee","동구밭 다래 팩 클렌저","cleanser","100ml","https://www.donggubat.co.kr/product/%EB%8F%99%EA%B5%AC%EB%B0%AD-%EB%8B%A4%EB%9E%98-%ED%8C%A9-%ED%81%B4%EB%A0%8C%EC%A0%80-100ml/528/category/91/display/1/"],
  ["listed:cf435f589d349943806750e0","동구밭 레드 히알루론산 PDRN 500 앰플","serum","50ml","https://www.donggubat.co.kr/product/new-%EB%8F%99%EA%B5%AC%EB%B0%AD-%EB%A0%88%EB%93%9C-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-pdrn-500-%EC%95%B0%ED%94%8C-50ml/682/category/88/display/1/"],
  ["listed:774ad9d4140c2e47bcdef1b7","동구밭 레드 히알루론산 PDRN 500 크림","moisturizer","70ml","https://www.donggubat.co.kr/product/new-%EB%8F%99%EA%B5%AC%EB%B0%AD-%EB%A0%88%EB%93%9C-%ED%9E%88%EC%95%8C%EB%A3%A8%EB%A1%A0%EC%82%B0-pdrn-500-%ED%81%AC%EB%A6%BC-70ml/680/category/98/display/1/"],
  ["listed:9e2896980f9ab46a0821196c","동구밭 참마 팩 클렌저","cleanser",null,"https://www.donggubat.co.kr/product/%EB%8F%99%EA%B5%AC%EB%B0%AD-%EC%B0%B8%EB%A7%88-%ED%8C%A9-%ED%81%B4%EB%A0%8C%EC%A0%80/515/category/91/display/1/"],
  ["listed:fade8511add1e6ea90d8a09f","동구밭 수수 팩 클렌저","cleanser",null,"https://www.donggubat.co.kr/product/%EB%8F%99%EA%B5%AC%EB%B0%AD-%EC%88%98%EC%88%98-%ED%8C%A9-%ED%81%B4%EB%A0%8C%EC%A0%80/514/category/91/display/1/"],
  ["listed:b41b23250bafc94072543552","동구밭 약산성 선 데이 클렌징 바 진정","cleanser",null,"https://www.donggubat.co.kr/product/new-%EB%8F%99%EA%B5%AC%EB%B0%AD-%EC%95%BD%EC%82%B0%EC%84%B1-%EC%84%A0-%EB%8D%B0%EC%9D%B4-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%B0%94-%EC%A7%84%EC%A0%95/644/category/91/display/1/"],
  ["listed:9a540ebd72b7a94d0841db0f","동구밭 약산성 선 데이 클렌징 바 수분","cleanser",null,"https://www.donggubat.co.kr/product/new-%EB%8F%99%EA%B5%AC%EB%B0%AD-%EC%95%BD%EC%82%B0%EC%84%B1-%EC%84%A0-%EB%8D%B0%EC%9D%B4-%ED%81%B4%EB%A0%8C%EC%A7%95-%EB%B0%94-%EC%88%98%EB%B6%84/643/category/91/display/1/"],
])("the domestic listing %s remains a stable search and routine entry", (id, name, category, volume, listingUrl) => {
  const entry = getRoutineLookupProduct(id);
  const query = volume ? name + " " + volume : name;
  expect(entry).toMatchObject({ id, category, listingUrl, listingOnly: true, formulaVerified: false });
  expect(entry.volume).toBe(volume ?? undefined);
  expect(exactRoutineLookupProducts(query, category)).toEqual([entry]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["listed:e7e7ed8bd4748055bcb38151","lookup:dominas:167","lookup:dominas:166","listed:d112c9f7196acb16c674cc5b","listed:758d4d0009a8b42c8e6d2b99"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
