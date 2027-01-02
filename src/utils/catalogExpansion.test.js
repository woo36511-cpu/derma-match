import coupangLinks from "../data/productCoupangLinks.json";
import additions from "../data/catalogExpansion.json";
import { products } from "../data/products";
import { cosmeticProductProfiles } from "../data/cosmeticAddOns";
import { getProductEvidenceStatus } from "./productEvidence";
import archive from "../data/formulaRecheckArchive.json";
import activeFormulas from "../data/verifiedRoutineFormulas.json";
import { readCurrentRoutine, writeCurrentRoutine, buildRoutineSurveyContext } from "./currentRoutineReview";
import { getRankedProductCandidates } from "./routineRecommendation";
import { hasExfoliatingActive } from "./productCatalog";
import { getProductPurchaseLink } from "./productPurchaseLink";
import { getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";

test.each([
  ["lookup:iope:65", "40ml"],
  ["lookup:mixsoon:615", undefined],
  ["lookup:innisfree:103679", "4g"],
])("out-of-scope %s remains resolvable by ID and is excluded from facial search", (id, volume) => {
  const saved = getRoutineLookupProduct(id);
  expect(saved).toMatchObject({ id });
  expect(saved.volume).toBe(volume);
  expect(searchRoutineProducts(saved.name).matches.map(product => product.id)).not.toContain(id);
  expect(getProductEvidenceStatus(saved).eligible).toBe(false);
});

test("the Make Prem 210 mL cleanser remains searchable without a hydration fit score or recommendation", () => {
  const product = products.find(row => row.id === 30);
  expect(product.hydrationLevel).toBeUndefined();
  expect(getProductEvidenceStatus(product)).toMatchObject({ formulaVerified: true, eligible: false });
  expect(searchRoutineProducts(`${product.name} 210ml`).matches.map(row => [row.id, row.volume])).toEqual([[30, "210ml"]]);
  expect(getRankedProductCandidates("cleansing_oil", 5, { mainConcern: "oiliness" }).map(row => row.id)).not.toContain(30);
});

test.each([24, 76, 97, 119])("rechecked product %i keeps its search ID and stays out of new recommendations", id => {
  const product = products.find(row => row.id === id);
  expect(product.hydrationLevel).toBeUndefined();
  expect(getProductEvidenceStatus(product)).toMatchObject({ formulaVerified: true, eligible: false });
  expect(searchRoutineProducts(`${product.name} ${product.volume}`).matches).toContainEqual(
    expect.objectContaining({ id, volume: product.volume, formulaVerified: true }),
  );
  for (let level = 1; level <= 10; level++) {
    expect(getRankedProductCandidates(product.category, level, {}).map(row => row.id)).not.toContain(id);
  }
});

test("the exact VT 1313 sun pact keeps its lookup ID and source without entering serum or recommendations", () => {
  const id = "lookup:vt:1313";
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, category: "sunscreen", volume: "10g", listingOnly: true, formulaVerified: false });
  const source = new URL(product.officialUrl);
  expect(source.hostname).toBe("www.vt-cosmetics.com");
  expect(source.searchParams.get("product_no") ?? source.pathname.match(/\/(\d+)\/$/u)?.[1]).toBe("1313");
  expect(searchRoutineProducts(product.name, 20, false, ["sunscreen"]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, ["serum"]).matches).not.toContain(product);
  expect(getProductEvidenceStatus(product).eligible).toBe(false);
  expect(getRankedProductCandidates("sunscreen", 20).map(row => row.id)).not.toContain(id);
});

test("the existing Etude 50 mL sunscreen retains its verified protection without unverified care scores", () => {
  const product = products.find(row => row.id === 141);
  expect(product.sunProtection).toEqual({ spf: "50+", pa: "++++" });
  expect(product.hydrationLevel).toBeUndefined();
  expect(product.careProfile.hydrationSupport).toBe(0);
  expect(product.careProfile.soothingSupport).toBe(0);
  expect(getRoutineLookupProduct("lookup:etude:31593")).toMatchObject({ id: 141, volume: "50ml", formulaVerified: true });
  expect(getRankedProductCandidates("sunscreen", 5).map(row => row.id)).toContain(141);
  expect(getRankedProductCandidates("sunscreen", 5, { isSensitive: true }).map(row => row.id)).not.toContain(141);
});

