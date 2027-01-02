import assert from "node:assert/strict";
import { test } from "node:test";
import { collectStoreCatalog, extractOfficialListings, stores } from "./sync-official-routine-catalog.mjs";
import { loadCatalogStores } from "./official-brand-directory.mjs";
import { productPhoto } from "./backfill-official-product-photos.mjs";

test("Dominas keeps the official displayed title when its sitemap removes punctuation", async () => {
  const store = { brand: "도미나스", domain: "www.dominas.co.kr", type: "cafe",
    paths: [["list", "/product/list.html?cate_no=45"], ["site", "/sitemap.xml"]] };
  const link = "/product/도미나스-트라넥삼산-기미크림-7g-10/76/";
  const html = `<a href="${link}"><img alt="상품 이미지"></a>
    <div class="name"><a href="${link}">상품명 : 도미나스 트라넥삼산 기미크림 7g ~10%</a></div>
    <div class="name"><a href="/product/도미나스-바디로션-200ml/168/">상품명 : 도미나스 바디로션 200ml</a></div>`;
  const sitemap = `<urlset><url><loc>https://www.dominas.co.kr${link}</loc></url></urlset>`;
  const { products } = await collectStoreCatalog("dominas", store, async kind => kind === "site" ? sitemap : html, null);
  assert.deepEqual([...products.values()].map(({ id, name, volume }) => [id, name, volume]), [
    ["lookup:dominas:76", "도미나스 트라넥삼산 기미크림 ~10%", "7g"],
  ]);
});

test("facial catalog rejects identifiable baby, scalp and diaper products", () => {
  const store = { brand: "궁중비책", domain: "goongbe.com", type: "cafe" };
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const html = row(1, "모이스처 페이셜 크림 50ml") + row(2, "프리뮨 레드 수딩 세럼 30ml") +
    row(3, "베이비 페이스 로션 80ml") + row(4, "스칼프 세럼 30ml") + row(5, "다이애퍼 크림 40ml");
  assert.deepEqual(extractOfficialListings(html, "goongbe", store).map(p => p.id), ["lookup:goongbe:1"]);
});

test("Cell Fusion C imports both 썬 세럼 titles as sunscreen and skips regulated ointment", () => {
  const row = (id, title) => `<div class="name"><a href="/product/detail.html?product_no=${id}">상품명 : ${title}</a></div>`;
  const html = row(567, "레이저 UV 포어 썬 세럼 40ml") +
    row(636, "나이아신 잡티 썬 세럼 40ml") + row(229, "센테카솔 연고 40ml") +
    row(900, "피부결 토닝 세럼 30ml");
  assert.deepEqual(extractOfficialListings(html, "cellfusionc", stores.cellfusionc)
    .map(({ id, category }) => [id, category]), [
    ["lookup:cellfusionc:567", "sunscreen"], ["lookup:cellfusionc:636", "sunscreen"],
    ["lookup:cellfusionc:900", "serum"],
  ]);
});

test("Yon-Ka follows the Korean facial categories for cleanser, toner and serum", async () => {
  const store = (await loadCatalogStores(stores)).yonka;
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const html = row(11, "래 네또양 200ml - 얼굴 세정") + row(12, "래 네또양 75ml") +
    row(28, "로션 용카 PS 200ml") + row(42, "일릭서 바이탈 30ml - 3중 보습 및 탄력 개선 세럼 이미지") +
    row(45, "셀룰라 코드 30ml 세럼 - 프리미엄 패키지 이미지") +
    row(41, "에멀전 퓨어 50ml") + row(75, "아이 크림 15ml") + row(109, "이드라 넘버원 세럼 크림 듀오");
  assert.deepEqual(extractOfficialListings(html, "yonka", store).map(({ id, category, volume }) => [id, category, volume]), [
    ["lookup:yonka:11", "cleanser", "200ml"], ["lookup:yonka:12", "cleanser", "75ml"],
    ["lookup:yonka:28", "toner", "200ml"], ["lookup:yonka:42", "serum", "30ml"],
    ["lookup:yonka:45", "serum", "30ml"],
  ]);
});

test("Skin1004 classifies the official sun ampoule without matching improvement claims", () => {
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const html = row(349, "마다가스카르 센텔라 프로바이오시카 글로우 선 앰플 50ml") +
    row(901, "미백 주름개선 앰플 30ml");
  assert.deepEqual(extractOfficialListings(html, "skin1004", stores.skin1004)
    .map(({ id, category }) => [id, category]), [
    ["lookup:skin1004:349", "sunscreen"],
    ["lookup:skin1004:901", "serum"],
  ]);
});

test("Dr. Hauschka keeps individual facial SKUs and omits bundles and conflicting sizes", async () => {
  const store = (await loadCatalogStores(stores)).drhauschka;
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const html = row(508, "수분 생기 페이셜 토너 100ml") + row(605, "애프리콧 데이 크림 30ml") +
    row(601, "베스트 크림 듀오 (택1)") + row(569, "로즈 데이 크림 오리지널 50ml") +
    row(578, "나이트 리듬 앰플") + row(54, "모공 탄력 세럼 50ml") + row(568, "모공 탄력 세럼 75ml");
  assert.deepEqual(extractOfficialListings(html, "drhauschka", store).map(({ id, volume }) => [id, volume]), [
    ["lookup:drhauschka:508", "100ml"], ["lookup:drhauschka:605", "30ml"],
    ["lookup:drhauschka:54", "50ml"], ["lookup:drhauschka:568", "75ml"],
  ]);
  const sitemap = "<urlset><url><loc>https://www.drhauschka.kr/product/나이트-리듬-앰플/578/</loc></url></urlset>";
  assert.deepEqual(extractOfficialListings(sitemap, "drhauschka", store, true), []);
});

test("new Korean brand listings use confirmed single-unit details and hold ambiguous SKUs", async () => {
  const catalog = await loadCatalogStores(stores);
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const efilow = row(35, "아티초크 바이옴 진정 앰플 50ml") + row(144, "톤업 선크림 50ml") + row(161, "흔적 진정 리페어 토너패드");
  const lemieux = row(409, "펩타이드 폼 클렌저") + row(482, "히아10+ 하이드라 앰플") +
    row(48, "에센스 모이스처라이저") + row(749, "아이소셀 미스트 60ml");
  const oneoseven = row(96, "차가 젤리 약산성 클렌저") + row(98, "마이크로 드리즐 하이드로 토너") +
    row(101, "하이드로 크림") + row(155, "모이스처 밤 마일드 선스틱 18g");
  for (const [key, html, expected] of [
    ["efilow", efilow, [["35", "50ml"]]],
    ["lemieux", lemieux, [["409", "180ml"], ["482", "30ml"]]],
    ["oneoseven", oneoseven, [["96", "120ml"], ["98", "155ml"]]],
  ]) {
    assert.deepEqual(extractOfficialListings(html, key, catalog[key]).map(p => [p.id.split(":").at(-1), p.volume]), expected);
  }
  assert.deepEqual(extractOfficialListings(row(96, "차가 젤리 약산성 클렌저 100ml"), "oneoseven", catalog.oneoseven), []);
});

test("Fleef, Christina and Fromrier retain facial singles and hold ambiguous or promotional SKUs", async () => {
  const catalog = await loadCatalogStores(stores);
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const fleef = row(14, "시카 알로에 앰플 토너 200ml") + row(50, "시카 알로에 클렌징 젤 폼 200ml") +
    row(78, "PDRN 포어엑스 선스틱 18.6g") + row(79, "PDRN 포어엑스 올인원 로션 200ml") +
    row(80, "PDRN 포어엑스 차콜비드 팩클렌저 150ml");
  const christina = row(61, "언스트레스 콤포트 클렌징 무스 200ml") + row(62, "언스트레스 스태빌라이징 토너 300ml") +
    row(83, "모이스처라이징 미셀라 밀크 300ml") + row(139, "프로텍티브 데이 웨어 SPF 30 75ml") +
    row(210, "임박할인 비오피토 앱솔루트 디톡스 세럼 30ml");
  const fromrier = row(22, "비건 EGF 시카 워터 선앰플 56ml") + row(46, "5GF 톤업 선 앰플 비비 60g") +
    row(66, "EGF 하이퍼 액티브 버블 앰플 60ml");
  for (const [key, html, expected] of [
    ["fleef", fleef, [["14", "toner", "200ml"], ["50", "cleanser", "200ml"]]],
    ["christina", christina, [["61", "cleanser", "200ml"], ["62", "toner", "300ml"]]],
    ["fromrier", fromrier, [["22", "sunscreen", "56ml"], ["66", "serum", "60ml"]]],
  ]) {
    assert.deepEqual(extractOfficialListings(html, key, catalog[key]).map(({ id, category, volume }) =>
      [id.split(":").at(-1), category, volume]), expected);
  }
  assert.equal(catalog.christina.listOnly, true);
  assert.deepEqual(catalog.christina.paths, [["list", "/product/list.html?cate_no=138"]]);
});

