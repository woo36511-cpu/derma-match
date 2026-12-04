import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:7245cf88c4cf47c21d0ec965", "라운드랩 동백 딥 콜라겐 탄력 PDRN 듀얼 캡슐 미스트", "toner", "100ml", "https://roundlab.co.kr/product/%EB%9D%BC%EC%9A%B4%EB%93%9C%EB%9E%A9-%EB%8F%99%EB%B0%B1-%EB%94%A5-%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%83%84%EB%A0%A5-pdrn-%EB%93%80%EC%96%BC-%EC%BA%A1%EC%8A%90-%EB%AF%B8%EC%8A%A4%ED%8A%B8-100ml/299/category/56/display/1/"],
  ["listed:cfcbb74bd13c2020de4e5194", "라운드랩 1025 독도 클렌저", "cleanser", "250ml", "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000154644"],
  ["listed:655fa1c269f39e4b25e8a226", "라타플랑 미나리 진정 클렌저", "cleanser", "150ml", "https://rataplan.co.kr/product/detail.html?cate_no=82&display_group=1&product_no=114"],
  ["listed:2f547fa686e7858972fa9490", "라타플랑 미나리 진정 토너", "toner", "210ml", "https://rataplan.co.kr/product/detail.html?cate_no=82&display_group=1&product_no=73"],
  ["listed:bc36173074b999eded82f9f4", "라타플랑 미나리 진정 세럼", "serum", "50ml", "https://rataplan.co.kr/product/detail.html?cate_no=82&display_group=1&product_no=113"],
  ["listed:6d6868d7e13cca1f99350905", "라타플랑 동해 심층 보습 오일 투 폼 클렌저", "cleanser", "210ml", "https://rataplan.co.kr/product/detail.html?cate_no=82&display_group=1&product_no=290"],
  ["listed:23e71e91524b6e89ecdb48c0", "라타플랑 동해 심층 보습 미스트 에센스", "toner", "110ml", "https://rataplan.co.kr/product/detail.html?cate_no=82&display_group=1&product_no=322"],
  ["listed:4f8b144d072ad8fe989e6301", "라타플랑 별꽃비타 잡티 세럼", "serum", "50ml", "https://rataplan.co.kr/product/detail.html?cate_no=82&display_group=1&product_no=408"],
  ["listed:e521aca81c5dbd25f16fbf2f", "라타플랑 미나리 진정 패드", "toner", "60매", "https://www.rataplan.co.kr/product/%EB%AF%B8%EB%82%98%EB%A6%AC-%EC%A7%84%EC%A0%95-%ED%8C%A8%EB%93%9C/151/category/92/display/1/"],
  ["listed:fb9ed430d47bec1c979c88dd", "랑벨 핑크 시카 진정 토너", "toner", "200ml", "https://lanbelle.com/goods/goods_view.php?goodsNo=1000000195"],
  ["listed:5ad25b83cbdd72edf9cbce46", "랑벨 내츄럴 딥 포어 클렌저", "cleanser", "200ml", "https://lanbelle.com/goods/goods_view.php?goodsNo=1000000025"],
  ["listed:1affa3219f1c7d85880d2202", "랑벨 울트라 리프팅 EGF 앰플", "serum", "30ml", "https://lanbelle.com/goods/goods_view.php?goodsNo=1000000019"],
  ["listed:98cbce8d6d378b6ef12195f8", "랑벨 수분 장벽 크림", "moisturizer", "75ml", "https://lanbelle.com/goods/goods_view.php?goodsNo=1000000160"],
  ["listed:4ec8185f4e88bfc343c8adaf", "랑벨 밀크씨슬 포어 캡슐 앰플", "serum", "30ml", "https://lanbelle.com/goods/goods_view.php?goodsNo=1000000189"],
  ["listed:adc28dc8705d3b82e908889b", "랑벨 밀크씨슬 포어 PHA 토너", "toner", "200ml", "https://lanbelle.com/goods/goods_view.php?goodsNo=1000000188"],
  ["listed:6d563b0a9104ec19fe53f8d9", "랑벨 수분 장벽 앰플", "serum", "50ml", "https://lanbelle.com/goods/goods_view.php?goodsNo=1000000029"],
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

test.each([59, "lookup:roundlab:221", "lookup:roundlab:130", "listed:99e0c754d4f9ae5aa0e873a0", "listed:72b73f91bdaa9ae9e983460e", "listed:2015b3c71c136989b40877fb", "listed:93f75ab3d2437b5d9c7c9d78"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
