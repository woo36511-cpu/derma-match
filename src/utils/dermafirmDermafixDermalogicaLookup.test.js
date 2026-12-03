import { products } from "../data/products";
import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["listed:74c954e6f3b6eb76d82ea1a1","더마펌 하이드라 리페어 클렌저 R4 페릴라 퍼플","cleanser","150g","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000317"],
  ["listed:a8b560b13dcd88fdcbb3bc70","더마펌 하이드라 클렌징 오일 R4","cleanser","120ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000279"],
  ["listed:cfe7d42f119b06d3ad42bc87","더마펌 시카에이씨 클렌징 폼","cleanser","150g","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000275"],
  ["listed:9596f11d559e6f6990fdd807","더마펌 시카에이씨 에센스 토너","toner","150ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000273"],
  ["listed:0e643372e054ef70e71e35f8","더마펌 수딩 리페어 토너 R4","toner","200ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000240"],
  ["listed:25e323fb6ef858074b4ebb60","더마펌 시카에이씨 세럼","serum","30ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000274"],
  ["listed:4a1f7cf7f16f66bd230e6d52","더마펌 더 펩타이드 링클 세럼","serum","30ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000271"],
  ["listed:43cf6bc076149912edac6836","더마펌 더 펩타이드 퍼밍 크림","moisturizer","50g","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000272"],
  ["listed:ed8bce91fd218e60709eae64","더마펌 나이아신 비타씨 앰플","serum","50ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000353"],
  ["listed:f78aa8278750b80050696c8f","더마펌 피디알엔 콜라겐 앰플","serum","50ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000348"],
  ["listed:2e85bcb0c651a8711c9ba93a","더마펌 펩타이드 리포좀 앰플","serum","50ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000344"],
  ["listed:902b7fbba45aaff2139e943d","더마펌 자작나무 히알루로닉 앰플","serum","50ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000343"],
  ["listed:67b07c0fab0b67db1ea60478","더마펌 센텔라 징크 앰플","serum","50ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000342"],
  ["listed:0672d30c4878efaca2335d1f","더마펌 피디알엔 액티브 리페어 크림","moisturizer","40g","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000330"],
  ["listed:bcad4033254b54419dc817be","더마펌 스킨 리프레싱 클렌저 포 옴므","cleanser","120g","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000301"],
  ["listed:887a55b68dd28021e32fc1d2","더마펌 스킨 리프레싱 토너 포 옴므","toner","150ml","https://www.dermafirm.com/goods/goods_view.php?goodsNo=1000000299"],
  ["listed:5d280d4ca9ff3c9c6d333969","더마픽스 리얼콜라겐 텐션업 농축토너","toner","150ml","https://www.dermafix.co.kr/product/%EB%A6%AC%EC%96%BC%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%85%90%EC%85%98%EC%97%85-%EB%86%8D%EC%B6%95%ED%86%A0%EB%84%88-150ml/42/"],
  ["listed:5575ebadbfb7f2eed4fb26a1","더마픽스 시카콜라겐 부스트업 토너","toner","150ml","https://dermafix.co.kr/product/detail.html?product_no=239"],
  ["listed:4cbd93550f7283d52fc649c8","더마픽스 시카콜라겐 카밍 세럼","serum","50ml","https://dermafix.co.kr/product/detail.html?product_no=237"],
  ["listed:685a4839679839de5723d1f0","더마픽스 시카콜라겐 S.O.S 크림","moisturizer","50ml","https://dermafix.co.kr/product/detail.html?product_no=238"],
  ["listed:c41119b9c2ce275a6c011ef1","더마픽스 비타콜라겐 브라이트닝 앰플","serum","50ml","https://dermafix.co.kr/product/detail.html?product_no=265"],
  ["listed:95788c615534acf92ad186fb","더마픽스 비타콜라겐 브라이트닝 크림","moisturizer","50ml","https://dermafix.co.kr/product/detail.html?product_no=266"],
  ["listed:5947204331c3dc72f521cb86","더말로지카 서큘라 하이드레이션 세럼","serum","30ml","https://dermalogica.co.kr/products/circular-hydration-serum-30ml"],
  ["listed:bdb3ffed1f18ca96f46f5b77","더말로지카 히알루로닉 세라마이드 미스트","toner","150ml","https://dermalogica.co.kr/products/hyaluronic-ceramide-mist-150ml"],
  ["listed:8de9e7fb38c392b142ab62cb","더말로지카 액티브 클레이 클렌저","cleanser","150ml","https://dermalogica.co.kr/products/active-clay-cleanser-150ml"],
  ["listed:1b7f890102a97481b5eb2cf7","더말로지카 스킨 리설페이싱 락틱 애씨드 각질케어 클렌저","cleanser","150ml","https://dermalogica.co.kr/products/skin-resurfacing-lactic-acid-cleanser-150ml"],
  ["listed:bb3ec634579353706923a599","더말로지카 바이오루민-씨 젤 모이스처라이저","moisturizer","50ml","https://dermalogica.co.kr/products/biolumin-c-vitamin-c-gel-moisturizer-50ml"],
  ["listed:f51bb17b49b1b788801ef97e","더말로지카 파워브라이트 다크 스팟 세럼","serum","30ml","https://dermalogica.co.kr/products/powerbright-spot-serum-30ml"],
  ["listed:ba5e5fccaed2c220e21c8723","더말로지카 파워브라이트 오버나이트 크림","moisturizer","50ml","https://dermalogica.co.kr/products/powerbright-overnight-cream-50ml"],
  ["listed:fafdf3ad910caf695f60cd29","더말로지카 울트라카밍 미스트","toner","177ml","https://dermalogica.co.kr/products/ultra-calming-mist-177ml"],
  ["listed:8e918d17fecb83a8037bea1c","더말로지카 프리클렌즈 클렌징 오일","cleanser","150ml","https://dermalogica.co.kr/products/precleanse-cleansing-oil?variant=44604410691799"],
  ["listed:6eab4c034cb60f55f406f125","더말로지카 바이오루민-씨 세럼","serum","30ml","https://dermalogica.co.kr/products/biolumin-c-vitamin-c-serum?variant=44604385394903"],
  ["listed:c65948f9b57f3a9d086be0ed","더말로지카 인텐시브 모이스처 밸런스 고보습 크림","moisturizer","50ml","https://dermalogica.co.kr/products/intensive-moisture-balance-cream?variant=44604410233047"],
  ["listed:5775c66f2d9addef18411c6f","더말로지카 액티브 모이스트 수분 크림","moisturizer","50ml","https://dermalogica.co.kr/products/active-moist-cream?variant=44604398993623"],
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

test.each(["listed:42bb6212ac70c10e9c4c73d4", "listed:9fdb2b3b5a703879524cf189", "listed:b1c3386ece18c2111d285e79"])(
  "the existing search ID %s still resolves", (id) => {
    const entry = getRoutineLookupProduct(id);
    expect(entry?.id).toBe(id);
    expect(exactRoutineLookupProducts(entry.name, entry.category)).toContain(entry);
  }
);