test("the new brand catalogs preserve the use and size of facial singles", async () => {
  const catalog = await loadCatalogStores(stores);
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  for (const [key, html, expected] of [
    ["swanicoco", row(1647, "안티 더스트 클렌징 폼") + row(1202, "허브 스네일 스킨토너/에멀젼"),
      [["1647", "cleanser", "150ml"]]],
    ["sungboon", row(2083, "블루아가베 히알이온 앰플 40ml") + row(2131, "블루아가베 히알이온 수분 패드"),
      [["2083", "serum", "40ml"]]],
    ["milktouch", row(1284, "서양송악 그린히알루론 6초 수분 진정 세럼") +
      row(1357, "서양송악 그린 히알루론 올데이 보습 진정 크림") + row(578, "스노우 톤 필터 선크림"),
      [["1284", "serum", "30ml"], ["1357", "moisturizer", "50g"]]],
    ["embryolisse", row(15, "미셀라 로션 250ml") + row(30, "하이드라 세럼 30ml"),
      [["15", "cleanser", "250ml"], ["30", "serum", "30ml"]]],
    ["comfortzone", row(79, "레미디 크림 투 오일 150ml") + row(129, "트랜퀼리티 샤워 크림 200ml"),
      [["79", "cleanser", "150ml"]]],
  ]) {
    assert.deepEqual(extractOfficialListings(html, key, catalog[key]).map(({ id, category, volume }) =>
      [id.split(":").at(-1), category, volume]), expected, key);
  }
});

test("Belif uses its public type catalog without scanning the baby line or sitemap", async () => {
  const { belif } = await loadCatalogStores(stores);
  assert.deepEqual(belif.paths, [["list", "/product/list.html?cate_no=642"]]);
  assert.equal(belif.listOnly, true);
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const html = row(463, "허브 부케 젤 클렌저 250ml") + row(157, "해피 보 마일드 선 스크린") +
    row(663, "슈퍼 드랍스 멀티7 히알루론 세럼 30ml") + row(540, "UV프로텍터 톤업 선스크린 50ml") +
    row(203, "해피 보 이지워시 선 스틱") + row(1035, "아쿠아 밤 프로즌 프렙패드");
  assert.deepEqual(extractOfficialListings(html, "belif", belif).map(p => p.id),
    ["lookup:belif:463", "lookup:belif:663", "lookup:belif:540"]);
});

test("KOY keeps individual facial SKUs and omits pads, mist and promotions", async () => {
  const store = (await loadCatalogStores(stores)).koy;
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const html = row(370, "플로우 에센스 폼 클렌저") + row(374, "플로우 리프팅 앰플 토너") +
    row(352, "솔리드 볼륨 앰플 10ml") + row(578, "솔리드 볼륨 앰플 35ml") +
    row(474, "플로우 소프트 코튼 필 패드") + row(892, "솔리드 리파인 볼륨 미스트") +
    row(1311, "솔리드 볼륨 앰플 35ml");
  assert.deepEqual(extractOfficialListings(html, "koy", store).map(({ id, category }) => [id, category]), [
    ["lookup:koy:370", "cleanser"], ["lookup:koy:374", "toner"],
    ["lookup:koy:352", "serum"], ["lookup:koy:578", "serum"],
  ]);
});

test("Logically Skin uses the displayed Korean title and packaged size", () => {
  const store = { brand: "로지컬리스킨", domain: "logicallyskin.com", type: "cafe" };
  const card = (name, size, id) => `<div class="inner">
    <a href="/product/${name}/${id}/"><img alt="다른 광고 제목"></a>
    <strong class="name"><a href="/product/${name}/${id}/">${name}</a></strong>
    <p class="eng_name"><a href="/product/${name}/${id}/">English title / ${size} / SPF30</a></p></div>`;
  const cards = card("케어 클렌징 폼", "200ml", 21) + card("하이드로 멀티쉴드 선에센스", "40ml", 24) +
    card("바디 전용 크림", "150ml", 25) + card("레티놀 알파 화이트 크림", "200g", 139);
  assert.deepEqual(extractOfficialListings(cards, "logicallyskin", store).map(({ name, category, volume }) => [name, category, volume]), [
    ["로지컬리스킨 케어 클렌징 폼", "cleanser", "200ml"],
    ["로지컬리스킨 하이드로 멀티쉴드 선에센스", "sunscreen", "40ml"],
  ]);
});

test("Leaders lists its own facial products and excludes other brands and foot products", () => {
  const store = { brand: "리더스코스메틱", domain: "leaderscosmetics.com", type: "cafe" };
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}" src="/web/product/photo.jpg"></a>`;
  const html = row(1516, "[NEW] 리더스 그린 콜라겐 하이드레이트 부스팅 크림 50ml") +
    row(1320, "리더스 PDRN+ 인텐시브 리페어 풋크림 50g") + row(25, "바세린 모이스처 크림 50ml");
  assert.deepEqual(extractOfficialListings(html, "leaders", store).map(p => [p.id, p.name]),
    [["lookup:leaders:1516", "리더스코스메틱 그린 콜라겐 하이드레이트 부스팅 크림"]]);
});

test("DR.EQUA uses the official product name including the variant percentages", () => {
  const store = { brand: "닥터이쿠아", domain: "www.drequa.com", type: "cafe" };
  const html = `<a href="/product/detail.html?product_no=52"><img alt="홍보 문구 세럼"></a>
    <strong class="name"><a href="/product/detail.html?product_no=52"><span>상품명 :</span>
      나이아신아마이드 10% 트라넥삼산 3% 브라이트닝 글로우 세럼</a></strong>`;
  assert.deepEqual(extractOfficialListings(html, "drequa", store).map(p => p.name),
    ["닥터이쿠아 나이아신아마이드 10% 트라넥삼산 3% 브라이트닝 글로우 세럼"]);
});

test("Carenology reads the labeled product card and keeps only single facial products", () => {
  const store = { brand: "케어놀로지", domain: "carenology95.com", type: "cafe" };
  const row = (id, name) => `<li id="anchorBoxId_${id}">
    <a href="/product/detail.html?product_no=${id}"><img src="/web/product/photo.jpg" alt=""></a>
    <p class="name"><a href="/product/detail.html?product_no=${id}"><span>${name}</span></a></p></li>`;
  const cards = row(431, "[NEW/대용량]리블루 부스팅 멀티 토너 400ml") +
    row(447, "[NEW][2개]리본 밸런싱 폼 클렌저 195ml") +
    row(475, "레미디 볼륨 트리트먼트 50ml");
  const products = extractOfficialListings(cards, "carenology", store);
  assert.deepEqual(products.map(p => [p.id, p.name, p.volume, p.image]),
    [["lookup:carenology:431", "케어놀로지 리블루 부스팅 멀티 토너", "400ml",
      "https://carenology95.com/web/product/photo.jpg"]]);
  const xml = "<urlset><url><loc>https://carenology95.com/product/new2개-리본-폼-클렌저-195ml/447/</loc></url></urlset>";
  assert.deepEqual(extractOfficialListings(xml, "carenology", store, true), []);
});

test("irecipe sitemap excludes collaboration duplicates and multi-size packages", () => {
  const store = { brand: "아이레시피", domain: "www.irecipe.com", type: "cafe" };
  const sitemap = `<urlset>
    <url><loc>https://irecipe.com/product/아쿠아-크림-인-토너-120ml/84/</loc></url>
    <url><loc>https://irecipe.com/product/콜라보-아쿠아-크림-인-토너-120ml/303/</loc></url>
    <url><loc>https://irecipe.com/product/클렌징-폼-150ml30ml/289/</loc></url>
    <url><loc>https://irecipe.com/product/클렌징-폼-30ml/299/</loc></url>
  </urlset>`;
  assert.deepEqual(extractOfficialListings(sitemap, "irecipe", store, true).map(p => p.id),
    ["lookup:irecipe:84", "lookup:irecipe:299"]);
});

test("an official sitemap keeps single product variants without copying promo listings or outside domains", () => {
  const source = `<urlset>
    <url><loc>https://numbuzin.com/product/1번-수딩세럼-50ml/42/</loc></url>
    <url><loc>https://numbuzin.com/product/1번-수딩세럼-100ml/43/</loc></url>
    <url><loc>https://numbuzin.com/product/1번-수딩세럼-기획세트/44/</loc></url>
    <url><loc>https://numbuzin.com/product/비밀링크-1번-수딩세럼-50ml/45/</loc></url>
    <url><loc>https://numbuzin.com/product/1번-수딩세럼-50ml-100ml/46/</loc></url>
    <url><loc>https://notnumbuzin.com/product/1번-수딩세럼-50ml/47/</loc></url>
    <url><loc>https://numbuzin.com/product/1번-수딩세럼-50ml-2개입/48/</loc></url>
    <url><loc>https://numbuzin.com/product/첫구매-4900원-수딩세럼-50ml/49/</loc></url>
  </urlset>`;
  const products = extractOfficialListings(source, "numbuzin", stores.numbuzin, true);
  assert.deepEqual(products.map(({ id, category, volume }) => [id, category, volume]), [
    ["lookup:numbuzin:42", "serum", "50ml"], ["lookup:numbuzin:43", "serum", "100ml"],
  ]);
  assert.ok(products.every(p => p.name === "넘버즈인 1번 수딩세럼" && !("fullIngredients" in p) && !("careProfile" in p)));
});

test("a product card keeps the brand name and rejects links that masquerade as the store", () => {
  const html = `<a href="/goods/goods_view.php?goodsNo=123&amp;src=ads"><strong class="item_name">수분 세럼 30ml</strong></a>
  <a href="https://www.manyo.co.kr@example.test/goods/goods_view.php?goodsNo=999"><strong class="item_name">유사 수분 세럼 30ml</strong></a>`;
  const [product, ...other] = extractOfficialListings(html, "manyo", stores.manyo);
  assert.deepEqual(other, []);
  assert.equal(product.name, "마녀공장 수분 세럼");
  assert.equal(product.officialUrl, "https://www.manyo.co.kr/goods/goods_view.php?goodsNo=123");
});