test("the domestic Physiogel cream remains a dry-skin moisturizer without a sensitive-skin recommendation", () => {
  const cream = products.find(product => product.id === 3);
  expect(getProductEvidenceStatus(cream)).toMatchObject({ formulaVerified: true, eligible: true });
  expect(cream.fullIngredients).toHaveLength(13);
  expect(cream.careProfile.soothingSupport).toBe(0);
  expect(searchRoutineProducts("피지오겔 DMT 데일리 모이스쳐 테라피 페이셜 크림 150ml").matches.map(row => row.id)).toEqual([3]);
  expect(getRankedProductCandidates("cream", 3, { mainConcern: "dryness" }).map(row => row.id)).toContain(3);
  expect(getRankedProductCandidates("cream", 3, { mainConcern: "dryness", isSensitive: true }).map(row => row.id)).not.toContain(3);
});

test("Aestura 80ml remains a dry-skin moisturizer with conservative eligibility", () => {
  const cream = products.find(product => product.id === 7);
  expect(getProductEvidenceStatus(cream)).toMatchObject({ formulaVerified: true, eligible: true });
  expect(cream.careProfile.soothingSupport).toBe(0);
  expect(cream.clinicalEvidence.studies[0]).toMatchObject({ sampleSize: 32 });
  expect(getRankedProductCandidates("cream", 3, { mainConcern: "dryness" }).map(row => row.id)).toContain(7);
  expect(getRankedProductCandidates("cream", 3, { mainConcern: "dryness", isSensitive: true }).map(row => row.id)).not.toContain(7);
});

