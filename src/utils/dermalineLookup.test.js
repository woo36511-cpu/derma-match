import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:1f337c1e18ef8b195af219f1","더마라인 딥 클린 모이스처 폼","cleanser","150g","https://www.dermaline.co.kr/product/%EB%94%A5-%ED%81%B4%EB%A6%B0-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%ED%8F%BC-150g/22/"],
  ["listed:9107e7188dac4c1a937e3c2b","더마라인 알로에베라 딥 클린 모이스처 클렌징 크림","cleanser","300ml","https://www.dermaline.co.kr/product/%EC%95%8C%EB%A1%9C%EC%97%90%EB%B2%A0%EB%9D%BC-%EB%94%A5-%ED%81%B4%EB%A6%B0-%EB%AA%A8%EC%9D%B4%EC%8A%A4%EC%B2%98-%ED%81%B4%EB%A0%8C%EC%A7%95-%ED%81%AC%EB%A6%BC-300ml/23/"],
  ["listed:f46a7fad79c8ac02feffcc0d","더마라인 하이드로 리후레쉬 토너","toner","200ml","https://www.dermaline.co.kr/product/%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%A6%AC%ED%9B%84%EB%A0%88%EC%89%AC-%ED%86%A0%EB%84%88-200ml/24/"],
  ["listed:67d207285bb3c64a6a4cdd60","더마라인 바이오 셀 부스팅 앰플","serum","75ml","https://www.dermaline.co.kr/product/%EB%B0%94%EC%9D%B4%EC%98%A4-%EC%85%80-%EB%B6%80%EC%8A%A4%ED%8C%85-%EC%95%B0%ED%94%8C-75ml/33/"],
  ["listed:8dca0cd10c7c5469517a44ea","더마라인 바이오 하이드로 캐비아 앰플","serum","75ml","https://www.dermaline.co.kr/product/%EB%B0%94%EC%9D%B4%EC%98%A4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EC%BA%90%EB%B9%84%EC%95%84-%EC%95%B0%ED%94%8C-75ml/35/"],
  ["listed:d4035db989d95aa6f60849f6","더마라인 바이오 액티빙 PDRN 앰플","serum","75ml","https://www.dermaline.co.kr/product/%EB%B0%94%EC%9D%B4%EC%98%A4-%EC%95%A1%ED%8B%B0%EB%B9%99-pdrn-%EC%95%B0%ED%94%8C-75ml/36/"],
  ["listed:b2f4c03e8c9eac4f09238de3","더마라인 올웨이즈 브라이트 화이트닝 크림","moisturizer","50g","https://www.dermaline.co.kr/product/%EC%98%AC%EC%9B%A8%EC%9D%B4%EC%A6%88-%EB%B8%8C%EB%9D%BC%EC%9D%B4%ED%8A%B8-%ED%99%94%EC%9D%B4%ED%8A%B8%EB%8B%9D-%ED%81%AC%EB%A6%BC-50g/43/"],
  ["listed:d4d3c46ee215f2ddd7892614","더마라인 하이드로 리후레쉬 수분크림","moisturizer","100g","https://www.dermaline.co.kr/product/%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%A6%AC%ED%9B%84%EB%A0%88%EC%89%AC-%EC%88%98%EB%B6%84%ED%81%AC%EB%A6%BC-100g/44/"],
  ["listed:144681c387187045810277f2","더마라인 엔자임 그레인 버블 클렌저","cleanser","160ml","https://www.dermaline.co.kr/product/%EC%97%94%EC%9E%90%EC%9E%84-%EA%B7%B8%EB%A0%88%EC%9D%B8-%EB%B2%84%EB%B8%94-%ED%81%B4%EB%A0%8C%EC%A0%80-160ml/94/"],
  ["listed:f3f17d4c84f6a4b05463fcaa","더마라인 디렉소 아쿠아 비타 솔루션 앰플","serum","35ml","https://www.dermaline.co.kr/product/%EB%94%94%EB%A0%89%EC%86%8C-%EC%95%84%EC%BF%A0%EC%95%84-%EB%B9%84%ED%83%80-%EC%86%94%EB%A3%A8%EC%85%98-%EC%95%B0%ED%94%8C-35ml/525/"],
  ["listed:3bdaf1a41cc46fc702e89dca","더마라인 디렉소 시카 엑소 컴포팅 토너","toner","200ml","https://www.dermaline.co.kr/product/%EB%94%94%EB%A0%89%EC%86%8C-%EC%8B%9C%EC%B9%B4-%EC%97%91%EC%86%8C-%EC%BB%B4%ED%8F%AC%ED%8C%85-%ED%86%A0%EB%84%88-200ml/530/"],
  ["listed:8677a0b2bcf8b69b48caa751","더마라인 디렉소 시카 엑소 컴포팅 크림","moisturizer","100g","https://www.dermaline.co.kr/product/%EB%94%94%EB%A0%89%EC%86%8C-%EC%8B%9C%EC%B9%B4-%EC%97%91%EC%86%8C-%EC%BB%B4%ED%8F%AC%ED%8C%85-%ED%81%AC%EB%A6%BC-100g/532/"],
  ["listed:32fefa8618de9ebc21fc09dd","더마라인 디렉소 아쿠아 비타 솔루션 크림","moisturizer","100g","https://www.dermaline.co.kr/product/%EB%94%94%EB%A0%89%EC%86%8C-%EC%95%84%EC%BF%A0%EC%95%84-%EB%B9%84%ED%83%80-%EC%86%94%EB%A3%A8%EC%85%98-%ED%81%AC%EB%A6%BC100g/534/"],
  ["listed:3f67fac35068116932d951bc","더마라인 디렉소 아쿠아 비타 솔루션 토너","toner","200ml","https://www.dermaline.co.kr/product/%EB%94%94%EB%A0%89%EC%86%8C-%EC%95%84%EC%BF%A0%EC%95%84-%EB%B9%84%ED%83%80-%EC%86%94%EB%A3%A8%EC%85%98-%ED%86%A0%EB%84%88-200ml/535/"],
  ["listed:d35e9c3923f86e09ab4d6577","더마라인 하이케어 리바이탈라이징 포커스 토너","toner","200ml","https://www.dermaline.co.kr/product/%ED%95%98%EC%9D%B4%EC%BC%80%EC%96%B4-%EB%A6%AC%EB%B0%94%EC%9D%B4%ED%83%88%EB%9D%BC%EC%9D%B4%EC%A7%95-%ED%8F%AC%EC%BB%A4%EC%8A%A4-%ED%86%A0%EB%84%88-200ml/539/"],
  ["listed:1c848db56fea0b6aa50a6a47","더마라인 바이오 하이드로 리후레쉬 앰플","serum","75ml","https://www.dermaline.co.kr/product/%EB%B0%94%EC%9D%B4%EC%98%A4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A1%9C-%EB%A6%AC%ED%9B%84%EB%A0%88%EC%89%AC-%EC%95%B0%ED%94%8C-75ml/567/"],
  ["listed:8cea34c5aefee0b5a92c48d2","더마라인 디렉소 콜라겐 젤 크림","moisturizer","100g","https://www.dermaline.co.kr/product/%EB%94%94%EB%A0%89%EC%86%8C-%EC%BD%9C%EB%9D%BC%EA%B2%90-%EC%A0%A4-%ED%81%AC%EB%A6%BC-100g/575/"],
  ["listed:691813f41b75e70662b3567b","더마라인 캡처링 스텝. 3 오미자 크림","moisturizer","55ml","https://www.dermaline.co.kr/product/%EC%BA%A1%EC%B2%98%EB%A7%81-%EC%8A%A4%ED%85%9D-3-%EC%98%A4%EB%AF%B8%EC%9E%90-%ED%81%AC%EB%A6%BC-55ml/595/"],
  ["listed:37835398976ee2bb98599261","더마라인 캡처링 스텝. 2 오미자 세럼","serum","50ml","https://www.dermaline.co.kr/product/%EC%BA%A1%EC%B2%98%EB%A7%81-%EC%8A%A4%ED%85%9D-2-%EC%98%A4%EB%AF%B8%EC%9E%90-%EC%84%B8%EB%9F%BC-50ml/596/"],
  ["listed:ae2c25bad51aef7524914fb1","더마라인 캡처링 스텝. 1 오미자 토너","toner","210ml","https://www.dermaline.co.kr/product/%EC%BA%A1%EC%B2%98%EB%A7%81-%EC%8A%A4%ED%85%9D-1-%EC%98%A4%EB%AF%B8%EC%9E%90-%ED%86%A0%EB%84%88-210ml/597/"],
  ["listed:b2423056a006001e6a8f40e1","더마라인 디렉소 PDRN 솔루션 액티빙 에멀전","moisturizer","200ml","https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000213387"],
])("the domestic listing %s remains a stable search and routine entry", (id, name, category, volume, listingUrl) => {
  const entry = getRoutineLookupProduct(id);
  const query = name + " " + volume;
  expect(entry).toMatchObject({ id, category, volume, listingUrl, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(query, category)).toEqual([entry]);
  expect(searchRoutineProducts(query, 12, false, [category]).matches).toContain(entry);
  expect(searchRoutineProducts(query, 12, false, ["sunscreen"]).matches).not.toContain(entry);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(entry))?.id).toBe(id);
  expect(readOfficialFormula(null, entry)).toBeNull();
  expect(products.some(product => product.id === id)).toBe(false);
});

test.each(["listed:c5155ad038cc2d37f61ddfa4", "listed:a5007cec07d2a9c916e68e5d", "lookup:blancdoux:41", "lookup:thera:40"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