test("scheduled discovery honors wildcard robot exclusions and more specific allowed paths", async () => {
  const { allowsPublicCatalogPath } = await import("./sync-official-routine-catalog.mjs");
  const robots = "User-agent: AnotherBot\nAllow: /\n\nUser-agent: *\nDisallow: /\nAllow: /product/list\nDisallow: /product/list?preview=*";
  assert.equal(allowsPublicCatalogPath(robots, "/sitemap.xml"), false);
  assert.equal(allowsPublicCatalogPath(robots, "/product/list"), true);
  assert.equal(allowsPublicCatalogPath(robots, "/product/list?preview=1"), false);
});

test("JMsolution uses the official product title when the image alt text is generic", () => {
  const html = `<a href="/product/detail.html?product_no=10"><img alt="광채 세럼 제품 이미지"></a>
    <div class="name"><a href="/product/detail.html?product_no=10&amp;cate_no=649">
      <span class="title displaynone">상품명 :</span> <span>JMsolution 제이엠솔루션 히알루로닉 세럼 30ml</span>
    </a></div>`;
  const [product, ...other] = extractOfficialListings(html, "jmsolution", stores.jmsolution);
  assert.deepEqual(other, []);
  assert.equal(product.name, "제이엠솔루션 히알루로닉 세럼");
  assert.equal(product.volume, "30ml");
  assert.equal(product.officialUrl, "https://jmsolution.com/product/detail.html?product_no=10");
});

test("Zipiderm reads labeled singles and excludes bundle and body products", () => {
  const store = { brand: "지피덤", domain: "zipiderm.co.kr", type: "cafe" };
  const list = `<a href="/product/detail.html?product_no=11"><img alt="EGF 스킨 베리어 인텐시브 크림"></a>
    <div class="name"><a href="/product/detail.html?product_no=11">상품명 : [1+1]EGF 스킨 베리어 인텐시브 크림 80ml*2</a></div>
    <a href="/product/detail.html?product_no=31"><img alt="EGF 맥스 베리어 리페어 크림 30ml 제품 이미지"></a>
    <div class="name"><a href="/product/detail.html?product_no=31">상품명 : EGF 맥스 베리어 리페어 크림 30ml</a></div>`;
  const sitemap = `<urlset>
    <url><loc>https://zipiderm.co.kr/product/egf-스킨-베리어-튼살크림-180ml/39/</loc></url>
    <url><loc>https://zipiderm.co.kr/product/egf-스킨-베리어-폼-클렌징-120ml/20/</loc></url>
  </urlset>`;
  assert.deepEqual(extractOfficialListings(list, "zipiderm", store).map(({ id, name, volume }) => [id, name, volume]), [
    ["lookup:zipiderm:31", "지피덤 EGF 맥스 베리어 리페어 크림", "30ml"],
  ]);
  assert.deepEqual(extractOfficialListings(sitemap, "zipiderm", store, true).map(({ id }) => id), ["lookup:zipiderm:20"]);
});

test("d'Alba distinguishes sunscreen mist and serum lotion from makeup and hand care", () => {
  const html = [
    "워터풀 에센스 선 미스트",
    "비타 토닝 세럼 로션",
    "글로우 핏 세럼 커버 슬림 쿠션",
    "화이트 트러플 아로마틱 핸드크림",
  ].map((name, i) => `<a href="/goods/goods_view.php?goodsNo=${i + 1}"><strong class="item_name">${name}</strong></a>`).join("");
  assert.deepEqual(extractOfficialListings(html, "dalba", stores.dalba).map(p => p.category), ["sunscreen", "moisturizer"]);
});

test("CURE keeps bracketed volumes and excludes same-size bundles", () => {
  const store = { brand: "김정문알로에", domain: "www.cureofficial.com", type: "cafe" };
  const source = `<a href="/product/카밍-토너-카밍-에멀전/209/"><img alt="카밍 토너 130ml"></a>
    <div class="name"><a href="/product/카밍-토너-카밍-에멀전/209/">상품명 : 카밍 토너 130ml + 카밍 에멀전 130ml</a></div>
    <div class="name"><a href="/product/리알로에-폼-클렌저/307/">상품명 : [100ml][99%세정] 리알로에 폼 클렌저</a></div>`;
  assert.deepEqual(extractOfficialListings(source, "curealoe", store).map(({ id, name, volume }) => [id, name, volume]), [
    ["lookup:curealoe:307", "김정문알로에 리알로에 폼 클렌저", "100ml"],
  ]);
});

test("Glow reads category titles and removes discount labels", () => {
  const store = { brand: "글로우", domain: "glowishere.co.kr", type: "cafe" };
  const html = `<div class="pname"><a href="/product/detail.html?product_no=88">알로에 배리어 서포트 크림 (최대 10% off)</a></div>
    <div class="pname"><a href="/product/detail.html?product_no=28">인비저블 리오셀 패드</a></div>
    <div class="pname"><a href="/product/detail.html?product_no=93">구아바 클렌저 + 클렌징 폼 세트</a></div>`;
  assert.deepEqual(extractOfficialListings(html, "glowishere", store).map(({ id, name }) => [id, name]), [
    ["lookup:glowishere:88", "글로우 알로에 배리어 서포트 크림"],
  ]);
});

test("The Skin House uses the official thumbnail label and excludes eye patches", () => {
  const store = { brand: "더스킨하우스", domain: "www.theskinhouse.co.kr", type: "cafe" };
  const html = `<div><div><a href="/product/수분-부스팅엑소-토너/630/"><img id="eListPrdImage630_1" alt="더스킨하우스 엑소 피디알앤 부스터 토너 130ml"></a></div>
    <div class="name"><a href="/product/수분-부스팅엑소-토너/630/">상품명 : [수분 부스팅]엑소 피디알앤 부스터 토너 130ml</a></div></div>
    <div><div><a href="/product/눈가-케어-패치/589/"><img id="eListPrdImage589_1" alt="더스킨하우스 블랙 펄 펩타이드 패치 90g"></a></div></div>`;
  assert.deepEqual(extractOfficialListings(html, "theskinhouse", store).map(({ id, name, volume }) => [id, name, volume]), [
    ["lookup:theskinhouse:630", "더스킨하우스 엑소 피디알앤 부스터 토너", "130ml"],
  ]);
});

test("a spaced sunscreen name is indexed while BB cream is excluded", () => {
  const html = [
    "틴티드 선 스크린",
    "이지에프 커버 비비 크림",
  ].map((name, i) => `<a href="/product/detail.html?product_no=${i + 1}"><img alt="${name}"></a>`).join("");
  assert.deepEqual(extractOfficialListings(html, "skinnlab", stores.skinnlab).map(p => [p.name, p.category]),
    [["스킨앤랩 틴티드 선 스크린", "sunscreen"]]);
});

test("SKIN&LAB keeps officially categorized facial serum and cream while excluding masks", async () => {
  const catalog = await loadCatalogStores(stores);
  assert.deepEqual(catalog.skinnlab.paths, [
    ["site", "/sitemap.xml"], ["home", "/"],
    ["all1", "/product/list.html?cate_no=72&page=1"],
    ["all2", "/product/list.html?cate_no=72&page=2"],
    ["all3", "/product/list.html?cate_no=72&page=3"],
    ["toner-serum", "/product/list.html?cate_no=46"],
    ["cream", "/product/list.html?cate_no=47"],
    ["cleansing", "/product/list.html?cate_no=44"],
  ]);
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}"></a>`;
  const html = row(145, "바쿠치올 아이 세럼 15ml") + row(66, "베리어덤 릴리프 밤 50ml") +
    row(157, "포어베리어 퓨리파잉 클레이 마스크 투 폼 100ml") + row(200, "아이 크림 15ml");
  assert.deepEqual(extractOfficialListings(html, "skinnlab", catalog.skinnlab)
    .map(({ id, category, volume }) => [id, category, volume]), [
      ["lookup:skinnlab:145", "serum", "15ml"],
      ["lookup:skinnlab:66", "moisturizer", "50ml"],
    ]);
});

test("MEDI-PEEL keeps domestic skincare and skips export, accessory, image and multipack records", () => {
  const slugs = ["히알루론산-레이어-물톡스-앰플-30ml", "해외전용-상품-피토-시카놀-토너",
    "딥-클렌징-해면", "메조-콜라겐-토너-제품-이미지", "클리어-폼-클렌저-20-120ml-11"];
  const sitemap = `<urlset>${slugs.map((slug, i) =>
    `<url><loc>https://www.medipeel.co.kr/product/${slug}/${i + 1}/</loc></url>`).join("")}</urlset>`;
  const listings = extractOfficialListings(sitemap, "medipeel", stores.medipeel, true);
  assert.deepEqual(listings.map(p => [p.id, p.category, p.volume]), [["lookup:medipeel:1", "serum", "30ml"]]);
});

test("JUMISO preserves decimals from the product title and excludes bundles", () => {
  const html = [
    ["retinal-01", "주미소 레티날 0.1 피디알엔 5000 크림 20ml"],
    ["아이템-토너", "[2개묶음] 토너 200ml"],
    ["세럼", "[흔적/모공케어] 나이아신아마이드 20 세럼 40ml"],
  ].map(([slug, name], i) => `<strong class="name"><a href="/product/${slug}/${i + 1}/">상품명 : ${name}</a></strong>`).join("");
  assert.deepEqual(extractOfficialListings(html, "jumiso", stores.jumiso).map(p => [p.name, p.volume]),
    [["주미소 레티날 0.1 피디알엔 5000 크림", "20ml"], ["주미소 나이아신아마이드 20 세럼", "40ml"]]);
});