test("expanded catalog has stable unique identities, actual full ingredients, photos and source-specific sales links", () => {
  expect(additions.filter(p => p.id <= 81).map(p => p.id)).toEqual(Array.from({ length: 30 }, (_, i) => i + 52));
  expect(new Set(products.map(p => p.id)).size).toBe(products.length);
  for (const p of additions.filter(p => p.id <= 81)) {
    expect(getProductEvidenceStatus(p)).toMatchObject({
      formulaVerified: p.id !== 58,
      eligible: ![53, 54, 55, 56, 57, 58, 59, 70, 71, 76, 79].includes(p.id),
    });
    expect(p.fullIngredients.length).toBeGreaterThan(10);
    expect(p.evidence.sources.some(s => s.sourceType.startsWith("official_domestic") && s.url.startsWith("https://"))).toBe(true);
    for (const ingredient of p.ingredients) expect(p.fullIngredients.some(full => full.toLowerCase().includes(ingredient.toLowerCase()))).toBe(true);
    expect(p.image).toBe(`/products/catalog-${p.id}.webp`);
    expect(p.imageSource.url).toMatch(/^https:\/\//);
    expect(p.price).toBeNull();
    expect(p.evidence.priceVerified).toBe(false);
    expect(p.purchaseSource.liveStockVerified).toBe(false);
    const ordinary = getProductPurchaseLink(p, {});
    const verifiedSingle = {
      54: "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=48589",
      64: "https://isntree.com/product/%EC%B4%88%EC%A0%80%EB%B6%84%EC%9E%90-%ED%9E%88%EC%95%84%EB%A3%A8%EB%A1%A0%EC%82%B0-%ED%86%A0%EB%84%88-300ml/56/",
    }[p.id];
    const usesCoupang = !verifiedSingle && (coupangLinks[p.id] || p.marketplaceListing?.productName === p.name || p.link.includes("coupang.com"));
    const url = new URL(ordinary.url);
    const productName = expect.stringContaining(p.name);
    const actual = usesCoupang ? { path: url.pathname, query: url.searchParams.get("q") } : { url: ordinary.url };
    const expected = usesCoupang ? { path: "/np/search", query: productName } : { url: verifiedSingle ?? p.officialUrl ?? p.link };
    expect(actual).toEqual(expected);
    expect(ordinary.affiliate).toBe(false);
  }
  for (const p of additions.filter(row => row.id <= 81 && row.catalogAudit.status === "reviewed"))
    expect(p.catalogAudit.careProfileNote).toContain("내부 평가");
});

test("updated domestic formulas fill sparse routine pools without inserting targeted serums into basic care", () => {
  const context = { mainConcern: "none", basicOnly: true, isSensitive: true };
  const ids = (category, level) => getRankedProductCandidates(category, level, context).map(p => p.id);
  expect(ids("serum", 7)).toEqual(expect.arrayContaining([2, 25]));
  expect(ids("cleanser", 7)).toContain(77);
  expect(ids("cream", 7)).toContain(78);
  expect(ids("toner", 3)).toEqual(expect.arrayContaining([15, 44]));
  for (let level = 1; level <= 10; level++) for (const id of [76, 79, 80, 81])
    expect(ids("serum", level)).not.toContain(id);
  for (const [id, ppm] of [[2, 1000], [44, 200]]) {
    const product = products.find(p => p.id === id);
    expect(product.disclosedConcentrations).toContainEqual(expect.objectContaining({ name: "하이드롤라이즈드하이알루로닉애씨드", concentration: ppm, unit: "ppm" }));
    expect(product.clinicalEvidence.studyFormulaMatchVerified).toBe(false);
  }
});

test("current formulas never inherit older advertised percentages or ingredients", () => {
  const onion=products.find(p=>p.id===69), soy=products.find(p=>p.id===63), barrier=products.find(p=>p.id===73);
  expect(onion.fullIngredients[0]).toBe("정제수");
  expect(onion.disclosedConcentrations).toContainEqual(expect.objectContaining({ name: "양파추출물", concentration: 1000, unit: "ppm" }));
  expect(onion.activeIngredients.find(i=>i.name==="판테놀").concentrationVerified).toBe(false);
  expect(soy.disclosedConcentrations).toContainEqual(expect.objectContaining({ name: "판테놀", concentration: 2550, unit: "ppm" }));
  expect(barrier.ingredients).not.toContain("시어버터");
  expect(onion.purchaseSource.provider).toBe("official");
  expect(products.find(p=>p.id===57).fullIngredients).toContain("세라마이드엔피(104ppm)");
});

test.each([
  [4, "cleanser", "473ml", "세타필 젠틀 스킨 클렌저 473ml", "dryness"],
  [28, "cleanser", "200ml", "라로슈포제 에빠끌라 퓨리파잉 포밍 젤+M 200ml", "oiliness"],
  [39, "toner", "250ml", "라운드랩 소나무 진정 시카 토너 250ml", "texture"],
  [57, "cream", "175ml", "일리윤 세라마이드 아토 수딩 젤 175ml", "dryness"],
  [71, "toner", "350ml", "에뛰드 순정 약산성 5.5 진정 토너 350ml", "dryness"],
])("rechecked product %i remains in search with its numeric ID and loses unsupported recommendation fit", (id, category, volume, query, mainConcern) => {
  const product = products.find(row => row.id === id);
  expect(product.hydrationLevel).toBeUndefined();
  expect(product.catalogAudit.status).toBe("recheck_hold");
  expect(getProductEvidenceStatus(product)).toMatchObject({ formulaVerified: true, eligible: false });
  expect(buildRoutineSurveyContext("yes", [{ id }])[category]).toMatchObject({ band: "unknown" });
  expect(searchRoutineProducts(query).matches.map(row => [row.id, row.volume])).toEqual([[id, volume]]);
  for (let level = 1; level <= 10; level++) {
    expect(getRankedProductCandidates(category, level, { mainConcern }).map(row => row.id)).not.toContain(id);
  }
});

test("the COSRX 20 mL review resolves both saved IDs to one searchable record", () => {
  const product = products.find(row => row.id === 14);
  expect(product.hydrationLevel).toBeUndefined();
  expect(product.catalogAudit.status).toBe("recheck_hold");
  expect(getProductEvidenceStatus(product)).toMatchObject({ formulaVerified: true, eligible: false });
  expect(buildRoutineSurveyContext("yes", [{ id: 14 }]).serum.band).toBe("unknown");
  expect(searchRoutineProducts("코스알엑스 나이아신아마이드 15 세럼 20ml").matches.map(row => [row.id, row.volume]))
    .toEqual([[14, "20ml"]]);
  expect(getRoutineLookupProduct("lookup:cosrx:674")).toMatchObject({ id: 14, volume: "20ml" });
  expect(searchRoutineProducts("코스알엑스 더 나이아신아마이드 15 세럼 20ml").matches.map(row => row.id)).toEqual([14]);
  for (let level = 1; level <= 10; level++) {
    expect(getRankedProductCandidates("serum", level, { mainConcern: "oiliness" }).map(row => row.id)).not.toContain(14);
  }
});

test("Bioderma 200ml keeps the saved alias and reaction, with an active formula only when verified", () => {
  const product = products.find(row => row.id === 110);
  const lookupId="lookup:bioderma:1463", saved=getRoutineLookupProduct(lookupId);
  const active=Boolean(activeFormulas[lookupId]);
  const row=archive.products[lookupId];
  const liveState=active?{
    active,status:product?.catalogAudit.status,evidence:getProductEvidenceStatus(product),saved
  }:{
    active,archive:row,reason:row?.latestRecheck.reason,
    original:row?.versions[row.latestRecheck.previousEvidenceHash]?.previousVerified,
    product,saved,evidence:getProductEvidenceStatus(saved)
  };
  const expectedActive={
    active:true,status:"recheck_hold",evidence:expect.objectContaining({formulaVerified:true,eligible:false}),
    saved:expect.objectContaining({id:110,volume:"200ml",formulaVerified:true})
  };
  const expectedHeld={
    active:false,archive:expect.objectContaining({eligibility:"review_only",currentlyActive:false}),
    reason:"full_formula_or_identity_unconfirmed",
    original:expect.objectContaining({name:saved.name,volume:"200ml",sourceUrl:saved.officialUrl}),
    product:undefined,saved:expect.objectContaining({id:110,volume:"200ml",formulaVerified:false}),
    evidence:expect.objectContaining({formulaVerified:false,eligible:false})
  };
  expect(liveState).toEqual(active?expectedActive:expectedHeld);
  expect(getRoutineLookupProduct(110)).toBe(saved);
  const storage={value:null,getItem(){return this.value;},setItem(_,v){this.value=v;}};
  writeCurrentRoutine(storage,"fixture",[{id:110,reaction:"comfortable"}]);
  expect(readCurrentRoutine(storage,"fixture")).toEqual([{id:110,reaction:"comfortable"}]);
  expect(getRankedProductCandidates("cleanser", 5).map(row => row.id)).not.toContain(110);
});

test("the official Illiyoon lookup resolves to ID 57 with the disclosed ceramide concentration", () => {
  const product = products.find(row => row.id === 57);
  expect(getRoutineLookupProduct("lookup:illiyoon:165")).toMatchObject({ id: 57, volume: "175ml", formulaVerified: true });
  expect(product.disclosedConcentrations).toContainEqual(expect.objectContaining({ name: "세라마이드엔피", concentration: 104, unit: "ppm" }));
});

test("specialized and botanical-oil candidates respect basic and sensitivity gates", () => {
  const pha=products.find(p=>p.id===54);
  expect(hasExfoliatingActive(pha)).toBe(true);
  for(let level=1;level<=10;level++) {
    for(const category of ["cleanser","toner","serum","cream"]) {
      const ids=getRankedProductCandidates(category,level,{basicOnly:true,isSensitive:true}).map(p=>p.id);
      expect(ids).not.toContain(54);
      expect(ids).not.toContain(59);
      expect(ids).not.toContain(61);
      expect(ids).not.toContain(69);
    }
  }
  expect(cosmeticProductProfiles[69].families).toContain("niacinamide");
  expect(cosmeticProductProfiles[69].goals).toEqual(["tone"]);
});

test("AESTURA 200 g cleanser stays searchable without an unverified moisture fit or new recommendation", () => {
  const product = products.find(row => row.id === 54);
  expect(product).toMatchObject({ hydrationLevel: null, isAvailable: true });
  expect(getProductEvidenceStatus(product)).toMatchObject({ eligible: false, formulaVerified: true });
  expect(getRoutineLookupProduct(54)).toMatchObject({ id: 54, volume: "200g", formulaVerified: true });
  const oilySkinContext = { mainConcern: "oiliness", observedSkin: { observedOil: "whole" } };
  for (let level = 1; level <= 10; level++) {
    expect(getRankedProductCandidates("cleanser", level, oilySkinContext).map(row => row.id)).not.toContain(54);
  }
});

test.each([
  [55, "cleanser", "200g", "에스트라 아토베리어365 클렌징폼 200g"],
  [6, "serum", "80ml", "이니스프리 그린티 히알루론산 수분 세럼 80ml"],
  [56, "cleanser", "150ml", "에스트라 아토베리어365 젠틀 포밍클렌저 150ml"],
  [38, "toner", "200ml", "이즈앤트리 그린티 프레쉬 토너 200ml"],
])("held product %i retains its verified formula and search identity", (id, category, volume, query) => {
  const product = products.find(row => row.id === id);
  expect(product).toMatchObject({ hydrationLevel: null, isAvailable: true });
  expect(getProductEvidenceStatus(product)).toMatchObject({ eligible: false, formulaVerified: true });
  expect(buildRoutineSurveyContext("yes", [{ id }])[category]).toMatchObject({ band: "unknown" });
  expect(searchRoutineProducts(query).matches).toEqual(expect.arrayContaining([
    expect.objectContaining({ id, volume, formulaVerified: true }),
  ]));
  for (let level = 1; level <= 10; level++) {
    expect(getRankedProductCandidates(category, level, { mainConcern: "dryness" }).map(row => row.id)).not.toContain(id);
  }
});

test("the full official 1025 toner name finds the existing 200 mL record", () => {
  expect(searchRoutineProducts("라운드랩 1025 독도 토너 200ml").matches.map(row => row.id)).toEqual([1]);
});

test.each([
  [59, "cleanser", "150ml", "라운드랩 1025 독도 클렌저 150ml", true],
  [21, "toner", "60매", "스킨푸드 캐롯 카로틴 카밍 워터 패드 60매", true],
  [58, "cream", "500ml", "일리윤 세라마이드 아토 집중 크림 500ml", false],
  [70, "cleanser", "150ml", "에뛰드 순정 약산성 6.5 휩 클렌저 150ml", true],
])("rechecked product %i remains searchable while recommendation fit is on hold", (id, category, volume, query, formulaVerified) => {
  const product = products.find(row => row.id === id);
  expect(getProductEvidenceStatus(product)).toMatchObject({ formulaVerified, eligible: false });
  expect(searchRoutineProducts(query).matches).toContainEqual(expect.objectContaining({ id, volume }));
  for (const level of [2, 5, 8]) expect(getRankedProductCandidates(category, level).map(row => row.id)).not.toContain(id);
});

test("ISNTREE toner uses the currently displayed green tea extract concentration", () => {
  const product = products.find(row => row.id === 38);
  expect(product.fullIngredients).toContain("녹차추출물(2400ppm)");
  expect(product.activeIngredients).toContainEqual(expect.objectContaining({
    name: "녹차추출물", concentration: 2400, unit: "ppm",
  }));
});


test("MEDIHEAL 40 mL remains searchable but its older formula is held out of recommendations", () => {
  const p = products.find(p => p.id === 82);
  expect(getProductEvidenceStatus(p)).toMatchObject({ eligible: false, formulaVerified: false });
  expect(getRoutineLookupProduct("lookup:mediheal:955")).toMatchObject({ id: 82, volume: "40ml", formulaVerified: false });
  expect(p.fullIngredients).toHaveLength(40);
  expect(p.disclosedConcentrations).toHaveLength(6);
  expect(p.sensitivitySafe).toBe(false);
  expect(p.recommendationScope).toBe("addon_only");
  expect(cosmeticProductProfiles[82].goals).toEqual(["support"]);
  expect(getRankedProductCandidates("serum", 5, { basicOnly: true }).map(row => row.id)).not.toContain(82);
});