test("Primera uses the official title and declared volume and indexes UV protectors as sunscreen", () => {
  const html = `<a href="/product/리페어링-세라캡슐-uv-프로텍터/90/">
    <img alt="Primera Repairing Cera-capsule UV Protector">
    <span class="title">리페어링 세라캡슐 UV 프로텍터</span>
    <ul><li rel="판매가">100원</li><li rel="용량">40ml</li></ul>
  </a><a href="/product/나이아-시카-워터리-크림-쿠션/89/">쿠션</a>`;
  assert.deepEqual(extractOfficialListings(html, "primera", stores.primera).map(p => [p.name, p.volume, p.category]),
    [["프리메라 리페어링 세라캡슐 UV 프로텍터", "40ml", "sunscreen"]]);
});

test("VT indexes plain Reedle Shots, drops promotions and preserves decimals from displayed titles", () => {
  const html = [
    [770, "리들샷 300"], [771, "[증정] 리들샷 700"], [773, "시카 레티 에이 에센스 0.3"],
  ].map(([id, name]) => `<a class="name" href="/product/detail.html?product_no=${id}">${name}</a>`).join("");
  assert.deepEqual(extractOfficialListings(html, "vt", stores.vt).map(p => [p.name, p.category]),
    [["브이티 리들샷 300", "serum"], ["브이티 시카 레티 에이 에센스 0.3", "serum"]]);
  const sitemap = '<urlset><url><loc>https://www.vt-cosmetics.com/product/시카-레티-에이-에센스-03/773/</loc></url></urlset>';
  assert.deepEqual(extractOfficialListings(sitemap, "vt", stores.vt, true), []);
});

test("NEEDLY excludes pad accessories and categorizes moisture sun and essence lotion", () => {
  const names = ["마이 패드 케이스", "마일드 멀티 코튼 패드 100매",
    "비건 마일드 모이스처 선 50ml", "pH 밸런싱 에센스 로션 145ml"];
  const html = names.map((name, i) => `<a href="/product/detail.html?product_no=${i + 1}"><img alt="${name}"></a>`).join("");
  assert.deepEqual(extractOfficialListings(html, "needly", stores.needly).map(p => [p.category, p.volume]),
    [["sunscreen", "50ml"], ["moisturizer", "145ml"]]);
});

test("Bonajour parses the official product title and ignores marketing image labels", () => {
  const html = '<a href="/product/크림/24/"><img alt="보나쥬르 수분크림,그린티크림"></a>' +
    '<strong class="name"><a href="/product/크림/24/"><span>[속건조 수분크림] 비건 그린티 워터크림 100ml</span></a></strong>' +
    '<strong class="name"><a href="/product/크림/25/">쑥 크림 카밍 팩 55g</a></strong>';
  assert.deepEqual(extractOfficialListings(html, "bonajour", stores.bonajour).map(p => [p.id, p.name, p.volume]),
    [["lookup:bonajour:24", "보나쥬르 비건 그린티 워터크림", "100ml"]]);
});

test("Dr.Ceuracle reads the product title without taglines and rejects cleansing bundles", () => {
  const card = (id, title) => `<a href="../goods/goods_view.php?goodsNo=${id}"><em>토너 증정</em><strong class="prdName">${title}</strong></a>`;
  const html = card(100, "프로 밸런스<br>모닝 엔자임 워시 50g") +
    card(200, "5알파 클렌징 2종 SET") +
    card(201, "비건 콤부차 티 비비 SPF30 PA++") +
    '<a href="../goods/goods_view.php?goodsNo=300"><img alt="클렌징 젤"></a>';
  assert.deepEqual(extractOfficialListings(html, "drceuracle", stores.drceuracle).map(p => [p.name, p.volume, p.category]),
    [["닥터슈라클 프로 밸런스 모닝 엔자임 워시", "50g", "cleanser"]]);
});

test("Lagom indexes titled skincare singles and excludes bundles and accessories", () => {
  const card = (id, title) => `<strong class="name"><a href="/product/detail.html?product_no=${id}">${title}</a></strong>`;
  const html = card(1, "[블프] 브라이트닝 톤업 선 50ml") +
    card(2, "[이사배 PICK] 마이크로 폼 클렌저 150ml 더블 SET") +
    card(3, "클렌징 브러쉬") +
    card(4, "[이사배 PICK]오트 미셀라 클렌징 밀크 200ml");
  assert.deepEqual(extractOfficialListings(html, "lagom", stores.lagom).map(p => [p.name, p.category, p.volume]),
    [["라곰 브라이트닝 톤업 선", "sunscreen", "50ml"], ["라곰 오트 미셀라 클렌징 밀크", "cleanser", "200ml"]]);
});

test("S.Nature uses the visible title and retains the pad count when liquid volume is also shown", () => {
  const card = (id, title) => `<a class="df-prl-name" href="/product/detail.html?product_no=${id}"><strong>상품명 :</strong> <span>${title}</span></a>`;
  const html = card(1, "아쿠아 오아시스 판테알란 카밍패드 60매 (190ml)") +
    card(2, "아쿠아 콜라겐 펩타이드 NAD+ 앰플 50ml") +
    card(3, "아쿠아 스쿠알란 수분크림 60ml+세럼 50ml 2종세트");
  assert.deepEqual(extractOfficialListings(html, "snature", stores.snature).map(p => [p.category, p.volume]),
    [["toner", "60매"], ["serum", "50ml"]]);
});

test("P.CALM classifies Ampoule Shot Cream as moisturizer and excludes cotton accessories", () => {
  const card = (id, title) => `<span class="name"><a href="/product/detail.html?product_no=${id}">상품명 : ${title}</a></span>`;
  assert.deepEqual(extractOfficialListings(card(1, "피캄 레티놀라겐 앰플 샷 크림") +
    card(2, "피캄 토너팩 화장솜 80컷"), "pcalm", stores.pcalm).map(p => p.category), ["moisturizer"]);
});

test("Biodance indexes branded cream titles while rejecting toner bundles and accessories", () => {
  const card = (id, title) => `<div class="name"><a href="/product/detail.html?product_no=${id}">${title}</a></div>`;
  assert.deepEqual(extractOfficialListings(card(1, "[공식몰 1등 크림✨] 스킨 글로우 에센스 크림") +
    card(2, "시너지 토너+파하 토너") + card(3, "코튼 패드"), "biodance", stores.biodance)
    .map(p => [p.name, p.category]), [["바이오던스 스킨 글로우 에센스 크림", "moisturizer"]]);
});

test("the two catalog sources read product card titles and preserve skincare variants", () => {
  const card = (id, name) => `<p class="name"><a href="/product/detail.html?product_no=${id}"><span>상품명 :</span>${name}</a></p>`;
  assert.deepEqual(extractOfficialListings(card(1, "헬프미 시카밍 닥토패드") + card(2, "닥토패드 리필 60매"),
    "onedaysyou", stores.onedaysyou).map(p => p.name), ["원데이즈유 헬프미 시카밍 닥토패드"]);
  assert.deepEqual(extractOfficialListings(card(1, "[진정토너]온그리디언츠 밸런싱 스킨 소프너 250ml") +
    card(2, "[각질패드]온그리디언츠 리바이탈라이징 토너패드 60ea") +
    card(3, "[속광장벽]온그리디언츠 로션 4ml+크림 5ml"),
    "ongredients", stores.ongredients).map(p => [p.category, p.volume]),
  [["toner", "250ml"], ["toner", "60매"]]);
});

test("US cleanser sources keep official names, market and product URLs without importing body washes", () => {
  const cerave = '<template slot="face"><a class="results__card-front" href="/skincare/cleansers/cream-cleanser"><h3>Hydrating Cream Cleanser</h3></a></template>';
  assert.deepEqual(extractOfficialListings(cerave, "ceraveus", stores.ceraveus), [{
    id: "lookup:ceraveus:cream-cleanser", name: "세라비 Hydrating Cream Cleanser", brand: "세라비", brandAlias: "CeraVe",
    category: "cleanser", officialUrl: "https://www.cerave.com/skincare/cleansers/cream-cleanser", sourceMarket: "US",
  }]);
  const card = (path, name) => `<h2 class="c-product-tile__name"><a href="/our-products/${path}.html">${name}</a></h2>`;
  const html = card("face/face-wash/wash", "Purifying Face Wash") + card("body/body-wash/wash", "Face and Body Wash");
  assert.deepEqual(extractOfficialListings(html, "larocheposayus", stores.larocheposayus).map(p => p.name),
    ["라로슈포제 Purifying Face Wash"]);
});

test("Banila excludes cleansing balms and accessories from the facial cleanser catalog", () => {
  const card = (id, name) => `<a href="/product/detail.html?product_no=${id}"><p class="name">${name}</p></a>`;
  assert.deepEqual(extractOfficialListings(card(1, "정한PICK💗 클린 잇 제로 클렌징밤 100ml") + card(2, "핑크 세안밴드"),
    "banila", stores.banila), []);
});

test("B.LAB reads the English cleanser title from its Korean official catalog", () => {
  const card = (id, name) => `<p class="name"><a href="/product/detail.html?product_no=${id}">${name}</a></p>`;
  const listings = extractOfficialListings(card(123, "[ 8 : 2 ] Matcha Hydrating Foam Cleanser") +
    card(150, "Matcha Airyfit Sun Stick"), "blab", stores.blab);
  assert.deepEqual(listings.map(p => [p.id, p.name, p.category]),
    [["lookup:blab:123", "비랩 Matcha Hydrating Foam Cleanser", "cleanser"],
      ["lookup:blab:150", "비랩 Matcha Airyfit Sun Stick", "sunscreen"]]);
});

test("Sidmool distinguishes ampoule soaps and creams from serums", () => {
  const card = (id, name) => `<a href="/shop/shopdetail.html?branduid=${id}"><span class="prd-name">${name}</span></a>`;
  assert.deepEqual(extractOfficialListings(card(1, "병풀 앰플 솝 100ml") +
    card(2, "카렌듈라 앰플 수분크림 80ml"), "sidmool", stores.sidmool).map(p => p.category),
    ["cleanser", "moisturizer"]);
});

test("Kaine uses a standalone volume in the product summary", () => {
  const card = '<a href="/product/로즈마리-젤-클렌저/15/"><strong class="name">상품명 : 로즈마리 젤 클렌저</strong><ul><li>상품요약정보 : 150ml</li></ul></a>';
  assert.deepEqual(extractOfficialListings(card, "kaine", stores.kaine).map(p => [p.name, p.volume]),
    [["카이네 로즈마리 젤 클렌저", "150ml"]]);
});

test("Heimish matches thumbnail links to their titled product card", () => {
  const html = '<ul><li id="anchorBoxId_30"><a name="anchorBoxName_30" href="/product/detail.html?product_no=30"><img alt="제품 이미지"></a><div class="name"><a href="#none">말차바이옴 토너 150ml</a></div></li></ul>';
  assert.deepEqual(extractOfficialListings(html, "heimish", stores.heimish).map(p => [p.name, p.volume]),
    [["헤이미쉬 말차바이옴 토너", "150ml"]]);
});

test("Frankly uses the product card title and lazy-loaded image", () => {
  const html = `<li id="anchorBoxId_106">
    <a href="/product/pdrn-바운스-볼-크림/106/"><img alt="프랭클리 PDRN 크림" src="/empty.png" data-src="/web/product/cream.jpg"></a>
    <strong class="name"><span>상품명 :</span> PDRN 바운스 볼 크림</strong>
  </li>`;
  const [product] = extractOfficialListings(html, "frankly", stores.frankly);
  assert.equal(product.name, "프랭클리 PDRN 바운스 볼 크림");
  assert.equal(product.image, "https://www.frankly.co.kr/web/product/cream.jpg");
});

test("Klairs skips accessory and multi-unit cards", () => {
  const html = ["토너 짝꿍 반반솜", "수딩 세럼X2", "서플 프레퍼레이션 페이셜 토너 180ml"]
    .map((name, index) => `<li id="anchorBoxId_${index}"><a href="/product/item/${index}/">
      <img alt="${name}" src="/web/product/item.jpg"></a><strong class="name">${name}</strong></li>`).join("");
  assert.deepEqual(extractOfficialListings(html, "klairs", stores.klairs).map(p => p.volume), ["180ml"]);
});

test("Etude keeps the named 2x barrier cream and excludes multipacks", () => {
  const html = ["순정 2x 베리어 보습 크림 60ml", "순정 클렌저 150ml x 2"].map((name, index) =>
    `<div class="product-grid-item post-${index + 1}">
      <h3 class="wd-entities-title"><a href="/shop/category/skin-care/item-${index}/">${name}</a></h3>
    </div>`).join("");
  assert.deepEqual(extractOfficialListings(html, "etude", stores.etude).map(p => [p.name, p.volume]),
    [["에뛰드 순정 2x 베리어 보습 크림", "60ml"]]);
});

test("Papa Recipe reads the product card title and image without image alt text", () => {
  const html = `<div class="sp__product_box_247">
    <p class="sp__product_image"><img src="/web/product/cleanser.jpg"></p>
    <div><div class="sp__product_title_247">
      <a href="/product/cleanser/986/">블레미쉬 효소 파우더 클렌저 50g</a>
    </div></div>
  </div>`;
  const [product] = extractOfficialListings(html, "paparecipe", stores.paparecipe);
  assert.equal(product.name, "파파레서피 블레미쉬 효소 파우더 클렌저");
  assert.equal(product.volume, "50g");
  assert.equal(product.image, "https://www.paparecipe.com/web/product/cleanser.jpg");
});

test("So Natural reads the title and product thumbnail while excluding cream masks", () => {
  const html = ["픽스 리무버 올 데이 클렌징 오일", "살버터 글로우 크림 팩 10매"]
    .map((name, index) => `<div>
      <a class="figure" href="/shop/shopdetail.html?branduid=${index}"><img src="/shopimages/photo.jpg"></a>
      <a class="title" href="/shop/shopdetail.html?branduid=${index}"><span>${name}</span></a>
    </div>`).join("");
  assert.deepEqual(extractOfficialListings(html, "sonatural", stores.sonatural).map(p => [p.category, p.image]),
    [["cleanser", "https://www.sonatural.co.kr/shopimages/photo.jpg"]]);
});

test("Bioderma indexes H2O as cleanser and skips bundled or different-brand cards", () => {
  const html = ["바이오더마 센시비오 H2O 250ml", "바이오더마 센시비오 H2O 250ml 듀오", "에스테덤 클렌저 100ml"]
    .map((name, index) => `<div class="name"><a href="/product/detail.html?product_no=${index + 1}">${name}</a></div>`).join("");
  assert.deepEqual(extractOfficialListings(html, "bioderma", stores.bioderma).map(p => [p.category, p.name, p.volume]),
    [["cleanser", "바이오더마 센시비오 H2O", "250ml"]]);
});

test("directory candidates are published only after their official catalog yields skincare", async () => {
  const { mkdtemp, readFile, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { execFileSync } = await import("node:child_process");
  const dir = await mkdtemp(join(tmpdir(), "official-brand-"));
  try {
    const directory = join(dir, "directory.json");
    await writeFile(directory, JSON.stringify([{
      key: "fixturebrand", brand: "테스트 브랜드", alias: "Test Brand", catalogUrl: "https://fixturebrand.com/product/list.html?cate_no=12",
      catalogUrls: ["https://fixturebrand.com/category/suncare/15/"],
    }]));
    const sitemap = join(dir, "fixturebrand-site");
    const snapshot = join(dir, "snapshot.json");
    const published = join(dir, "published.json");
    const verified = join(dir, "verified.json");
    await writeFile(verified, "{}");
    await writeFile(published, '{"products":[],"brands":{}}');
    const run = (script, formulaReport) => execFileSync(process.execPath, script === "sync"
      ? ["scripts/sync-official-routine-catalog.mjs", dir, "--brands=fixturebrand"]
      : ["scripts/publish-brand-search-snapshot.mjs", snapshot, published, ...(formulaReport ? [formulaReport] : [])], {
      env: { ...process.env, ROUTINE_BRAND_DIRECTORY: directory, ROUTINE_CATALOG_OUTPUT: snapshot, ROUTINE_CATALOG_PREVIOUS: published, ROUTINE_EXISTING_FORMULAS: verified },
    });
    const readPublished = async () => JSON.parse(await readFile(published, "utf8"));
    const list = names => `<urlset>${names.map((name, i) =>
      `<url><loc>https://fixturebrand.com/product/${name}/${i + 1}/</loc></url>`).join("")}</urlset>`;
    await writeFile(sitemap, list(["수분-토너-100ml", "바디미스트-100ml"]));
    run("sync");
    run("publish");
    assert.equal((await readPublished()).products.length, 0);
    await writeFile(sitemap, list(["수분-토너-100ml", "보습-세럼-30ml", "바디미스트-100ml"]));
    run("sync");
    const listPage = join(dir, "fixturebrand-list");
    const officialPhoto = "https://fixturebrand.com/web/product/toner.jpg";
    await writeFile(listPage, `<li id="anchorBoxId_1">
      <a href="/product/수분-토너-100ml/1/"><img data-src="${officialPhoto}"></a>
      <div class="name"><a href="/product/수분-토너-100ml/1/">수분 토너 100ml</a></div>
    </li><li id="anchorBoxId_2">
      <a href="/product/보습-세럼-30ml/2/"><img src="https://unrelated.example/serum.jpg"></a>
      <div class="name"><a href="/product/보습-세럼-30ml/2/">보습 세럼 30ml</a></div>
    </li>`);
    run("sync");
    run("publish");
    const result = await readPublished();
    assert.deepEqual(result.products.map(product => product.category), ["toner", "serum"]);
    // Archive the exact image as a candidate without granting visual approval.
    const collected = JSON.parse(await readFile(snapshot, "utf8"));
    assert.equal(collected.products.find(p => p.id === result.products[0].id).image, officialPhoto);
    assert.equal(result.products[0].image, undefined);
    assert.equal(result.products[1].image, undefined);
    // A later listing image cannot overwrite a reviewed one.
    result.products[0].image = officialPhoto;
    await writeFile(published, JSON.stringify(result));
    collected.products.find(p => p.id === result.products[0].id).image = "https://fixturebrand.com/web/product/other.jpg";
    await writeFile(snapshot, JSON.stringify(collected));
    run("publish");
    assert.equal((await readPublished()).products[0].image, officialPhoto);
    await rm(listPage);
    run("sync");
    run("publish");
    assert.equal((await readPublished()).products[0].image, officialPhoto);
    assert.equal(result.brands.fixturebrand.officialCatalogUrl, "https://fixturebrand.com/product/list.html?cate_no=12");
    assert.deepEqual(result.brands.fixturebrand.catalogUrls, ["https://fixturebrand.com/category/suncare/15/"]);
    run("publish");
    assert.deepEqual(await readPublished(), result);

    const aliases = ["테스트 브랜드 수분 토너 30매"];
    result.products[0].aliases = aliases;
    await writeFile(published, JSON.stringify(result));
    run("publish");
    assert.deepEqual((await readPublished()).products[0].aliases, aliases);

    // Listing title/URL drift must not orphan an exact, verified formula.
    const original = result.products[0];
    await writeFile(verified, JSON.stringify({ [original.id]: {
      name: original.name, volume: original.volume, category: original.category,
      sourceUrl: original.officialUrl, checkedAt: "2026-11-29T16:00:00Z", ingredients: ["정제수"],
    } }));
    const drift = JSON.parse(await readFile(snapshot, "utf8"));
    drift.products[0] = { ...drift.products[0], name: "테스트 브랜드 수분 토너 리뉴얼", officialUrl: "https://fixturebrand.com/product/detail.html?product_no=1" };
    await writeFile(snapshot, JSON.stringify(drift));
    run("publish");
    assert.deepEqual((await readPublished()).products[0], original);

    await writeFile(sitemap, list(["수분-토너-120ml", "보습-세럼-30ml", "바디미스트-100ml"]));
    run("sync");
    run("publish");
    assert.equal((await readPublished()).products[0].volume, "100ml");
    const candidate = JSON.parse(await readFile(snapshot, "utf8")).products[0];
    const report = join(dir, "formula-review.json");
    const checkedAt = "2026-11-30T16:00:00Z";
    const review = { name: candidate.name, officialUrl: candidate.officialUrl,
      volume: "120ml", status: "formula_analysis_ready_for_review", ingredients: ["정제수"], attemptedAt: checkedAt };
    const writeReview = entry => writeFile(report, JSON.stringify({
      checkedAt, scope: "ingredient_signals_pending_product_fit_review", products: { [candidate.id]: entry },
    }));
    await writeReview({ ...review, attemptedAt: "2026-11-29T16:00:00Z" });
    run("publish", report);
    assert.equal((await readPublished()).products[0].volume, "100ml");
    await writeReview({ ...review, ingredients: ["판테놀"] });
    run("publish", report);
    assert.equal((await readPublished()).products[0].volume, "100ml",
      "a fresh review with a different formula cannot rewrite a verified identity");
    await writeReview(review);
    run("publish", report);
    assert.equal((await readPublished()).products[0].volume, "100ml",
      "a matching ingredient order cannot repurpose the verified product ID");
    assert.deepEqual((await readPublished()).products[0].aliases, aliases);

    await writeFile(sitemap, '<urlset><url><loc>https://fixturebrand.com/product/워터-선크림-50ml/4/</loc></url></urlset>');
    run("sync");
    run("publish");
    assert.deepEqual((await readPublished()).products.map(({ id }) => id),
      ["lookup:fixturebrand:1", "lookup:fixturebrand:2", "lookup:fixturebrand:4"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("follows category pages and nested official sitemaps without leaving the authorized scope", async () => {
  const domain = "fixturebrand.com";
  const store = { brand: "테스트 브랜드", domain, type: "cafe", paths: [
    ["list", "/category/face/12/"], ["site", "/sitemap.xml"],
  ] };
  const root = `https://${domain}`;
  const card = (id, title) => `<div class="name"><a href="/product/detail.html?product_no=${id}">${title}</a></div>`;
  const sitemap = urls => `<sitemapindex>${urls.map(url => `<sitemap><loc>${url}</loc></sitemap>`).join("")}</sitemapindex>`;
  const pages = {
    "/category/face/12/": card(1, "수분 토너 100ml") +
      '<a rel="next" href="?page=2">다음</a>' +
      '<a href="https://othershop.com/category/face/12/?page=3">3</a>' +
      '<a href="/product/list.html?cate_no=13&amp;page=3">3</a>',
    "/category/face/12/?page=2": card(2, "진정 세럼 30ml") +
      '<a rel="next" href="/product/list.html?cate_no=12&amp;page=3">다음</a>',
    "/product/list.html?cate_no=12&page=3": card(3, "보습 크림 50ml") +
      '<nav><a href="#none">다음 페이지</a><a class="last" href="#none">마지막 페이지</a></nav>' +
      '<a rel="next" href="/product/list.html?cate_no=12&amp;page=4">다음</a>',
    "/sitemap.xml": sitemap([`${root}/nested.xml`, "https://othershop.com/feed.xml"]),
    "/nested.xml": sitemap([`${root}/products.xml`]),
    "/products.xml": `<urlset><url><loc>${root}/product/수분-선크림-50ml/4/</loc></url></urlset>`,
  };
  const read = [];
  const result = await collectStoreCatalog("fixturebrand", store, async (_kind, path) => {
    read.push(path);
    return pages[path] ?? null;
  }, "User-agent: *\nDisallow: /product/list.html?cate_no=12&page=4$");
  assert.deepEqual([...result.products.keys()].sort(), ["1", "2", "3", "4"].map(id => `lookup:fixturebrand:${id}`));
  assert.deepEqual(read.sort(), Object.keys(pages).sort());
  assert.deepEqual(result.coverage.blockedPaths, ["/product/list.html?cate_no=12&page=4"]);
  assert.deepEqual(result.coverage.unsupportedPaths, ["/sitemap.xml"]);
  assert.equal(result.coverage.listedPathsExhausted, false);
});

test("shared storefront pagination stays in its brand category and marks JS-only continuation", async () => {
  const base = "/product/list.html?cate_no=12";
  const store = { brand: "테스트 브랜드", domain: "fixturebrand.com", type: "cafe",
    listOnly: true, paths: [["list", base]] };
  const read = [];
  const result = await collectStoreCatalog("fixturebrand", store, async (_kind, path) => {
    read.push(path);
    return path === base
      ? '<a href="/product/list.html?cate_no=12&amp;page=2">2</a><a href="/product/list.html?cate_no=13&amp;page=2">2</a>'
      : '<button onclick="loadMore()">더 보기</button>';
  }, "User-agent: *\nSitemap: https://fixturebrand.com/sitemap.xml");
  assert.deepEqual(read, [base, `${base}&page=2`]);
  assert.deepEqual(result.coverage.unsupportedPaths, [`${base}&page=2`]);
});

test("resumes deferred official pages while preserving configured list scope", async () => {
  const base = "/product/list.html?cate_no=12";
  const store = { brand: "테스트 브랜드", domain: "fixturebrand.com", type: "cafe", paths: [["list", base]] };
  const html = Array.from({ length: 43 }, (_, index) =>
    `<a href="/product/list.html?cate_no=12&amp;page=${index + 2}">${index + 2}</a>`).join("");
  const testCrawl = deferred => collectStoreCatalog("fixturebrand", store,
    (_kind, path) => path === base ? html : "", "", undefined, deferred);
  const first = await testCrawl();
  assert.equal(first.coverage.checkedPages, 41);
  assert.deepEqual(first.coverage.deferredPaths, [42, 43, 44].map(number => `${base}&page=${number}`));
  const next = await testCrawl([...first.coverage.deferredPaths, "//outside.example/page", "/product/list.html?cate_no=13&page=9"]);
  assert.equal(next.coverage.checkedPages, 41);
  assert.deepEqual(next.coverage.deferredPaths, [39, 40, 41].map(number => `${base}&page=${number}`));
});

test("web candidates use their storefront parser and isolate multi-brand catalogs", async () => {
  const { loadCatalogStores } = await import("./official-brand-directory.mjs");
  const candidates = await loadCatalogStores(stores);
  assert.equal(candidates.dermafirm.type, "godo");
  assert.deepEqual(candidates.sandawha.paths.map(([kind]) => kind), ["list"]);
  const html = '<a href="/goods/goods_view.php?goodsNo=123"><strong class="item_name">수딩 리페어 토너 200ml</strong></a>';
  assert.equal(extractOfficialListings(html, "dermafirm", candidates.dermafirm)[0]?.id, "lookup:dermafirm:123");
});

test("Fraijour keeps retail powder wash boxes as cleansers and omits the dedicated pore pad", async () => {
  const { loadCatalogStores } = await import("./official-brand-directory.mjs");
  const { fraijour } = await loadCatalogStores(stores);
  const html = [
    [45, "프레쥬 프로 모이스처 엔자임 파우더 워시 1g * 30ea"],
    [174, "프레쥬 레틴 콜라겐 3D 코어 파우더워시 1g*30ea"],
    [130, "프레쥬 어성초 워터 핏 선스크린"],
    [132, "프레쥬 레틴 콜라겐 3D 코어 앰플"],
    [135, "레틴 콜라겐 3D 코어 오일 투 폼 클렌저"],
    [117, "프레쥬 오리지날 허브 자연약쑥 포어 패드 60ea/170ml"],
    [200, "프레쥬 진정토너 100ml × 2개"],
  ].map(([id, title]) => `<div class="name"><a href="/product/detail.html?product_no=${id}">${title}</a></div>`).join("");
  const entries = extractOfficialListings(html, "fraijour", fraijour);
  assert.match(entries[0].name, /1g × 30개입/u);
  assert.deepEqual(entries.map(({ id, category, volume }) => [id, category, volume]), [
    ["lookup:fraijour:45", "cleanser", "30g"],
    ["lookup:fraijour:174", "cleanser", "30g"],
    ["lookup:fraijour:130", "sunscreen", "50ml"],
    ["lookup:fraijour:132", "serum", "50ml"],
    ["lookup:fraijour:135", "cleanser", "210g"],
  ]);
});

test("explicit official discontinuation is reported by product ID while sold out remains searchable", () => {
  const discontinued = [];
  const xml = "<urlset>" +
    "<url><loc>https://numbuzin.com/product/수딩세럼-50ml-단종/42/</loc></url>" +
    "<url><loc>https://numbuzin.com/product/수분토너-100ml-품절/43/</loc></url>" +
    "</urlset>";
  const active = extractOfficialListings(xml, "numbuzin", stores.numbuzin, true, item => discontinued.push(item));
  assert.deepEqual(discontinued.map(item => item.id), ["lookup:numbuzin:42"]);
  assert.deepEqual(active.map(item => item.id), ["lookup:numbuzin:43"]);
});

test("Labcle search on a shared official mall keeps only Labcle products", () => {
  const html = '<div class="name"><a href="/product/detail.html?product_no=81">상품명 : 랩클 모이스처라이징 크림 80ml</a></div>' +
    '<div class="name"><a href="/product/detail.html?product_no=82">마이녹셀 수딩 크림 60ml</a></div>';
  assert.deepEqual(extractOfficialListings(html, "labcle", stores.labcle).map(p => p.id), ["lookup:labcle:81"]);
});

test("official Zeroid and Tonymoly detail links preserve SKU identity and ignore unrelated items", () => {
  const zeroid = '<a href="/web/product/product_detail.asp?idx=320&gtype=303"><img alt="인텐시브 크림 80ml"></a>' +
    '<a href="/web/product/product_detail.asp?idx=321">스칼프 수딩 크림 80ml</a>';
  const tony = '<a href="/products/ceramide-mochi-toner-500ml.do?i_sProductcd=TM20260320000152821"><span class="name">세라마이드 모찌 토너 500ml</span></a>' +
    '<a href="/set/products/two.do?i_sProductcd=TM20260320000152822">크림 100ml</a>';
  assert.deepEqual(extractOfficialListings(zeroid, "zeroid", stores.zeroid).map(p => [p.id, p.volume]), [["lookup:zeroid:320", "80ml"]]);
  assert.deepEqual(extractOfficialListings(tony, "tonymoly", stores.tonymoly).map(p => [p.id, p.volume]), [["lookup:tonymoly:20260320000152821", "500ml"]]);
});

test("ISOI and Centellian24 preserve single products and reject other brands and sets", () => {
  const isoi = '<a href="/product/goods_detail?goods_no=1"><span class="name">잡티 케어 세럼 35ml</span></a>' +
    '<a href="/product/goods_detail?goods_no=2">시카고 수딩 크림 50ml</a>';
  const dk = (id, name, brand) => `<li id="anchorBoxId_${id}"><p class="name"><a href="/product/detail.html?product_no=${id}">상품명 : ${name}</a></p> <p>브랜드 : ${brand}</p></li>`;
  assert.deepEqual(extractOfficialListings(isoi, "isoi", stores.isoi).map(p => p.id), ["lookup:isoi:1"]);
  const html = dk(11, "마데카 크림 50ml", "센텔리안24") + dk(12, "수분 크림 50ml", "다른브랜드") + dk(13, "마데카 크림 50ml x 2개", "센텔리안24");
  assert.deepEqual(extractOfficialListings(html, "centellian24", stores.centellian24).map(p => p.id), ["lookup:centellian24:11"]);
});

test("Dr.Jart and Kiehl’s accept identifiable Korean product links only", () => {
  const drjart = '<a href="/product/35242/122402/cicapair/tm--/1----2--tm">시카페어 인텐시브 수딩 리페어 세럼</a>' +
    '<a href="https://example.com/product/35242/122403/cicapair/tm">수딩 세럼</a>';
  const kiehls = '<a href="/kr/키엘-수분-장벽-크림/622.html"><img alt="키엘 수분 장벽 크림"></a>' +
    '<a href="/kr/holiday/623.html">홀리데이 수분 크림 세트</a>';
  assert.deepEqual(extractOfficialListings(drjart, "drjart", stores.drjart).map(p => p.id), ["lookup:drjart:122402"]);
  assert.deepEqual(extractOfficialListings(kiehls, "kiehls", stores.kiehls).map(p => p.id), ["lookup:kiehls:622"]);
});

test("Cure Code keeps the labeled skincare single and drops the multipack", () => {
  const store = { brand: "큐어코드", alias: "CURE CODE", domain: "curecode.co.kr", type: "cafe" };
  const source = `<urlset>
    <url><loc>https://curecode.co.kr/product/code-02-큐어코드-수딩-릴리프-젤-수분-크림-80ml-l-민감-피부/35/</loc></url>
    <url><loc>https://curecode.co.kr/product/code-02-큐어코드-수딩-릴리프-젤-수분-크림-80ml-x-2개-l-민감-피부/36/</loc></url>
  </urlset>`;
  const products = extractOfficialListings(source, "curecode", store, true);
  assert.deepEqual(products.map(({ id, name, volume }) => [id, name, volume]), [
    ["lookup:curecode:35", "큐어코드 수딩 릴리프 젤 수분 크림", "80ml"],
  ]);
});

test("rdrd uses the official product title and keeps cream patches out of moisturizer search", () => {
  const store = { brand: "알디알디", alias: "rdrd", domain: "rdrd.co.kr", type: "cafe" };
  const html = `<strong class="name"><a href="/product/detail.html?product_no=36"><span>상품명 :</span> rdrd 레드 애플 락토 진정 팝핑 토너</a></strong>
    <strong class="name"><a href="/product/detail.html?product_no=53"><span>상품명 :</span> rdrd 레드 애플 락토 진정 크림 패치 5매</a></strong>`;
  const products = extractOfficialListings(html, "rdrd", store);
  assert.deepEqual(products.map(({ id, name, category }) => [id, name, category]), [
    ["lookup:rdrd:36", "알디알디 레드 애플 락토 진정 팝핑 토너", "toner"],
  ]);
});

test("Inyoe sitemap keeps a single cleanser and skips the cleansing duo", () => {
  const store = { brand: "인요에", alias: "inyoe", domain: "inyoe.co.kr", type: "cafe" };
  const source = `<urlset>
    <url><loc>https://inyoe.co.kr/product/인요에-아미노산-쌀-도우-클렌징-폼-120ml/16/</loc></url>
    <url><loc>https://inyoe.co.kr/product/인요에-젠틀-클렌징-듀오/52/</loc></url>
  </urlset>`;
  const products = extractOfficialListings(source, "inyoe", store, true);
  assert.deepEqual(products.map(({ id, volume }) => [id, volume]), [["lookup:inyoe:16", "120ml"]]);
});

test("DWeather classifies the official ampoule and toner pad titles and skips sets", () => {
  const store = { brand: "디웨더", alias: "D:WEATHER", domain: "dweather.kr", type: "cafe" };
  const html = `<div class="name"><a href="/product/detail.html?product_no=20">상품명 : 디웨더 레스큐리프 블루 레인 드롭 20ml</a></div>
    <div class="name"><a href="/product/detail.html?product_no=16">상품명 : 디웨더 레스쿠쿨 스노우 마스크 패드</a></div>
    <div class="name"><a href="/product/detail.html?product_no=19">상품명 : 디웨더 레스큐리프 스팀 크림 1+1 기획(리필 포함)</a></div>`;
  const products = extractOfficialListings(html, "dweather", store);
  assert.deepEqual(products.map(({ id, category }) => [id, category]), [
    ["lookup:dweather:20", "serum"], ["lookup:dweather:16", "toner"],
  ]);
});

test("Mild Lab excludes B2B and duo offers and keeps the current cleanser listing", () => {
  const store = { brand: "마일드랩", alias: "MILD LAB", domain: "mildlab.co.kr", type: "cafe" };
  const source = `<urlset>
    <url><loc>https://mildlab.co.kr/product/베타트리칸-트러블-클렌징폼-150ml/961/</loc></url>
    <url><loc>https://mildlab.co.kr/product/베타트리칸-트러블-진정-여드름-클렌징폼-150ml/966/</loc></url>
    <url><loc>https://mildlab.co.kr/product/수부지-md-pick-아줄렌-에센스토너-블루센텔라-리페어크림/793/</loc></url>
    <url><loc>https://mildlab.co.kr/product/b2b-블루센텔라-더마-리페어크림-50ml/1901/</loc></url>
  </urlset>`;
  const products = extractOfficialListings(source, "mildlab", store, true);
  assert.deepEqual(products.map(({ id }) => id), ["lookup:mildlab:961"]);
});

test("photo backfill selects product metadata after a global store logo", () => {
  const url = new URL("https://www.medipeel.co.kr/product/item/1348/");
  const photo = "https://www.medipeel.co.kr/web/product/big/item.jpg";
  const html = `<meta property="og:image" content="https://medipeel.co.kr/meta/site_logo.jpg">
    <link rel="canonical" href="https://medipeel.co.kr/product/item/1348/">
    <meta property="og:url" content="https://medipeel.co.kr/product/item/1348/">
    <meta property="og:image" content="${photo}">`;
  assert.equal(productPhoto(html, url, url.hostname), photo);
  assert.equal(productPhoto(html, new URL("/product/item/1349/", url), url.hostname), null);
});

test("Curest keeps domestic facial singles and skips explicit export and topical body products", () => {
  const store = { type: "cafe", domain: "www.curest.co.kr", brand: "큐어레스트", alias: "Curest" };
  const sitemap = `<urlset>
    <url><loc>https://www.curest.co.kr/product/큐어레스트-뉴트리션-앰플-30ml/34/</loc></url>
    <url><loc>https://www.curest.co.kr/product/큐어레스트-하이드레이팅-앰플-30ml/38/</loc></url>
    <url><loc>https://www.curest.co.kr/product/큐어레스트-수출용-하이드레이팅-토너-200ml/119/</loc></url>
    <url><loc>https://www.curest.co.kr/product/큐어레스트-닥터페인-핫-크림/15/</loc></url>
    <url><loc>https://www.curest.co.kr/product/큐어레스트-비건-앰플-패밀리/44/</loc></url>
  </urlset>`;
  assert.deepEqual(extractOfficialListings(sitemap, "curest", store, true).map(p => p.id),
    ["lookup:curest:34", "lookup:curest:38"]);
});

test("Phymongshe checks official categories and keeps sun care separate from serums and creams", async () => {
  const { phymongshe } = await loadCatalogStores(stores);
  assert.deepEqual(phymongshe.paths.map(([, path]) => path), [
    "/product/list.html?cate_no=42", "/product/list.html?cate_no=260", "/product/list.html?cate_no=181",
    "/product/list.html?cate_no=336", "/product/list.html?cate_no=339", "/sitemap.xml",
  ]);
  const row = (id, title) => `<a href="/product/detail.html?product_no=${id}"><img alt="${title}" src="/web/product/photo.jpg"></a>`;
  const items = [
    [574, "센시티브 밸런싱 클렌징 세럼 300ml", "cleanser"],
    [1340, "올리브 피오리 에센셜 토너 150ml", "toner"],
    [862, "너리시 리뉴잉 세럼 70ml", "serum"],
    [1137, "너리시 리뉴잉 크림 60ml", "moisturizer"],
    [711, "마일더 하이드로 썬 에센스 50ml", "sunscreen"],
    [774, "[BEST] 에어러블 썬 모이스처 53ml", "sunscreen"],
    [1138, "슬립 오버 노 워시 필 크림 25ml"],
    [1100, "피몽쉐 클렌징 서포트 요철 패드 1BOX"],
  ];
  const html = items.map(([id, title]) => row(id, title)).join("");
  assert.deepEqual(extractOfficialListings(html, "phymongshe", phymongshe).map(({id, category}) => [id, category]),
    items.filter(([, , category]) => category).map(([id, , category]) => [`lookup:phymongshe:${id}`, category]));
});

test("the new facial catalogues preserve verified uses and exclude misleading list cards", async () => {
  const directory = await loadCatalogStores(stores);
  const card = (id, title) => `<a href="/product/item/${id}/"><img src="/_dj/img/button_other_04.png"></a>
    <a href="/product/item/${id}/"><img id="eListPrdImage${id}_1" alt="${title}" src="/web/product/${id}.jpg"></a>`;
  const rows = {
    ariul: [[331, "애플 사이다 pH 약산성 밸런싱 클렌징 폼 150ml", "cleanser", "150ml"],
      [521, "잉크 피더 퍼펙트 핏 컨실러 SPF30 PA++ 6.5g"], [611, "립앤아이 리무버 패드30매x3개"]],
    glowpool: [[18, "시카 바하 카밍 세럼", "serum", "30ml"], [13, "시카 바하 딥 익스폴리에이팅 스킨패드"],
      [40, "시카 판테놀 수분 선스틱"], [42, "코엔자임 큐텐 모이스처 핸드크림"]],
    pevonia: [[666, "센서티브 로션 200ml", "toner", "200ml"], [92, "유스리뉴 틴티드 크림 30g"],
      [329, "엔자이모 스페라이드 필링 크림 50g"]],
    sebamed: [[393, "클리어페이스 케어젤 50ml", "moisturizer", "50ml"], [403, "우레아 10% 리페어 로션 200ml"],
      [599, "우레아 10% 리페어 로션 400ml"]],
  };
  for (const [key, items] of Object.entries(rows)) {
    const expected = items.filter(([, , category]) => category).map(([id, , category, volume]) => [`lookup:${key}:${id}`, category, volume]);
    const results = extractOfficialListings(items.map(([id, title]) => card(id, title)).join(""), key, directory[key]);
    assert.deepEqual(results.map(({ id, category, volume }) => [id, category, volume]), expected, key);
    if (["ariul", "glowpool"].includes(key))
      assert.match(results[0].image, /\/web\/product\/\d+\.jpg$/);
  }
});

test("VT pharmacy RX 1632 is a sunscreen without reclassifying other essences", () => {
  const row = (id, title) => `<a class="name" href="/product/detail.html?product_no=${id}">${title}</a>`;
  const html = row(1632, "피디알엔 모이스트 톤업 선 에센스 RX 60ml") +
    row(1730, "피디알엔 모이스트 에센스 60ml");
  assert.deepEqual(extractOfficialListings(html, "vt", stores.vt).map(({ id, category, volume }) => [id, category, volume]), [
    ["lookup:vt:1632", "sunscreen", "60ml"],
    ["lookup:vt:1730", "serum", "60ml"],
  ]);
});

test("VT domestic 1313 UV pact has a sunscreen category without relabeling other essences", () => {
  const row = (id, title) => `<a class="name" href="/product/detail.html?product_no=${id}">${title}</a>`;
  const html = row(1313, "피디알엔 에센스 글로우 선 팩트 10g") +
    row(1730, "피디알엔 모이스트 에센스 60ml");
  assert.deepEqual(extractOfficialListings(html, "vt", stores.vt).map(({ id, category, volume }) => [id, category, volume]), [
    ["lookup:vt:1313", "sunscreen", "10g"],
    ["lookup:vt:1730", "serum", "60ml"],
  ]);
});

test("Wellage catalog keeps the public 1942 cleanser and excludes the employee 1943 SKU", () => {
  const title = "리얼 히알루로닉 크림 클렌징 폼 150ml";
  const card = (id, label, slug) =>
    `<a href="/product/${slug}/${id}/"><span class="prd-name">${label}</span></a>`;
  const html = card(1942, title, "리얼-히알루로닉-크림-클렌징-폼") +
    card(1943, title, "리얼-히알루로닉-크림-클렌징-폼") +
    card(1944, title, encodeURIComponent("임직원-리얼-히알루로닉-크림-클렌징-폼")) +
    card(1945, "임직원 전용 " + title, "리얼-히알루로닉-크림-클렌징-폼");
  assert.deepEqual(extractOfficialListings(html, "wellage", stores.wellage).map(({ id, volume }) => [id, volume]),
    [["lookup:wellage:1942", "150ml"]]);
});

test("Anua 622 search title strips the verified image-alt suffix without replacing the SKU", () => {
  const row = (id, title) => `<div class="name"><a href="/product/detail.html?product_no=${id}">${title}</a></div>`;
  const catalog = row(622, "어성초 70 데일리 로션 200mL - ANUA 보습 스킨케어 제품 이미지") +
    row(497, "어성초 77 히알루론산 수분 진정 로션 200mL");
  const results = extractOfficialListings(catalog, "anua", stores.anua);
  assert.deepEqual(results.map(({ id, name, category, volume }) => [id, name, category, volume]), [
    ["lookup:anua:622", "아누아 어성초 70 데일리 로션", "moisturizer", "200ml"],
    ["lookup:anua:497", "아누아 어성초 77 히알루론산 수분 진정 로션", "moisturizer", "200ml"],
  ]);
});

test("publication preserves registered Graymelin search identities and defers the colliding Aromatica host", async () => {
  const { mkdtemp, readFile, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { execFileSync } = await import("node:child_process");
  const dir = await mkdtemp(join(tmpdir(), "preserve-domestic-search-"));
  try {
    const ids = ["lookup:graymelin:136", "lookup:graymelin:541"];
    const existing = JSON.parse(await readFile("src/data/routineLookupExpansion.json", "utf8"));
    const saved = ids.map(id => existing.products.find(row => row.id === id));
    assert.ok(saved.every(Boolean));
    const pos = existing.products.find(row => row.id === "lookup:wellage:1942");
    assert.ok(pos);
    const output = join(dir, "published.json");
    const input = join(dir, "discovery.json");
    await writeFile(output, JSON.stringify({ ...existing, products: saved }));
    await writeFile(input, JSON.stringify({
      ...existing, products: [
        ...saved.map(row => ({ ...row, name: row.name + " 신상", officialUrl: row.officialUrl.replace("/product/", "/product/11-") })),
        { id: "lookup:aromatica:2477", brand: "아로마티카", name: "아로마티카 프랑킨센스 유스 리뉴얼 세럼",
          category: "serum", volume: "50ml", officialUrl: "https://www.aromatica.co.kr/product/detail.html?product_no=2477" },
        { ...pos, id: "lookup:wellage:1943" },
        { id: "lookup:drmelaxin:2685", brand: "닥터멜락신",
          name: "닥터멜락신 배스트셀러 22 아이팔트 레티놀 아이백 크림", category: "moisturizer",
          officialUrl: "https://melaxin.com/product/detail.html?product_no=2685" },
        pos,
      ],
    }));
    execFileSync(process.execPath, ["scripts/publish-brand-search-snapshot.mjs", input, output]);
    const result = JSON.parse(await readFile(output, "utf8"));
    assert.deepEqual(result.products.filter(row => ids.includes(row.id)), saved);
    assert.ok(result.products.some(row => row.id === pos.id));
    assert.ok(!result.products.some(row => ["lookup:aromatica:2477", "lookup:wellage:1943", "lookup:drmelaxin:2685"].includes(row.id)));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
