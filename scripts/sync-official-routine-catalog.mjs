import { boundedInt, createCrawlGate, createCatalogCheckpoint } from "./catalog-resilience.mjs";
import { loadCatalogStores } from "./official-brand-directory.mjs";
import isFragranceProduct from "../src/utils/isFragranceProduct.js";
import getAdultFacialScopeIssue from "../src/utils/getAdultFacialScopeIssue.js";
import { employeeOffer } from "./search-audience.mjs";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import parse5 from "parse5";

const exec = promisify(execFile);
const cafe = (brand, alias, domain, paths = []) => ({ brand, alias, domain, type: "cafe", paths: [["site", "/sitemap.xml"], ["home", "/"], ...paths] });
const godo = (brand, alias, domain) => ({ brand, alias, domain, type: "godo", paths: [1, 2, 3, 4].map(n => [`list${n}`, `/goods/goods_search.php?page=${n}&pageNum=60`]) });
const clubClio = (brand, alias, id) => ({ brand, alias, domain: "clubclio.co.kr", type: "clubclio",
  paths: [["121072", `/shop/brandsList/121072000000000/brand/${id}`]] });

export const stores = {
  drjart: { brand: "닥터자르트", alias: "Dr.Jart+", domain: "www.drjart.co.kr", type: "drjart",
    paths: [["serum", "/serum"]] },
  kiehls: { brand: "키엘", alias: "Kiehl's", domain: "www.kiehls.co.kr", type: "kiehls",
    paths: [["cream", "/kr/view-all-skincare/cream"], ["ultrafacial", "/kr/face-collection/face-ultra-facial"]] },
  isoi: { brand: "아이소이", alias: "ISOI", domain: "www.isoi.co.kr", type: "isoi",
    paths: [["list", "/product/goods_list?ct=118"]] },
  centellian24: { brand: "센텔리안24", alias: "Centellian24", domain: "www.edkshop.com", type: "cafe",
    paths: [["list", "/product/list.html?cate_no=132&sort_method=1"]] },
  zeroid: { brand: "제로이드", alias: "ZEROID", domain: "www.zeroid.co.kr", type: "zeroid",
    paths: [309, 311, 313].map(category => [String(category), `/web/product/product_list.asp?cate=${category}`]) },
  tonymoly: { brand: "토니모리", alias: "TONYMOLY", domain: "tonymoly.com", type: "tonymoly",
    paths: [["new", "/new/shop_new_arrival_main.do"],
      ["online", "/ctgr/category_product_list.do?i_sCategorycd1=6&i_sCategorycd2=&i_sCategorycd3=&i_sCategorynm1=%EC%98%A8%EB%9D%BC%EC%9D%B8+%EC%A0%84%EC%9A%A9&i_sCategorynm2=%EC%A0%84%EC%B2%B4&i_sCategorynm3=%EC%A0%84%EC%B2%B4"]] },
  labcle: { brand: "랩클", alias: "LABCLE", domain: "thelabcle.com", type: "cafe",
    paths: [["list", "/product/search.html?keyword=%EB%9E%A9%ED%81%B4"]] },
  heimish: { brand: "헤이미쉬", alias: "heimish", domain: "eheimish.com", type: "cafe",
    paths: [["skin", "/category/skin-care/23/"], ["clean", "/category/cleansing/25/"]] },
  klavuu: { brand: "클라뷰", alias: "KLAVUU", domain: "www.klavuu.com", type: "cafe",
    paths: [1, 2, 3, 4].map(page => [`skin${page}`, `/product/list.html?cate_no=471&page=${page}`]) },
  tyf: { brand: "땡큐파머", alias: "THANK YOU FARMER", domain: "tyfmall.co.kr", type: "cafe",
    paths: [["list1", "/product/list.html?cate_no=72&page=1"]] },
  huxley: { brand: "헉슬리", alias: "Huxley", domain: "huxley.co.kr", type: "cafe",
    paths: [1, 2, 3].map(page => [`skin${page}`, `/product/list.html?cate_no=73&page=${page}`]) },
  somebymi: { brand: "썸바이미", alias: "SOME BY MI", domain: "www.somebymi.co.kr", type: "cafe",
    paths: [1, 2, 3].map(page => [`list${page}`, `/product/list.html?cate_no=383&page=${page}`]) },
  ninewishes: { brand: "나인위시스", alias: "9wishes", domain: "www.9wishes.shop", type: "cafe",
    paths: [1, 2, 3].map(page => [`list${page}`, `/product/list.html?cate_no=96&page=${page}`]) },
  kaine: { brand: "카이네", alias: "KAINE", domain: "kaine.co.kr", type: "cafe",
    paths: [1, 2].map(page => [`list${page}`, `/category/all/23/?page=${page}`]) },
  urang: { brand: "유랑", alias: "URANG", domain: "www.urangnatural.com", type: "cafe",
    paths: [1, 2, 3, 4].map(page => [`list${page}`, `/category/%EC%A0%84%EC%A0%9C%ED%92%88/127/?page=${page}`]) },
  bonamedusa: { brand: "보나메두사", alias: "BONA MEDUSA", domain: "www.bonamedusa.com", type: "cafe",
    paths: [4, 12, 39, 93].map(category => [String(category), `/product/list.html?cate_no=${category}`]) },
  miguhara: { brand: "미구하라", alias: "MIGUHARA", domain: "www.miguhara.com", type: "cafe",
    paths: [175, 176, 177, 178, 179, 180, 182].map(category => [String(category), `/product/list.html?cate_no=${category}`]) },
  sidmool: { brand: "시드물", alias: "SIDMOOL", domain: "www.sidmool.com", type: "makeshop",
    paths: [
      ...["005", "006", "009", "010", "012"].map(category =>
        [category, `/shop/shopbrand.html?type=N&xcode=017&mcode=${category}&viewtype=gallery`]),
      ...["007", "008", "009", "010", "011", "012", "013", "017", "018", "020", "024"].map(category =>
        [`main${category}`, `/shop/shopbrand.html?type=N&xcode=019&mcode=${category}&viewtype=gallery`]),
      ...[["007", 2], ["010", 2], ["011", 2], ["013", 2], ["013", 3], ["018", 2]].map(([category, page]) =>
        [`main${category}-${page}`, `/shop/shopbrand.html?type=Y&xcode=019&mcode=${category}&sort=&page=${page}`]),
    ] },
  nacific: { brand: "네시픽", alias: "NACIFIC", domain: "nacific.com", type: "cafe",
    paths: [...[1, 2].map(page => [`list${page}`, `/category/%241/98/?page=${page}`]),
      ...[345, 346, 347, 348].map(category => [String(category), `/product/list.html?cate_no=${category}`])] },
  blab: { brand: "비랩", alias: "B.LAB", domain: "www.b-labskincare.com", type: "cafe",
    paths: [["list", "/category/cleanser/163/"], ["skincare", "/category/skin-care/168/"]] },
  banila: { brand: "바닐라코", alias: "BANILA CO", domain: "www.banila.com", type: "cafe",
    paths: [...[1, 2, 3, 4].map(page => [`list${page}`, `/product/list.html?cate_no=214&page=${page}`]),
      ["204", "/product/list.html?cate_no=204"], ["220", "/product/list.html?cate_no=220"]] },
  ceraveus: { brand: "세라비", alias: "CeraVe", domain: "www.cerave.com", type: "cerave", sourceMarket: "US",
    paths: [["facial", "/skincare/cleansers/facial-cleansers"], ["all", "/skincare/cleansers"],
      ["cream", "/skincare/cleansers/cream-facial-cleansers"], ["foam", "/skincare/cleansers/foaming-facial-cleansers"]] },
  larocheposayus: { brand: "라로슈포제", alias: "La Roche-Posay", domain: "www.laroche-posay.us", type: "larocheposay", sourceMarket: "US",
    paths: [["facial", "/our-products/face/face-wash"]] },
  onedaysyou: { brand: "원데이즈유", alias: "One-day's You", domain: "onedaysyou.com", type: "cafe",
    paths: [161, 162, 163, 164, 166, 167].map(category => [String(category), `/product/list.html?cate_no=${category}`]) },
  ongredients: { brand: "온그리디언츠", alias: "Ongredients", domain: "www.ongredients.co.kr", type: "cafe",
    paths: [49, 58, 62, 91, 111].map(category => [String(category), `/product/list.html?cate_no=${category}`]) },
  biodance: { brand: "바이오던스", alias: "Biodance", domain: "www.biodance.co.kr", type: "cafe",
    paths: [1, 2, 3, 4, 5, 6].map(page => [`list${page}`, `/product/list.html?cate_no=28&page=${page}`]) },
  pcalm: { brand: "피캄", alias: "P.CALM", domain: "pcalm.co.kr", type: "cafe",
    paths: [["list1", "/product/list.html?cate_no=78&page=1"], ["home", "/"]] },
  snature: { brand: "에스네이처", alias: "S.NATURE", domain: "www.snature.co.kr", type: "cafe",
    paths: [1, 2].map(page => [`list${page}`, `/product/list.html?cate_no=87&page=${page}`]) },
  lagom: { brand: "라곰", alias: "LAGOM", domain: "lagom.kr", type: "cafe",
    paths: [1, 2, 3, 4].map(page => [`list${page}`, `/product/list.html?cate_no=48&page=${page}`]) },
  drceuracle: { brand: "닥터슈라클", alias: "Dr.Ceuracle", domain: "www.lghmall.co.kr", type: "godo",
    paths: ["001", "002", "003", "004", "006"].map(category =>
      [category, `/goods/goods_list.php?cateCd=013001${category}&pageNum=60`]) },
  bonajour: { brand: "보나쥬르", alias: "BONAJOUR", domain: "www.bonajour.com", type: "cafe",
    paths: [1, 2, 3, 4, 5].map(page => [`list${page}`, `/product/list.html?cate_no=331&page=${page}`]) },
  needly: cafe("니들리", "NEEDLY", "needly.co.kr", [1, 2].map(page => [`list${page}`, `/product/list.html?cate_no=55&page=${page}`])),
  wellage: cafe("웰라쥬", "WELLAGE", "www.wellage.co.kr", [["list1", "/product/list.html?cate_no=427&page=1"]]),
  vt: cafe("브이티", "VT Cosmetics", "www.vt-cosmetics.com", [72, 119, 218, 326].map(category => [`list${category}`, `/product/list.html?cate_no=${category}`])),
  primera: cafe("프리메라", "primera", "prmrbeauty.com", [1, 2, 3].map(page => [`list${page}`, `/product/list.html?cate_no=42&page=${page}`])),
  jumiso: { brand: "주미소", alias: "JUMISO", domain: "jumiso.co.kr", type: "cafe",
    paths: [["home", "/"], ["list", "/product/list.html?cate_no=24"], ["list2", "/product/list.html?cate_no=24&page=2"]] },
  medipeel: cafe("메디필", "MEDI-PEEL", "www.medipeel.co.kr",
    [1, 2, 3, 4, 5].map(page => [`list${page}`, `/product/list.html?cate_no=795&page=${page}`])),
  dewytree: cafe("듀이트리", "DEWYTREE", "www.dewytree.com", [["list", "/category/product/64/"]]),
  skinnlab: cafe("스킨앤랩", "SKIN&LAB", "www.skinnlab.com", [
    ...[1, 2, 3].map(page => [`all${page}`, `/product/list.html?cate_no=72&page=${page}`]),
    ["toner-serum", "/product/list.html?cate_no=46"],
    ["cream", "/product/list.html?cate_no=47"],
    ["cleansing", "/product/list.html?cate_no=44"],
  ]),
  pyunkangyul: cafe("편강율", "Pyunkang Yul", "pyunkangyul.com",
    [227, 231, 186].map(category => [`list${category}`, `/product/list_thumb.html?cate_no=${category}`])),
  skinfood: { brand: "스킨푸드", alias: "SKINFOOD", domain: "www.theskinfood.com", type: "makeshop", encoding: "utf-8",
    paths: [1, 2, 3, 4, 5, 6, 7, 8].map(page => [`list${page}`, `/shop/shopbrand.html?type=Y&xcode=060&mcode=001&sort=regdate&page=${page}`]) },
  jmsolution: { brand: "제이엠솔루션", alias: "JMsolution", domain: "jmsolution.com", type: "cafe",
    paths: [1, 2, 3, 4].map(page => [`list${page}`, `/product/list.html?cate_no=649&page=${page}`]) },
  dalba: { brand: "달바", alias: "d'Alba", domain: "www.dalba.co.kr", type: "godo",
    paths: ["001010", "001021", "001002", "001003", "001005", "001006"]
      .map(category => [category, `/goods/goods_list.php?cateCd=${category}&pageNum=60`]) },
  aromatica: cafe("아로마티카", "AROMATICA", "www.aromatica.co.kr", [["skin", "/category/%EC%8A%A4%ED%82%A8/858/"]]),
  tiam: cafe("티암", "TIA'M", "tiam.co.kr", [["shop", "/category/shop/24/"]]),
  skinrxlab: cafe("스킨알엑스랩", "SKINRx LAB", "skinrxlab.com", [["list", "/product/list.html?cate_no=23"]]),
  tocobo: cafe("토코보", "TOCOBO", "tocobo.co.kr", [24, 43, 61, 64].map(cate => [`list${cate}`, `/product/list.html?cate_no=${cate}`])),
  beautyofjoseon: cafe("조선미녀", "Beauty of Joseon", "beautyofjoseon.co.kr",
    [...[["all", 118], ["cleanser", 120], ["toner", 121], ["serum", 122], ["cream", 123], ["sun", 124]]
      .map(([section, category]) => [section, `/product/list.html?cate_no=${category}`]),
      ...[1, 2, 3].map(page => [`skin${page}`, `/product/list.html?cate_no=71&page=${page}`])]),
  mixsoon: cafe("믹순", "mixsoon", "mixsoon.co.kr"),
  mediheal: cafe("메디힐", "MEDIHEAL", "www.medihealshop.com", [["skin", "/product/list.html?cate_no=97"], ["new", "/product/list.html?cate_no=92"]]),
  roundlab: cafe("라운드랩", "Round Lab", "roundlab.co.kr"),
  cosrx: cafe("코스알엑스", "COSRX", "www.cosrx.co.kr"),
  anua: cafe("아누아", "Anua", "anua.kr", [["list", "/product/list.html?cate_no=83"],
    ...[["search", "세럼"], ["toners", "토너"], ["creams", "크림"], ["washes", "클렌징"], ["sunscreen", "선크림"]]
      .map(([key, keyword]) => [key, `/product/search.html?keyword=${encodeURIComponent(keyword)}`])]),
  skin1004: cafe("스킨1004", "SKIN1004", "www.skin1004korea.com", [["list", "/product/list.html?cate_no=13"]]),
  manyo: godo("마녀공장", "ma:nyo", "www.manyo.co.kr"),
  torriden: godo("토리든", "Torriden", "torriden.com"),
  isntree: cafe("이즈앤트리", "Isntree", "isntree.com", [["list", "/product/list.html?cate_no=42"]]),
  illiyoon: cafe("일리윤", "Illiyoon", "www.illiyoon.com"),
  celimax: cafe("셀리맥스", "celimax", "celimax.co.kr"),
  cellfusionc: cafe("셀퓨전씨", "Cell Fusion C", "cellfusionc.co.kr"),
  rovectin: cafe("로벡틴", "Rovectin", "rovectin.co.kr"),
  numbuzin: cafe("넘버즈인", "numbuzin", "numbuzin.com"),
  medicube: cafe("메디큐브", "medicube", "themedicube.co.kr"),
  abib: cafe("아비브", "Abib", "abib.com",
    [["all", 83], ["skin", 261], ["toner", 75], ["serum", 95], ["cream", 94], ["sun", 80], ["cleanser", 77]]
      .map(([key, category]) => [key, `/product/list.html?cate_no=${category}`])),
  benton: cafe("벤튼", "Benton", "bentoncosmetic.com"),
  beplain: { brand: "비플레인", alias: "beplain", domain: "beplain.co.kr", type: "makeshop", paths: [["home", "/"], ["list", "/shop/shopbrand.html?xcode=016&type=Y"]] },
  innisfree: { brand: "이니스프리", alias: "innisfree", domain: "www.innisfree.com", type: "innisfree",
    paths: [["list", "/kr/ko/dp/product-list/skincare?tp=1&pageNo=1"],
      ...[["skin2", "skincare", 2], ["skin3", "skincare", 3], ["sun", "suncare", 1], ["wash", "cleansing", 1]]
        .map(([key, section, page]) => [key, `/kr/ko/dp/product-list/${section}?tp=1&pageNo=${page}`])] },
  aestura: { brand: "에스트라", alias: "Aestura", domain: "www.aestura.com", type: "aestura", paths: [["list", "/web/product/list.do"]] },
  blancdoux: cafe("더랩바이블랑두", "the lab by blanc doux", "blancdoux.com", [["list", "/product/list.html?cate_no=4"]]),
  neogen: cafe("네오젠", "NEOGEN", "www.neogenlab.co.kr"),
  drdifferent: cafe("닥터디퍼런트", "Dr.Different", "drdifferent.com"),
  neutrogena: { brand: "뉴트로지나", alias: "Neutrogena", domain: "www.neutrogena.co.kr", type: "neutrogena",
    paths: [["list", "/products"]] },
  goodal: clubClio("구달", "goodal", 3),
  dermatory: clubClio("더마토리", "Dermatory", 5),
  faceshop: { brand: "더페이스샵", alias: "THE FACE SHOP", domain: "www.thefaceshop.com", type: "faceshop", paths: [["list77", "/mall/product/category.jsp?cate_seq=77"]] },
  kioskin: { brand: "키오스킨", alias: "KIOSKIN", domain: "kioskin.co.kr", type: "cafe",
    paths: [["list1", "/product/list.html?cate_no=70&page=1"]] },
  avene: { brand: "아벤느", alias: "Avène Avene", domain: "www.eau-thermale-avene.co.kr", type: "avene",
    paths: [["list", "/ongajog/peiseu-keeo/mingamhan-pibureul-wihan-seukinkeeo"],
      ...["keulrenjeo", "keurim", "sereom", "meikeueob-rimubeo"].map(key => [key, `/ongajog/peiseu-keeo/${key}`]),
      ["sun", "/ongajog/seonkeeo"], ["hydrance", "/jepum-rain/ideurangseu"], ["mist", "/jepum-rain/abenneu-o-ddereumal"]] },
  physiogel: { brand: "피지오겔", alias: "Physiogel", domain: "www.physiogel.co.kr", type: "cafe",
    paths: [26, 27].flatMap(category => [1, 2, 3].map(page => [`list${category}-${page}`, `/product/list.html?cate_no=${category}&page=${page}`])) },
  bioderma: { brand: "바이오더마", alias: "BIODERMA", domain: "naosmall.kr", type: "cafe",
    paths: [["sensibio", "/product/list.html?cate_no=122"], ["sun", "/product/list.html?cate_no=104"],
      ...Array.from({ length: 7 }, (_, i) => [`list${i + 1}`, `/product/list.html?cate_no=121&page=${i + 1}`])] },
  bioturm: { brand: "비오투름", alias: "BIOTURM 비오텀", domain: "www.bioturm.co.kr", type: "cafe",
    paths: [["best", "/category/best-seller/115/"], ["list", "/product/list.html?cate_no=116"]] },
  easydew: { brand: "이지듀", alias: "Easydew", domain: "www.easydew.co.kr", type: "cafe",
    paths: [69, 70, 71, 203, 210].map(category => [`list${category}`, `/product/list.html?cate_no=${category}`]) },
  droracle: { brand: "닥터오라클", alias: "Dr.Oracle", domain: "www.droracle.co.kr", type: "cafe",
    paths: [1, 2, 3, 4, 5, 6].map(page => [`list${page}`, `/product/list.html?cate_no=361&page=${page}`]) },
  dermora: { brand: "더모라", alias: "DERMORA", domain: "www.dermora.co.kr", type: "cafe",
    paths: [["home", "/"], ["list", "/product/list.html?cate_no=29"]] },
  thera: { brand: "더라", alias: "THE RA", domain: "www.thera.co.kr", type: "imweb",
    paths: [["home", "/"]] },
  sonatural: { brand: "쏘내추럴", alias: "SO NATURAL", domain: "www.sonatural.co.kr", type: "makeshop",
    paths: ["001", "002", "004", "015", "005", "007"].map(category => [`list${category}`, `/shop/shopbrand.html?xcode=015&type=N&mcode=${category}`]) },
  yadah: { brand: "야다", alias: "YADAH", domain: "www.yadah.co.kr", type: "cafe",
    paths: [1, 2, 3, 4].map(page => [`list${page}`, `/product/list.html?cate_no=100&page=${page}`]) },
  paparecipe: { brand: "파파레서피", alias: "Papa Recipe", domain: "www.paparecipe.com", type: "cafe",
    paths: [288, 289, 297, 292, 293, 346, 295].map(category => [`list${category}`, `/product/list.html?cate_no=${category}`]) },
  etude: { brand: "에뛰드", alias: "ETUDE", domain: "www.etude.com", type: "etude",
    paths: [["list", "/product/category/skin-care/"], ["skin2", "/product/category/skin-care/page/2/"],
      ["cleanser", "/product/category/cleanser/"], ["cleanser2", "/product/category/cleanser/page/2/"]] },
  realbarrier: { brand: "리얼베리어", alias: "Real Barrier", domain: "myrealbarrier.co.kr", type: "cafe",
    paths: [42, 48, 49].map(category => [`list${category}`, `/product/list.html?cate_no=${category}&sort_method=5`]) },
  mamonde: { brand: "마몽드", alias: "Mamonde", domain: "www.mamonde.com", type: "cafe",
    paths: [28, 29, 30, 32, 33].map(category => [`list${category}`, `/product/list.html?cate_no=${category}`]) },
  aprilskin: { brand: "에이프릴스킨", alias: "APRILSKIN", domain: "www.aprilskin.com", type: "cafe",
    paths: [["skin1", "/product/list.html?cate_no=42&page=1"]] },
  onething: { brand: "원씽", alias: "ONE THING", domain: "www.onething.kr", type: "cafe",
    paths: [["home", "/"], ["type", "/category/category/43/"], ["ingredient", "/category/ingredient/44/"]] },
  banobagi: { brand: "바노바기", alias: "BANOBAGI", domain: "www.banobagicosmetic.com", type: "cafe",
    paths: [95, 96, 97, 98, 99].map(category => [`list${category}`, `/product/list.html?cate_no=${category}`]) },
  frankly: { brand: "프랭클리", alias: "FRANKLY", domain: "www.frankly.co.kr", type: "cafe",
    paths: [1, 2].map(page => [`list${page}`, `/category/%EC%A0%84-%EC%A0%9C%ED%92%88/23/?page=${page}`]) },
  klairs: { brand: "클레어스", alias: "Dear, Klairs", domain: "www.klairs.co.kr", type: "cafe",
    paths: [["home", "/"], ...[25, 43, 26, 44, 27].map(category => [`list${category}`, `/product/list.html?cate_no=${category}`])] },
  sioris: cafe("시오리스", "SIORIS", "sioris.co.kr"),
  tirtir: cafe("티르티르", "TIRTIR", "tirtir.co.kr"),
  hanyul: cafe("한율", "HANYUL", "www.hanyul.com"),
  imfrom: cafe("아임프롬", "I'm From", "www.imfrom.co.kr",
    [1, 2, 3].map(page => [`list${page}`, `/product/list.html?cate_no=166&page=${page}`])),
};

const skip = /세트|증정|기획|사은품|\d\s*개\s*묶음|(?:묶음|샘플|리필|공병|랜덤|체험용|테스터|키트|미니어처|미니어쳐)|\d\s*종|\d\s*[+×]\s*\d|^(?:11|12|21|22)(?=[^\d])|(?:\dml\s*\+)|바디|헤어|샴푸|여성청결|탑투토|탑 투 토|립\s*(?:밤|마스크|글로스|오일|에센스|세럼)|아이\s*(?:크림|패치|세럼)|팔레트|쿠션팩트|커버\s*(?:팩트|(?:슬림\s*)?쿠션)|핸드\s*크림|메이크업베이스|(?:비비|BB)\s*크림|파운데이션|브러시|사용권|교환권|탈취제|트리트먼트|치약|향수|연고|비밀|특가|공구|공동구매|vip샵|비매품|환불무료|환불 무료|(?:사용|유통)\s*기한|선착순|첫\s*구매|(?:[2-9]|\d{2,})\s*(?:개입|팩)(?!\p{L})|구매전용|이벤트|쿠폰|얼리버드|온리딜|블프|블랙프라이데이|프로모션|아울렛|클리어런스|판매종료|판매 종료/iu;
const volumePattern = /(\d+(?:\.\d+)?)\s*(ml|g|매입|매)(?=$|[^a-zA-Z0-9])/giu;
const normalize = value => String(value ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const entryKey = (product, ignoreVolume = false) => {
  const core = String(product.name).replaceAll(volumePattern, "").trim();
  return [normalize(product.brand), product.category, normalize(core), ignoreVolume ? "" : normalize(product.volume)].join(":");
};
const hostKey = h => h.replace(/^(?:m|www)\./i, "");

function classify(name) {
  if (/선크림|선 크림|썬크림|썬 크림|[선썬]\s*스크린|[선썬]\s*세럼|(?:^|\s)[선썬]\s*앰플|선스틱|선 스틱|선쿠션|선 쿠션|선플루이드|선로션|선젤|선 젤|선밤|선\s*미스트|모이스처 선$|유브이|uv\s*프로텍터|spf\s*\d/i.test(name)) return "sunscreen";
  if (/클렌|클랜|세안|페이셜워시|페이셜 워시|앰플 폼|약산성 폼|필링젤|필링 젤|필링패드|필링 패드/u.test(name)) return "cleanser";
  if (/수면팩|마스크|모델링팩|모델링 팩|세럼팩|세럼 팩|(?:수분|진정)팩/u.test(name)) return null;
  if (/토너|패드|미스트|스킨토너|스킨$/u.test(name)) return "toner";
  if (/(?:세럼|에센스)\s+로션|올인원\s+멀티밤/u.test(name)) return "moisturizer";
  if (/세럼|앰플|에센스|세럼오일/u.test(name)) return "serum";
  if (/크림|로션|모이스[처쳐]|에멀전|수딩젤|수딩 젤|젤크림|수딩겔/u.test(name)) return "moisturizer";
  return null;
}

function makeCandidate(storeKey, store, nameInput, url, id, image, onDiscontinued) {
  const lookupId = `lookup:${storeKey}:${id}`;
  let name = nameInput.normalize("NFKC").replace(/\s+/g, " ").trim();
  if (employeeOffer({ id: lookupId, name, officialUrl: url })) return null;
  name = normalizeOfficialListingTitle(lookupId, name);
  if (/^\[(?:단종|판매\s*종료)\]|(?:\[(?:단종|판매\s*종료)\]|\((?:단종|판매\s*종료)\)|\s(?:단종|판매\s*종료))$/u.test(name)) {
    onDiscontinued?.({ id: `lookup:${storeKey}:${id}`, officialUrl: url });
    return null;
  }
  if (storeKey === "curecode") {
    if (/[×x]\s*\d+\s*개|[2-9]\d*\s*개\s*구성/iu.test(name)) return null;
    const title = name.match(/^\[?code\s+\d+\]?\s*큐어코드\s+(.+)$/iu)?.[1];
    if (!title || /오인트먼트/u.test(title)) return null;
    name = title.split(/\s*[|ㅣᅵ]\s*|\s+l\s+/iu)[0].trim();
  }
  if (storeKey === "inyoe" && /듀오|트리오/u.test(name)) return null;
  if (storeKey === "mildlab" && (/\bb2b\b|\bmd\s*pick\b/iu.test(name) || id === "966")) return null;
  if (storeKey === "rdrd") {
    if (/크림\s*패치/u.test(name)) return null;
    if (/[×x]\s*\d+\s*개|[2-9]\d*\s*개\s*구성/iu.test(name)) return null;
    name = name.replace(/^rdrd\s+/iu, "");
  }
  if (storeKey === "drplinus") name = name.replace(/\s*\d+\s*ml\s*\/?\s*\d+\s*ml\s*$/iu, "").trim();
  if (storeKey === "labcle" && !/^랩클(?:\s|$)/u.test(name)) return null;
  if (["banobagi", "onething"].includes(storeKey) && /[2-9]\d*\s*개(?:\s|$)/u.test(name)) return null;
  if (storeKey === "kioskin" && /특가|블랑카우|쿠션|아이\s*크림|\d\s*개|\s\+\s/u.test(name)) return null;
  if (storeKey === "physiogel" && /특별구성|듀오|쿠션|\d\s*개|\s\+\s/u.test(name)) return null;
  if (storeKey === "bioderma") {
    name = name.replace(/^\[[^\]]*PICK!?\]\s*/iu, "");
    if (!/^바이오더마\s/u.test(name) || /듀오|트리오|립스틱|에이비씨덤|신생아|핸드|아이\s*크림|마스크|쿠션|\d\s*개|\s\+\s/u.test(name)) return null;
  }
  if (storeKey === "bioturm") name = name.replace(/^\[비오투름\]\s*/u, "").replace(/클렌징밀크/gu, "클렌징 밀크");
  if (storeKey === "easydew" && /쿠션|비비|특가|프라이머|브러쉬|대비 용량|\bMD\b|아이\s*크림|[2-9]\d*\s*개|\s\+\s/u.test(name)) return null;
  if (storeKey === "droracle") {
    if (/씨씨|비비|마스크|아이\s*크림|위클리|디바이스|\d\s*개|\s\+\s/u.test(name)) return null;
    name = name.replace(/^\[(?:리뉴얼 재입고|리뉴얼|재입고)\]\s*/u, "");
  }
  if (storeKey === "sonatural" && /크림 팩|프렙 픽서|커버 픽싱 크림|쿠션|아이밤|[2-9]\d*\s*개(?:\s|$)/u.test(name)) return null;
  if (storeKey === "yadah" && /쿠션|아이패치|여행용|[2-9]\d*\s*개(?:\s|$)/u.test(name)) return null;
  if (storeKey === "frankly") {
    if (/톤업\s*크림|EVENT/u.test(name)) return null;
    name = name.replace(/^\[[^\]]+\]\s*/u, "").replace(/\s*\(?소비기한.*$/u, "");
  }
  if (storeKey === "klairs" && /반반솜|클렌징 퍼프|블레미쉬 크림|더블구성|[x×]\s*\d|\d\s*개(?:\s|$)/iu.test(name)) return null;
  if (storeKey === "klavuu" && /액트리스 백스테이지|선비비|씨씨\s*크림/u.test(name)) return null;
  if (storeKey === "tyf") {
    name = name.replace(/^1등\*토너\s*/u, "");
    if (/\d+\s*개|씨씨\s*크림|스킨 톤 업 토탈 크림/u.test(name)) return null;
  }
  if (storeKey === "somebymi") name = name.replace(/\s*\[(\d+(?:\.\d+)?\s*(?:ml|g|매))\]$/iu, " $1");
  if (storeKey === "ninewishes") name = name.replace(/\s*\[사용기한:\s*\d{2}(?:\.\d{2}){2}\]$/u, "");
  if (storeKey === "urang") name = name.replace(/\s*(?:사용기한\s*)?20\d{2}\.\d{1,2}\.\d{1,2}까지$/u, "")
    .replace(/\s+\d{2}[A-Z]\d{4}\s*\/\s*$/u, "").trim();
  if (storeKey === "sidmool" && /개당|골라담기|버라이어티/u.test(name)) return null;
  if (storeKey === "nacific") {
    name = name.replace(/^★[^★]+★\s*/u, "").replace(/(\d\s*ml)\s*1구$/iu, "$1")
      .replace(/(패드\s+\d+매)\s*\/\s*\d+\s*(?:g|ml)$/iu, "$1")
      .replace(/(에어크림)(\d+ml)$/iu, "$1 $2");
  }
  if (storeKey === "blab") name = name.replace(/^\[\s*\d+\s*:\s*\d+\s*\]\s*/u, "");
  const nameScript = storeKey === "blab" ? /[a-z]/i : /[가-힣]/;
  if (storeKey === "banila") {
    name = name.replace(/^정한\s*PICK💗?\s*/iu, "");
    if (/세안밴드|더블|골라담기|\d+\s*개/u.test(name)) return null;
  }
  if (storeKey === "onedaysyou" && /선비비/u.test(name)) return null;
  if (storeKey === "ongredients") {
    name = name.replace(/^\[(?:진정장벽|속광장벽|딥클렌징|클렌징밤|진정케어|트러블모공|수분장벽|탄력케어|수분케어|24시간속보습|보습진정|클렌징패드|수분세안|항산화세안|진정세안|각질패드|진정토너|생기토너|선스틱|선크림)\]\s*/u, "");
    if (/쿠션|화장솜|듀오|\+/u.test(name)) return null;
    name = name.replace(/(패드\s+\d+)\s*ea$/iu, "$1매");
  }
  if (storeKey === "biodance") {
    name = name.replace(/^\[(?:NEW✨?|공식몰 1등 크림✨?|캐비어 페스타|뿌리는 겔마스크)\]\s*/iu, "");
    if (/듀오|코튼 패드|토너\s*\+\s*파하 토너|\s\+\s|\d+\s*매\s*\/|\d+\s*개/u.test(name)) return null;
  }
  if (storeKey === "snature" && /카밍패드\s+\d+매\s*\(\d+ml\)$/u.test(name)) {
    name = name.replace(/\s*\(\d+ml\)$/u, "");
  }
  if (storeKey === "pcalm" && /화장솜/u.test(name)) return null;
  if (storeKey === "zipiderm" && /튼살/u.test(name)) return null;
  if (storeKey === "glowishere") {
    if (/리오셀 패드/u.test(name)) return null;
    name = name.replace(/\s*\((?:최대\s*)?\d+%\s*off\)$/iu, "");
  }
  if (storeKey === "theskinhouse" && /블랙 펄 펩타이드 패치|링클 골든 스네일 패치/u.test(name)) return null;
  if (storeKey === "irecipe" && (/콜라보/u.test(name) ||
      [...name.matchAll(/\d+(?:\.\d+)?\s*(?:ml|g)(?![a-z])/giu)].length > 1)) return null;
  if (storeKey === "carenology") {
    if (/레미디|디스펜서|언더\s*아이패치|\d+\s*개|\s\+\s/u.test(name)) return null;
    name = name.replace(/^(?:\[NEW(?:\/대용량)?\]\s*|NEW대용량\s*|NEW\s*)/iu, "");
  }
  if (storeKey === "leaders") {
    name = name.replace(/^\[NEW\]\s*/iu, "");
    if (!/^리더스(?:코스메틱)?\s+/u.test(name) || /바세린|풋\s*크림|\s\+\s|\d+\s*개/u.test(name)) return null;
    name = name.replace(/^리더스(?:코스메틱)?\s+/u, "");
  }
  if (storeKey === "curest" && /수출\s*용|닥터페인|비건\s*앰플\s*패밀리/u.test(name)) return null;
  if (storeKey === "phymongshe") {
    name = name.replace(/^\[BEST\]\s*/iu, "");
    if (/노 워시 필 크림|서포트 (?:요철|엘라스틱) 패드|패드 용기/u.test(name)) return null;
  }
  if (storeKey === "curealoe") {
    if (name.includes("+")) return null;
    name = name.replace(/^\[(\d+(?:\.\d+)?\s*(?:ml|g))\](?:\[\d+%세정\])?\s*/iu, "$1 ");
  }
  if (storeKey === "lagom") {
    name = name.replace(/^(?:\[(?:이사배 PICK|블프|공식몰 단독)\]\s*)+/iu, "");
    if (name.includes("+") || /더블|트리플|듀오|본품|브러쉬|넥 크림|^미니\s/u.test(name)) return null;
  }
  if (storeKey === "bonajour") {
    if (name.includes("+") || /크림\s*카밍\s*팩/u.test(name)) return null;
    name = name.replace(/^\[속건조 수분크림\]\s*/u, "");
  }
  if (storeKey === "drceuracle" && /(?:^|\s)비비(?:\s|$)/u.test(name)) return null;
  if (storeKey === "needly" && /패드\s*케이스|코튼\s*패드/u.test(name)) return null;
  if (storeKey === "vt" && /신규회원|군인할인|최저가|샤워\s*필터|[x×]\s*\d+\s*개/iu.test(name)) return null;
  if (storeKey === "vt") name = name.replace(/^(?:약국 입점|(?:우찬|올데이 프로젝트) pick)\s+/iu, "");
  if (storeKey === "primera" && /크림\s*쿠션|모이스처 스무딩 케어/u.test(name)) return null;
  // SKU 139 is listed for head-to-toe tone-up use, outside the brand's facial moisturizing category.
  if (storeKey === "logicallyskin" && id === "139") return null;
  if (storeKey === "medipeel" &&
    /해외\s*전용|클렌징\s*해면|풋\s*크림|제품\s*이미지|\d\s*(?:ml|g)\s+11$/iu.test(name)) return null;
  // Fraijour's pore pad is in the separate pad category. Each powder wash is a single retail box.
  const fraijourPowderWash = storeKey === "fraijour" && ["45", "174"].includes(id) && /파우더\s*워시/u.test(name);
  if (storeKey === "fraijour" && id === "117") return null;
  if (fraijourPowderWash) {
    const retailBox = /\s*1\s*g\s*[×x*]?\s*30\s*ea$/iu;
    if (!retailBox.test(name)) return null;
    name = name.replace(retailBox, "");
  }
  if (storeKey === "ariul" && /컨실러|립앤아이\s*리무버|필링\s*패드/u.test(name)) return null;
  // The official Glowpool details describe a standalone mist, an exfoliating pad and a sun stick.
  if (storeKey === "glowpool" && ["12", "13", "40"].includes(id)) return null;
  // Hold the tinted coverage cream, the separate exfoliant and the sunscreen found only in the sitemap.
  if (storeKey === "pevonia" && ["92", "329", "678", "724"].includes(id)) return null;
  // The Korean Urea 10% labels show a body lotion in two sizes.
  if (storeKey === "sebamed" && ["403", "599"].includes(id)) return null;
  // Korean Dr. Hauschka lists these as bundles or product options. SKU 569 has conflicting sizes.
  if (storeKey === "drhauschka" && ["88", "256", "414", "415", "456", "569", "578", "601"].includes(id)) return null;
  // The Korean KOY catalog separates these pads, mist and promotion listings from the five basic steps.
  if (storeKey === "koy" && ["474", "476", "892", "1304", "1311", "1314", "1315", "1316", "1317"].includes(id)) return null;
  // Keep ambiguous legacy or promotional items out of these Korean official catalogs.
  if (storeKey === "efilow" && ["144", "153", "161", "162", "163"].includes(id)) return null;
  if (storeKey === "lemieux" && ["48", "143", "144", "675", "676", "677", "749", "750"].includes(id)) return null;
  if (storeKey === "oneoseven" && ["139", "155", "176"].includes(id)) return null;
  // The Korean Fleef catalog separates sun sticks; the two hybrid items still need facial-use review.
  if (storeKey === "fleef" && (["79", "80"].includes(id) || /선\s*스틱/u.test(name))) return null;
  // Hold Christina's lotion/cream items until their official use and Korean SPF/PA category are clear.
  // The dedicated near-expiry listings are separate promotional SKUs.
  if (storeKey === "christina" && (["55", "83", "115", "139"].includes(id) || /임박\s*할인/u.test(name))) return null;
  // The Korean Fromrier detail identifies 46 as a BB product despite its ampoule title.
  if (storeKey === "fromrier" && (["34", "46"].includes(id) || /(?:^|\s)비비(?:\s|$)/u.test(name))) return null;
  // Yon-Ka Korea separates face cleanser, toner and serum from eye care and gift sets.
  if (storeKey === "yonka") {
    if (["41", "75", "77", "100"].includes(id) || /듀오|트리오/u.test(name)) return null;
    name = name.replace(/^(.*\d+(?:\.\d+)?\s*ml)\s+-\s+.*이미지$/iu, "$1");
    name = name.replace(/^((?:래|젤) 네또양)(\s+\d+(?:\.\d+)?\s*ml)\s+-\s+.+$/iu, "$1$2");
    if (id === "45") name = name.replace(/^(셀룰라 코드\s+30\s*ml)\s+세럼\s+-\s+.*이미지$/iu, "$1");
  }
  // The expanded Belif list also contains a separate baby line, pads and sticks.
  if (storeKey === "belif" && (id === "1128" || /해피\s*보|패드|선\s*스틱/u.test(name))) return null;
  // These Korean storefronts also list combinations, exfoliants and non-routine items.
  if (storeKey === "swanicoco" && /\+|토너\s*\/\s*에멀[젼전]|[2-9]\s*개|필링\s*젤|백조\s*크림/u.test(name)) return null;
  if (storeKey === "sungboon" && /패드|미스트|티슈|쿠션|괄사|스팟\s*크림/u.test(name)) return null;
  if (storeKey === "milktouch" && (["578", "1341"].includes(id) || /패드|블러쉬/u.test(name))) return null;
  // Hold the Korean Comfort Zone ampoule packs and specialist or ambiguous listings for item review.
  if (storeKey === "comfortzone" && (["31", "33", "65", "74", "76", "129", "154"].includes(id) || /샤워|미스트/u.test(name))) return null;
  const bundleName = storeKey === "etude" ? name.replace(/^순정 2x(?= 베리어 보습 크림)/iu, "순정") : name;
  // The Korean SKIN&LAB toner/serum category explicitly lists SKU 145 as a facial serum.
  // Keep the general eye-care exclusion for every other unverified listing.
  const verifiedSkinnlabEyeSerum = storeKey === "skinnlab" && id === "145" && /바쿠치올\s*아이\s*세럼/u.test(name);
  if (getAdultFacialScopeIssue({ id: `lookup:${storeKey}:${id}`, name, brand: store.brand }) || isFragranceProduct(name) ||
      (!verifiedSkinnlabEyeSerum && skip.test(name)) ||
      /\b[2345]\s*[xX]\b|[\d.]\s*(?:ml|g)\s*[xX×*]|\bset\b/i.test(bundleName)) return null;
  if (storeKey === "jumiso") name = name.replace(/^\[(?:글로우픽\s*1위|흔적\/모공케어|데일리 톤\/결 케어|보습장벽클렌징|항산화광채케어|장벽회복기능성)\]\s*/u, "");
  name = name.replace(/^\s*(?:\[(?:NEW|대용량|단품|정품|비건|한정)\]\s*)+/iu, "");
  name = name.replace(/^\[(리뉴얼(?: 출시)?)\]\s*/u, "$1 ");
  if (/^\[|^[#?!+]|\ufffd|\u0000|https?:|선택옵션|프로모션|격리종료/u.test(name) || name.length > 110 || !nameScript.test(name)) return null;
  const volumes = Array.from(name.matchAll(volumePattern)).map(([, number, unit]) => `${Number(number)}${unit.toLowerCase().replace("매입", "매")}`);
  if (new Set(volumes).size > 1) return null;
  const fraijourDetailVolume = storeKey === "fraijour" ? {
    "130": /어성초 워터 핏 선스크린/u.test(name) ? "50ml" : undefined,
    "132": /레틴 콜라겐 3D 코어 앰플/iu.test(name) ? "50ml" : undefined,
    "135": /레틴 콜라겐 3D 코어 오일 투 폼 클렌저/iu.test(name) ? "210g" : undefined,
  }[id] : undefined;
  const glowpoolDetailVolume = storeKey === "glowpool" ? {
    "11": /시카 바하 딥 클린 폼 클렌저/u.test(name) ? "120ml" : undefined,
    "16": /멀티 비타 하이드라 선스크린/u.test(name) ? "50ml" : undefined,
    "18": /시카 바하 카밍 세럼/u.test(name) ? "30ml" : undefined,
  }[id] : undefined;
  // Exact capacities from the Korean single-unit product disclosures.
  const handoffDetailVolume = storeKey === "lemieux" ? {
    "122": /비타.?C.*래디언스\s*세럼/iu.test(name) ? "30ml" : undefined,
    "409": /펩타이드\s*폼\s*클렌저/u.test(name) ? "180ml" : undefined,
    "482": /히아10\+\s*하이드라\s*앰플/u.test(name) ? "30ml" : undefined,
  }[id] : storeKey === "oneoseven" ? {
    "96": /차가\s*젤리\s*약산성\s*클렌저/u.test(name) ? "120ml" : undefined,
    "98": /마이크로\s*드리즐\s*하이드로\s*토너/u.test(name) ? "155ml" : undefined,
  }[id] : undefined;
  const koreanLabelVolume = storeKey === "milktouch" ? {
    "1284": /서양송악\s*그린\s*히알루론.*수분\s*진정\s*세럼/u.test(name) ? "30ml" : undefined,
    "1357": /서양송악\s*그린\s*히알루론.*보습\s*진정\s*크림/u.test(name) ? "50g" : undefined,
  }[id] : storeKey === "swanicoco" && id === "1647" && /안티\s*더스트\s*클렌징\s*폼/u.test(name) ? "150ml" : undefined;
  const detailVolume = handoffDetailVolume ?? koreanLabelVolume;
  if (detailVolume && volumes.length && volumes[0] !== detailVolume) return null;
  const volume = fraijourPowderWash ? "30g" : volumes[0] ?? fraijourDetailVolume ?? glowpoolDetailVolume ?? detailVolume;
  if (["lemieux", "oneoseven", "belif"].includes(storeKey) && !volume) return null;
  name = name.replaceAll(volumePattern, " ").replace(/[ ]{2,}/g, " ").replace(/\(\s*\)|^\s*[:–-]\s*|\s*[:–-]\s*$/g, "").trim();
  if (name.length < 4 || !nameScript.test(name)) return null;
  let category = fraijourPowderWash ? "cleanser" : classify(name);
  category = officialCategoryOverride(`lookup:${storeKey}:${id}`, name) ?? category;
  // These names are ambiguous on their own, but the Korean official catalog places them
  // in toner/serum and cream respectively.
  if (storeKey === "skinnlab") {
    if (id === "145" && /바쿠치올\s*아이\s*세럼/u.test(name)) category = "serum";
    if (id === "66" && /베리어덤\s*릴리프\s*밤/u.test(name)) category = "moisturizer";
  }
  if (storeKey === "embryolisse" && id === "15" && /미셀라\s*로션/u.test(name)) category = "cleanser";
  if (storeKey === "comfortzone" && ["79", "85"].includes(id) && /크림\s*투\s*오일|페이스\s*워시/u.test(name)) category = "cleanser";
  if (storeKey === "pevonia" && ["21", "175", "666", "674"].includes(id) && /로션$/u.test(name))
    category = "toner";
  if (storeKey === "sebamed" && id === "393" && /클리어페이스\s*케어\s*젤/u.test(name))
    category = "moisturizer";
  if (storeKey === "phymongshe" && /마일더 하이드로 썬 에센스|에어러블 썬 모이스처/u.test(name)) category = "sunscreen";
  if (storeKey === "theskinhouse" && /선블럭/u.test(name)) category = "sunscreen";
  if (storeKey === "fromrier" && id === "22" && /시카 워터 선\s*앰플/u.test(name)) category = "sunscreen";
  if (storeKey === "yonka") {
    if (["11", "12", "13", "14"].includes(id) && /^(?:래|젤)\s*네또양$/u.test(name)) category = "cleanser";
    if (["28", "29", "30", "31", "32"].includes(id) && /^로션\s*(?:용카|yk)/iu.test(name)) category = "toner";
    if (id === "42" && /^일릭서 바이탈$/u.test(name)) category = "serum";
    if (id === "45" && /^셀룰라 코드$/u.test(name)) category = "serum";
  }
  if (storeKey === "logicallyskin" && /하이드로 멀티쉴드 선에센스|프로페셔널 선블록/u.test(name)) category = "sunscreen";
  if (storeKey === "dweather") {
    if (/레스큐리프 블루 레인 드롭$/u.test(name)) category = "serum";
    if (/레스쿠쿨 스노우 마스크 패드$/u.test(name)) category = "toner";
  }
  if (storeKey === "avene") {
    if (/^오 떼르말$|토닝 로션|에센스.?인.?로션/u.test(name)) category = "toner";
    if (/모이스처라이저|모이스춰라이저/u.test(name)) category = "moisturizer";
    if (/선 플루이드|선 밀크/u.test(name)) category = "sunscreen";
  }
  if (storeKey === "bioderma") {
    if (/\bH2O\b|젤 무쌍|젤 무상/u.test(name)) category = "cleanser";
    if (/하이드라비오 에센스 로션|세비엄 로션/u.test(name)) category = "toner";
    if (/세비엄 (?:하이드라|포어 리파이너)$|시카비오 포마드|아토덤 인텐시브\s*밤/u.test(name)) category = "moisturizer";
    if (/포토덤/u.test(name)) category = "sunscreen";
  }
  if (storeKey === "easydew" && /앰플 크림$/u.test(name)) category = "moisturizer";
  if (["thera", "droracle"].includes(storeKey) && /선블[럭록]/u.test(name)) category = "sunscreen";
  if (storeKey === "tyf" && /선 프로젝트.*선 에센스/u.test(name)) category = "sunscreen";
  if (storeKey === "tyf" && /필링 크림$/u.test(name)) category = "cleanser";
  if (storeKey === "ninewishes" && /앰플 (?:아이앤페이스 )?크림(?: 나노 플러스)?$/u.test(name)) category = "moisturizer";
  if (storeKey === "kaine" && /쿨링 부스터 겔$/u.test(name)) category = "moisturizer";
  if (storeKey === "sidmool" && /\s솝$/u.test(name)) category = "cleanser";
  if (storeKey === "sidmool" && /(?:앰플 수분크림|에센스로션|수분젤|에센셜(?:\s*\/겔타입|\s*\[선택구입\])?)$/u.test(name)) category = "moisturizer";
  if (storeKey === "miguhara" && /^EGF 크리스탈 10 PPM 오리진$/iu.test(name)) category = "serum";
  if (storeKey === "miguhara" && /에센스 크림 오리진$|올인원 플루이드$/u.test(name)) category = "moisturizer";
  if (storeKey === "miguhara" && /클렌즈 토너$/u.test(name)) category = "toner";
  if (storeKey === "nacific" && /선블록/u.test(name)) category = "sunscreen";
  if (storeKey === "nacific" && /^(?:프레쉬 EM 솝|블랙헤드 올킬 블랙블럭)$/u.test(name)) category = "cleanser";
  if (storeKey === "blab") {
    if (/\b(?:sunscreen|sun stick)\b/i.test(name)) category = "sunscreen";
    else if (/\b(?:toner|pads?)\b/i.test(name)) category = "toner";
    else if (/\b(?:cleanser|cleansing (?:oil|balm))\b/i.test(name)) category = "cleanser";
    else if (/\b(?:serum|ampoule|essence)\b/i.test(name)) category = "serum";
    else if (/\b(?:cream|lotion)\b/i.test(name)) category = "moisturizer";
  }
  if (storeKey === "mamonde" && /(?:에센스 워터|스킨 소프너)$/u.test(name)) category = "toner";
  if (storeKey === "mamonde" && /에멀젼$/u.test(name)) category = "moisturizer";
  if (storeKey === "ongredients" && /톤업 선 로션$/u.test(name)) category = "sunscreen";
  if (storeKey === "ongredients" && /소프너$/u.test(name)) category = "toner";
  if (storeKey === "biodance" && /스킨 글로우 에센스 크림$/u.test(name)) category = "moisturizer";
  if (storeKey === "pcalm" && /앰플 샷 크림$/u.test(name)) category = "moisturizer";
  if (storeKey === "snature" && /쌀떡팩폼|립앤아이 리무버/u.test(name)) category = "cleanser";
  if (storeKey === "lagom" && /톤업 선$/u.test(name)) category = "sunscreen";
  if (storeKey === "vt" && /^리들샷\s+(?:50|100|300|700|1000)$/u.test(name)) category = "serum";
  if (storeKey === "drceuracle" && /멜팅 포밍 밤|메디케어 솝|엔자임 워시/u.test(name)) category = "cleanser";
  if (!category || (storeKey === "banila" && category !== "cleanser")) return null;
  if (fraijourPowderWash) name += " (1g × 30개입)";
  if (!normalize(name).startsWith(normalize(store.brand))) name = `${store.brand} ${name}`;
  return { id: `lookup:${storeKey}:${id}`, name, brand: store.brand, brandAlias: store.alias, category,
    ...(volume && { volume }), officialUrl: url, ...(image && { image }) };
}

const children = n => n?.childNodes ?? [];
function* walk(n, includeTemplates = false) {
  if (!n || ["#comment", "script", "style", "noscript"].includes(n.nodeName) || (!includeTemplates && n.nodeName === "template")) return;
  yield n;
  for (const child of children(n.content ?? n)) yield* walk(child, includeTemplates);
}
const attr = (node, key) => node?.attrs?.find(x => x.name === key)?.value;
const textOf = node => Array.from(walk(node)).map(n => n.value ?? (n.nodeName === "br" ? " " : "")).join("").trim();
const urlWithHost = (input, host, sitemap) => {
  try {
    const u = new URL(input, `https://${host}/`);
    if (!u.username && !u.password && !u.port && hostKey(u.hostname) === hostKey(host)) {
      if (sitemap && u.protocol === "http:") u.protocol = "https:";
      if (u.protocol === "https:") return u;
    }
    return null;
  } catch { return null; }
};
export const officialListingImage = (input, host) => {
  if (typeof input !== "string" || !input.trim() || input.startsWith("data:")) return null;
  try {
    const u = new URL(input, `https://${host}`);
    if (/empty[_-]?thumb|placeholder|no[_-]?image|default[_-]?image/i.test(u.pathname)) return null;
    return u.protocol === "https:" && !u.port && !u.username && !u.password &&
      (hostKey(u.hostname) === hostKey(host) ||
        /(?:^|\.)cafe24img\.com$|^(?:cafe24img|cafe24)\.poxo\.com$|^godomall\.speedycdn\.net$|(?:^|\.)makeshop\.co\.kr$|^inm-cdn\.innisfree\.com$/.test(u.hostname) ||
        (hostKey(host) === "aestura.com" && u.hostname === "image.aestura.com" && /^\/upload\/product\//.test(u.pathname)) ||
        (["dalba.co.kr", "torriden.com"].includes(hostKey(host)) && u.hostname === "godomall-storage.cdn-nhncommerce.com" &&
          /^\/[a-f0-9]+\/goods\/\d+\/image\//.test(u.pathname)) ||
        (hostKey(host) === "thefaceshop.com" && u.hostname === "image.ethefaceshop.com") ||
        (hostKey(host) === "eau-thermale-avene.co.kr" && u.hostname === "media-pierre-fabre.wedia-group.com") ||
        (Object.values(stores).some(store => store.type === "imweb" && hostKey(store.domain) === hostKey(host)) && u.hostname === "cdn.imweb.me")) ? u.href.split("#")[0] : null;
  } catch { return null; }
};

function extractInnisfree(source, storeKey, store, submit) {
  // Nuxt publishes plain indexed JSON alongside the official product-list page.
  const encoded = source.match(/<script\b[^>]*\bid="__NUXT_DATA__"[^>]*>([^<]+)<\/script>/)?.[1];
  if (!encoded) return [];
  try {
    const entries = JSON.parse(encoded);
    if (!Array.isArray(entries)) return [];
    return entries.flatMap(row => {
      if (!row || typeof row !== "object" || Array.isArray(row) || entries[row.inmPrdClCd] !== "1") return [];
      const id = entries[row.inmPrdNo], name = entries[row.prdNm];
      if (!/^\d{4,10}$/.test(id ?? "") || typeof name !== "string") return [];
      const candidate = submit(storeKey, store, name, `https://${store.domain}/kr/ko/dp/product/${id}`, id,
        officialListingImage(entries[row.bscsImgUrl], store.domain));
      return candidate ? [candidate] : [];
    });
  } catch { return []; }
}

// ANUA's promotional card can fall back to the product image's alt text.
export function normalizeOfficialListingTitle(id, name) {
  if (id !== "lookup:anua:622") return name;
  return name.replace(/\s*[-–]\s*ANUA 보습 스킨케어 제품 이미지$/iu, "").trim();
}

export function officialCategoryOverride(id, name) {
  // Korean statutory disclosure for the pharmacy RX SKU identifies UV protection.
  if (id === "lookup:vt:1632" && /피디알엔 모이스트 톤업 선 에센스 rx/iu.test(name)) return "sunscreen";
  // The domestic 10 g sun pact is labeled SPF50+/PA+++ by VT.
  if (id === "lookup:vt:1313" && /피디알엔 에센스 글로우 선 팩트/u.test(name)) return "sunscreen";
  return null;
}

export function extractOfficialListings(source, storeKey, store, sitemap = false, onDiscontinued) {
  const submit = (key, config, name, url, id, image) =>
    makeCandidate(key, config, name, url, id, image, onDiscontinued);
  if (store.type === "innisfree") return extractInnisfree(source, storeKey, store, submit);
  if (store.type === "neutrogena") {
    for (const script of source.matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
      let document;
      try { document = JSON.parse(script[1]); } catch { continue; }
      if (document?.["@type"] !== "ItemList" || !Array.isArray(document.itemListElement)) continue;
      return document.itemListElement.flatMap(entry => {
        const url = urlWithHost(entry?.url, store.domain, false);
        const id = url?.pathname.match(/^\/(?:products\/)?(?:cleanser|make-up-remover)\/([a-z0-9-]+)\/?$/)?.[1];
        if (!id || typeof entry.name !== "string") return [];
        const candidate = submit(storeKey, store, entry.name, url.origin + url.pathname, id);
        return candidate ? [candidate] : [];
      });
    }
    return [];
  }
  const candidates = [];
  const tree = Array.from(walk(parse5.parse(source), store.type === "cerave"));
  if (store.type === "drjart" || store.type === "kiehls") return tree.flatMap(node => {
    if (node.nodeName !== "a") return [];
    const url = urlWithHost(attr(node, "href"), store.domain, false);
    if (!url) return [];
    const pattern = store.type === "drjart"
      ? /^\/product\/\d+\/(\d{1,12})\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?$/i
      : /^\/kr\/[^/]+\/(\d{1,12})\.html$/i;
    const id = pattern.exec(url.pathname)?.[1];
    if (!id) return [];
    const img = Array.from(walk(node)).find(child => child.nodeName === "img" && attr(child, "alt"));
    const name = (attr(img, "alt") || textOf(node)).replace(/\s*간략히 보기$/u, "").trim();
    if (!/[가-힣]/u.test(name) || name.length > 90 || /장바구니|상품평|구성품|자세히|자세히보기|립펜슬|컨실러|쿠션/u.test(name)) return [];
    const candidate = submit(storeKey, store, name, url.origin + url.pathname, id, officialListingImage(attr(img, "src"), store.domain));
    return candidate ? [candidate] : [];
  });
  if (store.type === "isoi") return tree.flatMap(node => {
    if (node.nodeName !== "a") return [];
    const url = urlWithHost(attr(node, "href"), store.domain, false);
    if (url?.pathname !== "/product/goods_detail") return [];
    const id = url.searchParams.get("goods_no");
    if (!/^\d{1,12}$/.test(id ?? "")) return [];
    const contents = Array.from(walk(node));
    const title = contents.find(child => /(?:^|\s)(?:goods-name|goods_name|name|tit)(?:\s|$)/.test(attr(child, "class") ?? ""));
    const img = contents.find(child => child.nodeName === "img" && attr(child, "alt"));
    const name = (textOf(title) || attr(img, "alt") || textOf(node)).trim();
    if (!name || name.length > 110 || /시카고|소이로움|티퍼런스|닥터루츠|쿠션|립스틱|메이크업/u.test(name)) return [];
    const candidate = submit(storeKey, store, name, `https://${store.domain}/product/goods_detail?goods_no=${id}`, id, officialListingImage(attr(img, "src"), store.domain));
    return candidate ? [candidate] : [];
  });
  if (store.type === "zeroid" || store.type === "tonymoly") return tree.flatMap(node => {
    if (node.nodeName !== "a") return [];
    const url = urlWithHost(attr(node, "href"), store.domain, false);
    if (!url) return [];
    const zeroid = store.type === "zeroid";
    const id = zeroid && url.pathname === "/web/product/product_detail.asp"
      ? url.searchParams.get("idx")
      : !zeroid && /^\/products\/[a-z0-9-]+\.do$/i.test(url.pathname)
        ? /^TM(\d{12,24})$/.exec(url.searchParams.get("i_sProductcd") ?? "")?.[1]
        : null;
    if (!/^\d{1,24}$/.test(id ?? "")) return [];
    const contents = Array.from(walk(node));
    const title = contents.find(child => /(?:^|\s)(?:prd-name|product-name|goods-name|name|tit)(?:\s|$)/.test(attr(child, "class") ?? ""));
    const img = contents.find(child => child.nodeName === "img" && attr(child, "alt"));
    const name = (textOf(title) || attr(img, "alt") || textOf(node)).replace(/^상품명\s*:\s*/u, "");
    if (!name || name.length > 110 || /두피|스칼프|의료기기|보습제\s*MD|\bMD\b|신규\s*회원\s*전용/u.test(name)) return [];
    url.search = zeroid ? `?idx=${id}` : `?i_sProductcd=TM${id}`;
    url.hash = "";
    const candidate = submit(storeKey, store, name, url.href, id, officialListingImage(attr(img, "src"), store.domain));
    return candidate ? [candidate] : [];
  });
  if (store.type === "clubclio") return tree.flatMap(node => {
    if (node.nodeName !== "a") return [];
    const url = urlWithHost(attr(node, "href"), store.domain, false);
    const id = url?.pathname.match(/^\/shop\/goodsView\/(\d{10})$/)?.[1];
    if (!id) return [];
    const descendants = Array.from(walk(node));
    const brand = descendants.find(child => attr(child, "class")?.split(/\s+/).includes("details_brand_name"));
    const title = descendants.find(child => attr(child, "class")?.split(/\s+/).includes("details_title"));
    if (!title || textOf(brand) !== store.brand) return [];
    const name = textOf(title).replace(/^\[[^\]]*\]\s*/u, "");
    const card = node.parentNode?.parentNode;
    const photo = Array.from(walk(card)).find(child => child.nodeName === "img" &&
      attr(child.parentNode, "href") === url.pathname);
    const background = Array.from(walk(card)).find(child => child.nodeName === "a" &&
      attr(child, "href") === url.pathname && attr(child, "style")?.includes("background-image:"));
    const photoUrl = attr(photo, "src") ?? attr(background, "style")?.match(/background-image:\s*url\(([^)]+)\)/)?.[1];
    const candidate = submit(storeKey, store, name, url.origin + url.pathname, id, officialListingImage(photoUrl, store.domain));
    return candidate ? [candidate] : [];
  });
  if (store.type === "faceshop") return tree.flatMap(node => {
    if (node.nodeName !== "p" || !attr(node, "class")?.split(/\s+/).includes("prdt_name_1")) return [];
    const match = attr(node, "onclick")?.match(/^GA_CA_Event\('([A-Z0-9]+)',\s*'[^']*'\s*,\s*'([^']+)'\s*,\s*'더페이스샵'/u);
    if (!match) return [];
    const [, id, name] = match;
    if (!name.startsWith("더페이스샵 ") || /쿠션|립앤아이|아이크림|마스크|\d\s*개/u.test(name)) return [];
    let card = node.parentNode;
    while (card && card.nodeName !== "li") card = card.parentNode;
    const photo = Array.from(walk(card)).find(child => child.nodeName === "img" &&
      attr(child, "src")?.startsWith("https://image.ethefaceshop.com/tfsshopWebSrc/upload/product/"));
    const candidate = submit(storeKey, store, name,
      `https://${store.domain}/mall/product/product-view.jsp?dpid=${id}`, id, attr(photo, "src"));
    return candidate ? [candidate] : [];
  });
  if (store.type === "avene") return tree.flatMap(node => {
    if (node.nodeName !== "a") return [];
    const isCard = attr(node, "class")?.split(/\s+/).includes("c-card-product__link-overlay");
    if (!isCard && textOf(node) !== "오 떼르말 자세히 보기") return [];
    const url = urlWithHost(attr(node, "href"), store.domain, false);
    const id = url?.pathname.match(/^\/p\/[^/]+-(\d{13})-[a-f0-9]+\/?$/)?.[1];
    if (!id) return [];
    const photo = Array.from(walk(node.parentNode)).find(child => child.nodeName === "img");
    const src = attr(photo, "src") ?? "";
    const image = src.startsWith("https://media-pierre-fabre.wedia-group.com/") ? src.split("?")[0] : null;
    const candidate = submit(storeKey, store, textOf(node).replace(/ 자세히 보기$/u, ""), url.origin + url.pathname, id, image);
    return candidate ? [candidate] : [];
  });
  if (store.type === "imweb") return tree.flatMap(node => {
    if (node.nodeName !== "a" || !attr(node, "class")?.split(/\s+/).includes("ra-card")) return [];
    const url = urlWithHost(attr(node, "href"), store.domain, false);
    const id = url?.searchParams.get("idx");
    if (!/^\d{1,12}$/.test(id ?? "") || url.pathname !== "/shop_view/") return [];
    const descendants = Array.from(walk(node));
    const title = descendants.find(child => child.nodeName === "h3");
    const volume = descendants.find(child => /^\d+\s*(?:ml|g)$/i.test(textOf(child)));
    const photo = descendants.find(child => child.nodeName === "img");
    const src = attr(photo, "src") ?? "";
    const image = officialListingImage(src, store.domain) || (src.startsWith("https://cdn.imweb.me/") ? src.split("?")[0] : null);
    const candidate = submit(storeKey, store, [textOf(title), textOf(volume)].join(" "), url.origin + url.pathname + "?idx=" + id, id, image);
    return candidate ? [candidate] : [];
  });
  if (store.type === "etude") return tree.flatMap(card => {
    const classes = attr(card, "class")?.split(/\s+/) ?? [];
    if (!classes.includes("product-grid-item")) return [];
    const id = classes.find(value => /^post-\d+$/.test(value))?.slice(5);
    const descendants = Array.from(walk(card));
    const title = descendants.find(node => node.nodeName === "h3" && attr(node, "class")?.split(/\s+/).includes("wd-entities-title"));
    const link = title?.childNodes.find(node => node.nodeName === "a");
    const url = urlWithHost(attr(link, "href"), store.domain, false);
    if (!id || !url?.pathname.startsWith("/shop/category/")) return [];
    const photo = descendants.find(node => node.nodeName === "img" && attr(node, "class")?.split(/\s+/).includes("attachment-woocommerce_thumbnail"));
    const candidate = submit(storeKey, store, textOf(link), url.origin + url.pathname, id, officialListingImage(attr(photo, "src"), store.domain));
    return candidate ? [candidate] : [];
  });
  if (store.sourceMarket === "US") {
    return tree.flatMap(node => {
      if (node.nodeName !== "a") return [];
      const url = urlWithHost(attr(node, "href"), store.domain, false);
      if (!url) return [];
      const isCerave = store.type === "cerave";
      const className = isCerave ? attr(node, "class") : attr(node.parentNode, "class");
      const listingClass = isCerave ? "results__card-front" : "c-product-tile__name";
      if (!className?.split(/\s+/).includes(listingClass)) return [];
      const path = isCerave ? /^\/skincare\/cleansers\/(?:facial-cleansers\/)?([a-z0-9-]+)\/?$/ :
        /^\/our-products\/face\/(?:face-wash|acne-products)\/([a-z0-9-]+)\.html$/;
      const slug = url.pathname.match(path)?.[1];
      const title = isCerave ? Array.from(walk(node)).find(child => child.nodeName === "h3") : node;
      const label = textOf(title).replace(/\u200B/gu, "").replace(/\s+/g, " ").trim();
      if (!slug || !label || !/cleanser|face wash|facial wash|micellar water|makeup remov|makeup melt|cleansing balm|cleansing bar|cleansing wipes|cream wash/i.test(label) ||
        /\b(?:set|bundle|kit|refill|body wash)\b/i.test(label)) return [];
      return [{ id: `lookup:${storeKey}:${slug}`, name: `${store.brand} ${label}`, brand: store.brand,
        brandAlias: store.alias, category: "cleanser", officialUrl: url.origin + url.pathname, sourceMarket: store.sourceMarket }];
    });
  }
  if (store.type === "aestura") return tree.flatMap(node => {
    const name = attr(node, "prdnm"), id = attr(node, "prdseq");
    if (node.nodeName !== "a" || !name || !/^\d{1,12}$/.test(id ?? "") || /의약품|의료기기|의약외품/.test(attr(node, "catcd2ndnm") ?? "")) return [];
    const candidate = submit(storeKey, store, name, `https://${store.domain}/web/product/view.do?prdSeq=${id}`, id);
    return candidate ? [candidate] : [];
  });
  for (const node of tree) {
    if (sitemap ? node.nodeName !== "loc" : node.nodeName !== "a") continue;
    const url = urlWithHost(sitemap ? textOf(node) : attr(node, "href"), store.domain, sitemap);
    if (!url) continue;
    const descendants = sitemap ? [] : Array.from(walk(node));
    const img = descendants.find(child => child.nodeName === "img" && attr(child, "alt"));
    const display = descendants.find(child => /(?:^|\s)(?:item_name|prd-name)(?:\s|$)/.test(attr(child, "class") ?? ""));
    let image = officialListingImage(attr(img, "ec-data-src") || attr(img, "data-src") || attr(img, "src"), store.domain);
    let rawName = textOf(display) || attr(img, "alt") || "", id, sourceUrl;
    if (["glowishere", "carenology", "drequa"].includes(storeKey) && !sitemap) {
      const titleClass = storeKey === "glowishere" ? "pname" : "name";
      if (!attr(node.parentNode, "class")?.split(/\s+/).includes(titleClass)) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
    }
    if (storeKey === "theskinhouse" && !sitemap) {
      const card = node.parentNode;
      if (!/^eListPrdImage\d+_1$/.test(attr(img, "id") ?? "") || !rawName.startsWith("더스킨하우스 ")) continue;
      const name = Array.from(walk(card?.parentNode)).find(child => attr(child, "class")?.split(/\s+/).includes("name"));
      if (/\+\s*$/u.test(textOf(name))) continue;
      rawName = rawName.replace(/&amp;/gu, "&");
    }
    if (storeKey === "centellian24") {
      if (!attr(node.parentNode, "class")?.split(/\s+/).includes("name")) continue;
      let card = node.parentNode;
      while (card && !/^anchorBoxId_\d+$/.test(attr(card, "id") ?? "")) card = card.parentNode;
      if (!/브랜드\s*:\s*센텔리안24(?=\s|$)/u.test(textOf(card))) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
      if (/쿠션|컨실러|파우더|맥스컷/u.test(rawName)) continue;
    }
    if (storeKey === "labcle") {
      if (!attr(node.parentNode, "class")?.split(/\s+/).includes("name")) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
    }
    if (storeKey === "easydew") {
      if (!attr(node.parentNode, "class")?.split(/\s+/).includes("name")) continue;
      let card = node.parentNode;
      while (card && !/^anchorBoxId_\d+$/.test(attr(card, "id") ?? "")) card = card.parentNode;
      const contents = Array.from(walk(card));
      const identity = contents.find(child => attr(child, "class")?.split(/\s+/).includes("display실상품명"));
      rawName = identity ? textOf(identity).replace(/^실상품명\s*:\s*/u, "") : textOf(node).replace(/^상품명\s*:\s*/u, "");
      const photo = contents.find(child => child.nodeName === "img" && /^eListPrdImage\d+_\d+$/.test(attr(child, "id") ?? ""));
      image = officialListingImage(attr(photo, "src"), store.domain);
    }
    if (["ariul", "glowpool"].includes(storeKey) && !sitemap) {
      // These Cafe24 cards link to the same SKU from an action icon and its actual photo.
      if (!/^eListPrdImage\d+_\d+$/.test(attr(img, "id") ?? "")) continue;
      rawName = attr(img, "alt") ?? "";
    }
    if (["dermora", "droracle", "bioturm", "bioderma", "physiogel", "kioskin"].includes(storeKey)) {
      if (!attr(node.parentNode, "class")?.split(/\s+/).includes("name")) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
      let card = node.parentNode;
      while (card && !/^anchorBoxId_\d+$/.test(attr(card, "id") ?? "")) card = card.parentNode;
      const photo = Array.from(walk(card)).find(child => child.nodeName === "img" &&
        (/^eListPrdImage\d+_\d+$/.test(attr(child, "id") ?? "") ||
          (storeKey === "dermora" && attr(child, "alt")?.startsWith("더모라"))));
      image = officialListingImage(attr(photo, "ec-data-src") || attr(photo, "src"), store.domain);
    }
    if (storeKey === "sonatural") {
      if (!attr(node, "class")?.split(/\s+/).includes("title")) continue;
      rawName = textOf(node);
      const photo = Array.from(walk(node.parentNode)).find(child => child.nodeName === "img" &&
        attr(child.parentNode, "class")?.split(/\s+/).includes("figure"));
      image = officialListingImage(attr(photo, "src"), store.domain);
    }
    if (storeKey === "yadah") {
      if (attr(node.parentNode, "data-tc-product-card-name") == null) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "")
        .replace(/^\[(?:얼리\s*)?블프[^\]]*\]\s*/u, "")
        .replace(/\s*\|.*$/u, "")
        .replace(/\s+(?:비건 원스텝 딥클렌징|미백 주름개선 탄력 보습)$/u, "");
      let card = node.parentNode;
      while (card && attr(card, "data-tc-product-card") == null) card = card.parentNode;
      const thumbnail = Array.from(walk(card)).find(child => attr(child, "data-tc-product-card-image") != null);
      const photo = Array.from(walk(thumbnail)).find(child => child.nodeName === "img");
      image = officialListingImage(attr(photo, "src"), store.domain);
    }
    if (storeKey === "paparecipe") {
      if (!attr(node.parentNode, "class")?.split(/\s+/).includes("sp__product_title_247")) continue;
      rawName = textOf(node);
      const card = node.parentNode?.parentNode?.parentNode;
      const photo = Array.from(walk(card)).find(child => child.nodeName === "img" &&
        attr(child.parentNode, "class")?.split(/\s+/).includes("sp__product_image"));
      image = officialListingImage(attr(photo, "src"), store.domain);
    }
    if (storeKey === "banobagi" || storeKey === "onething") {
      if (!attr(node.parentNode, "class")?.split(/\s+/).includes("name")) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
      let card = node.parentNode;
      while (card && card.nodeName !== "li") card = card.parentNode;
      const photo = Array.from(walk(card)).find(child => child.nodeName === "img" && /^eListPrdImage\d+_\d+$/.test(attr(child, "id") ?? ""));
      image = officialListingImage(attr(photo, "src"), store.domain);
    }
    if (storeKey === "frankly" || storeKey === "klairs") {
      if (!img) continue;
      let card = node.parentNode;
      while (card && !/^anchorBoxId_\d+$/.test(attr(card, "id") ?? "")) card = card.parentNode;
      const title = Array.from(walk(card)).find(child => child.nodeName === "strong" && attr(child, "class")?.split(/\s+/).includes("name"));
      if (!title) continue;
      rawName = textOf(title).replace(/^상품명\s*:\s*/u, "");
    }
    if (storeKey === "heimish") {
      const id = attr(node, "name")?.match(/^anchorBoxName_(\d+)$/)?.[1];
      if (!id || url.searchParams.get("product_no") !== id) continue;
      let card = node.parentNode;
      while (card && attr(card, "id") !== `anchorBoxId_${id}`) card = card.parentNode;
      const title = Array.from(walk(card)).find(child => attr(child, "class")?.split(/\s+/).includes("name"));
      if (!title) continue;
      rawName = textOf(title);
    }
    if (storeKey === "somebymi") {
      if (attr(node, "spec") !== "prd_name") continue;
      rawName = textOf(node);
    }
    if (storeKey === "ninewishes") {
      const title = descendants.find(child => child.nodeName === "div" && attr(child, "class")?.split(/\s+/).includes("name"));
      if (!title) continue;
      rawName = textOf(title);
    }
    if (storeKey === "kaine") {
      const title = descendants.find(child => child.nodeName === "strong" && attr(child, "class")?.split(/\s+/).includes("name"));
      if (!title) continue;
      const summary = descendants.find(child => child.nodeName === "li" && /^상품요약정보\s*:/u.test(textOf(child)));
      const size = textOf(summary).replace(/^상품요약정보\s*:\s*/u, "");
      rawName = textOf(title).replace(/^상품명\s*:\s*/u, "");
      if (/^\d+(?:\.\d+)?\s*(?:ml|g)$/iu.test(size)) rawName += ` ${size}`;
    }
    if (storeKey === "nacific") {
      const title = descendants.find(child => child.nodeName === "strong" && attr(child, "class")?.split(/\s+/).includes("name"));
      if (!title) continue;
      rawName = textOf(title).replace(/^상품명\s*:\s*/u, "");
    }
    if (storeKey === "banila") {
      const title = descendants.find(child => child.nodeName === "p" && attr(child, "class")?.split(/\s+/).includes("name"));
      if (!title) continue;
      rawName = textOf(title);
    }
    if (storeKey === "vt" && !sitemap) {
      if (!/(?:^|\s)name(?:\s|$)/.test(attr(node, "class") ?? "")) continue;
      rawName = textOf(node);
    }
    if (storeKey === "snature") {
      if (!/(?:^|\s)df-prl-name(?:\s|$)/.test(attr(node, "class") ?? "")) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
    }
    if (storeKey === "drceuracle") {
      const title = descendants.find(child => /(?:^|\s)prdName(?:\s|$)/.test(attr(child, "class") ?? ""));
      if (!title) continue;
      rawName = textOf(title);
    }
    if (["rdrd", "dweather", "zipiderm", "curealoe"].includes(storeKey) && !sitemap) {
      if (!/(?:^|\s)name(?:\s|$)/.test(attr(node.parentNode, "class") ?? "")) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
    }
    if (storeKey === "primera" && !sitemap) {
      const title = descendants.find(child => /(?:^|\s)title(?:\s|$)/.test(attr(child, "class") ?? ""));
      const volume = descendants.find(child => attr(child, "rel") === "용량");
      if (title) rawName = [textOf(title), textOf(volume)].join(" ").trim();
    }
    if (["klavuu", "tyf", "huxley", "bonamedusa", "urang", "miguhara", "blab", "ongredients", "onedaysyou", "biodance", "pcalm", "lagom", "bonajour", "jmsolution", "jumiso", "drplinus"].includes(storeKey)) {
      if (!(storeKey === "drplinus" && sitemap) && !/(?:^|\s)name(?:\s|$)/.test(attr(node.parentNode, "class") ?? "")) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "").replace(/^JMsolution\s+(?=제이엠솔루션)/iu, "");
    }
    if (storeKey === "dominas" && !sitemap) {
      if (!/(?:^|\s)name(?:\s|$)/u.test(attr(node.parentNode, "class") ?? "")) continue;
      rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
    }
    if (storeKey === "logicallyskin" && !sitemap) {
      const title = node.parentNode;
      if (title?.nodeName !== "strong" || !attr(title, "class")?.split(/\s+/).includes("name")) continue;
      const englishName = children(title.parentNode).find(child => attr(child, "class")?.split(/\s+/).includes("eng_name"));
      const size = textOf(englishName).split("/").map(part => part.trim()).find(part => /^\d+(?:\.\d+)?\s*(?:ml|g)$/iu.test(part));
      rawName = [textOf(node), size].filter(Boolean).join(" ");
    }
    if (store.type === "cafe") {
      const m = url.pathname.match(/^\/product\/([^/]+)\/(\d+)(?:\/|$)/);
      if (!m) {
        const numericId = url.searchParams.get("product_no");
        if (!rawName && /(?:^|\s)(?:name|prd-name|product-name)(?:\s|$)/.test(attr(node.parentNode, "class") ?? "")) {
          rawName = textOf(node).replace(/^상품명\s*:\s*/u, "");
        }
        if (sitemap || url.pathname !== "/product/detail.html" || !/^\d{1,12}$/.test(numericId ?? "") ||
          !rawName || (storeKey !== "blab" && !/[가-힣]/.test(rawName))) continue;
        id = numericId;
        sourceUrl = `https://${store.domain}/product/detail.html?product_no=${id}`;
      } else {
        id = m[2];
        let slug;
        try { slug = decodeURIComponent(m[1]).replace(/-/g, " "); } catch { continue; }
        // Product links can contain image alt text like “thumb.” The official slug still carries the readable listing name.
        if (storeKey === "vt" && sitemap && /레티\s*에이|레티날/u.test(slug)) continue;
      if ((storeKey !== "blab" && !/[가-힣]/.test(rawName)) || rawName.length > 110 || /제품 이미지|제품 사진|사용감|돕는|상세 이미지/.test(rawName)) rawName = slug;
        sourceUrl = `https://${store.domain}/product/${m[1]}/${id}/`;
      }
    } else {
      const [path, key] = store.type === "godo" ? ["/goods/goods_view.php", "goodsNo"] : ["/shop/shopdetail.html", "branduid"];
      if (url.pathname !== path || !/^\d{1,12}$/.test(url.searchParams.get(key) ?? "")) continue;
      id = url.searchParams.get(key);
      sourceUrl = `https://${store.domain}${path}?${key}=${id}`;
    }
    if (rawName) {
      if (!sitemap && store.type === "cafe" && !image) {
        let card = node.parentNode;
        while (card && attr(card, "id") !== `anchorBoxId_${id}`) card = card.parentNode;
        if (card) {
          const thumbnail = Array.from(walk(card)).find(child => {
            if (child.nodeName !== "a") return false;
            const linked = urlWithHost(attr(child, "href"), store.domain, true);
            return linked?.pathname === url.pathname && linked.searchParams.get("product_no") === url.searchParams.get("product_no") &&
              Array.from(walk(child)).some(element => element.nodeName === "img");
          });
          const photo = thumbnail && Array.from(walk(thumbnail)).find(element => element.nodeName === "img");
          image = officialListingImage(attr(photo, "ec-data-src") || attr(photo, "data-src") || attr(photo, "src"), store.domain);
        }
      }
      const candidate = submit(storeKey, store, rawName, sourceUrl, id, image);
      if (candidate) candidates.push(candidate);
    }
  }
  return candidates;
}

const decodeBody = (buffer, store) => new TextDecoder(store.encoding ?? (store.type === "makeshop" ? "euc-kr" : "utf-8")).decode(buffer);

export function allowsPublicCatalogPath(robots, path) {
  let agents = [], directives = false;
  const rules = [];
  for (const line of robots.split(/\r?\n/)) {
    const match = line.split("#")[0].trim().match(/^(user-agent|allow|disallow|crawl-delay)\s*:\s*(.*)$/i);
    if (!match) continue;
    const [, rawType, value] = match;
    const type = rawType.toLowerCase();
    if (type === "user-agent") {
      if (directives) { agents = []; directives = false; }
      agents.push(value.toLowerCase());
    } else {
      directives = true;
      if (agents.includes("*") && value && type !== "crawl-delay") {
        const end = value.endsWith("$");
        const literal = end ? value.slice(0, -1) : value;
        const pattern = literal.split("*").map(x => x.replace(/[|\\{}()[\]^$+?.]/g, "\\$&")).join(".*");
        if (new RegExp("^" + pattern + (end ? "$" : "")).test(path)) rules.push({ type, length: literal.replaceAll("*", "").length });
      }
    }
  }
  rules.sort((a, b) => b.length - a.length || Number(b.type === "allow") - Number(a.type === "allow"));
  return rules[0]?.type !== "disallow";
}

const pageParameters = ["page", "pageNo", "pageIndex", "currentPage", "curPage"];
const pageParameter = name => pageParameters.some(key => key.toLowerCase() === name.toLowerCase());
const queryPath = url => url.pathname + url.search;
const sitemapPath = url => /^\/.+\.xml$/i.test(url.pathname) && !url.search;

function listingScope(url) {
  const params = new URLSearchParams(url.search);
  for (const name of [...params.keys()]) if (pageParameter(name)) params.delete(name);
  const category = /^\/category\/[^/]+\/(\d+)\/?$/.exec(url.pathname)?.[1];
  if (category) params.set("cate_no", category);
  if (category || /^\/product\/list(?:_thumb)?\.html$/.test(url.pathname)) params.delete("sort_method");
  if (url.pathname === "/shop/shopbrand.html") {
    for (const key of ["sort", "viewtype"]) params.delete(key);
    if (["N", "Y"].includes(params.get("type"))) params.delete("type");
  }
  params.sort();
  return `${category ? "/product/list.html" : url.pathname}?${params}`;
}

function catalogLink(input, current, includeHttp = false) {
  if (!input?.trim()) return null;
  try {
    const url = new URL(input, current);
    if (url.hostname !== current.hostname || url.username || url.password || url.port || url.hash) return null;
    return url.protocol === "https:" || (includeHttp && url.protocol === "http:") ? url : null;
  } catch { return null; }
}

export function catalogPageLinks(source, current, sitemap) {
  const document = Array.from(walk(parse5.parse(source)));
  const extra = new Set();
  if (sitemap) {
    const index = /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[^]*?-->\s*)*<sitemapindex(?:\s|>)/i.test(source);
    if (!index) return { extra, sitemapIndex: false, unresolved: !/<urlset(?:\s|>)/i.test(source) };
    let unresolved = false;
    for (const node of document) {
      if (node.nodeName !== "loc" || node.parentNode.nodeName !== "sitemap") continue;
      const child = catalogLink(textOf(node), current, true);
      if (child && sitemapPath(child)) extra.add(queryPath(child));
      else unresolved = true;
    }
    return { extra, sitemapIndex: true, unresolved: unresolved || !extra.size };
  }
  const scope = listingScope(current);
  let unresolved = false;
  for (const node of document) {
    if (node.nodeName !== "a" && node.nodeName !== "link" && node.nodeName !== "button") continue;
    const href = attr(node, "href");
    const next = /(?:^|\s)next(?:\s|$)/i.test(attr(node, "rel") ?? "") ||
      /^(?:다음(?:\s*페이지)?|더 보기|더보기|next(?: page)?|load more)$/iu.test(
        (attr(node, "aria-label") || attr(node, "title") || textOf(node)).trim());
    const url = catalogLink(href, current);
    const page = url && [...url.searchParams].filter(([name]) => pageParameter(name));
    if (page?.length === 1 && /^[1-9]\d{0,5}$/.test(page[0][1]) && listingScope(url) === scope) {
      extra.add(queryPath(url));
    } else if (next && attr(node, "disabled") === undefined && attr(node, "aria-disabled") !== "true") {
      const endOfList = href === "#none" && !attr(node, "onclick") && children(node.parentNode).some(sibling =>
        sibling !== node && (attr(sibling, "class") ?? "").split(/\s+/).includes("last") && attr(sibling, "href") === "#none");
      if (!endOfList && (!url || listingScope(url) === scope)) unresolved = true;
    }
  }
  return { extra, unresolved };
}

export async function collectStoreCatalog(key, store, readPage, robots, onDiscontinued, deferred = []) {
  const origin = `https://${store.domain}`;
  const queue = [...store.paths];
  const configured = new Set(queue.map(([, path]) => path));
  const seen = new Set(configured);
  const products = new Map();
  const coverage = { checkedPages: 0, usefulPages: 0, emptyPages: [], blockedPaths: [],
    unavailablePaths: [], unsupportedPaths: [], deferredPaths: [] };
  const scopes = new Set(store.paths.map(([, path]) => listingScope(new URL(path, origin))));
  const allowsSitemaps = store.listOnly !== true && store.paths.some(([kind]) => kind === "site");
  const addPage = (path, sitemap) => {
    if (seen.has(path)) return;
    seen.add(path);
    const item = [`${sitemap ? "site" : "page"}-${createHash("sha256").update(path).digest("hex").slice(0, 16)}`, path];
    if (queue.length < configured.size + 40) queue.push(item);
    else coverage.deferredPaths.push(path);
  };
  for (const path of deferred) {
    const link = typeof path === "string" && path.startsWith("/") && catalogLink(path, new URL(origin));
    if (!link) continue;
    if (allowsSitemaps && sitemapPath(link)) addPage(queryPath(link), true);
    else if (scopes.has(listingScope(link)) && [...link.searchParams.keys()].some(pageParameter)) addPage(queryPath(link), false);
  }
  if (robots && store.type === "cafe" && allowsSitemaps) {
    for (const match of robots.matchAll(/^\s*sitemap\s*:\s*(\S+)\s*$/gim)) {
      const sitemap = catalogLink(match[1], new URL(origin), true);
      if (sitemap && sitemapPath(sitemap)) addPage(queryPath(sitemap), true);
      else coverage.unsupportedPaths.push("robots.txt sitemap directive");
    }
  }
  for (const [kind, path] of queue) {
    if (robots && !allowsPublicCatalogPath(robots, path)) {
      coverage.blockedPaths.push(path);
      continue;
    }
    const source = await readPage(kind, path);
    if (source === null) {
      coverage.unavailablePaths.push(path);
      continue;
    }
    coverage.checkedPages++;
    const sitemap = kind === "site" || kind.startsWith("site-");
    const follow = catalogPageLinks(source, new URL(path, origin), sitemap);
    if (follow.unresolved) coverage.unsupportedPaths.push(path);
    for (const child of follow.extra) addPage(child, sitemap);
    if (follow.sitemapIndex) continue;
    const found = extractOfficialListings(source, key, store, sitemap, onDiscontinued);
    if (found.length) coverage.usefulPages++;
    else coverage.emptyPages.push(path);
    for (const product of found) {
      const current = products.get(product.id);
      if (current) {
        const useCurrentName = key === "dominas" && sitemap;
        products.set(product.id, { ...(!useCurrentName && (product.volume || !current.volume) ? product : current),
          ...((product.image || current.image) && { image: product.image || current.image }) });
      } else products.set(product.id, product);
    }
  }
  coverage.fetchedListings = products.size;
  coverage.listedPathsExhausted = coverage.usefulPages > 0 &&
    ![coverage.blockedPaths, coverage.unavailablePaths, coverage.unsupportedPaths, coverage.deferredPaths].some(paths => paths.length);
  return { products, coverage };
}

async function main() {
  const input = process.argv[2];
  if (!input) throw new Error("Usage: node scripts/sync-official-routine-catalog.mjs <html-cache-dir> [--fetch]");
  const refresh = process.argv.includes("--fetch");
  const scheduled = process.argv.includes("--scheduled");
  const output = process.env.ROUTINE_CATALOG_OUTPUT ?? "src/data/routineLookupExpansion.json";
  await mkdir(input, { recursive: true });
  const existing = JSON.parse(await readFile("src/data/routineLookupProducts.json", "utf8")).products;
  const prior = await readFile(process.env.ROUTINE_CATALOG_PREVIOUS ?? "src/data/routineLookupExpansion.json", "utf8").then(JSON.parse);
  const lastDiscovery = process.env.ROUTINE_CATALOG_PRIOR_DISCOVERY
    ? JSON.parse(await readFile(process.env.ROUTINE_CATALOG_PRIOR_DISCOVERY, "utf8")) : {};
  const lastFormula = process.env.ROUTINE_CATALOG_PRIOR_FORMULA
    ? JSON.parse(await readFile(process.env.ROUTINE_CATALOG_PRIOR_FORMULA, "utf8")) : {};
  const gate = createCrawlGate(lastDiscovery.cooldowns, lastFormula.cooldowns);
  const knownIds = new Set(existing.map(p => p.id));
  const knownNames = new Set(existing.map(p => entryKey(p)));
  const durable = scheduled && !process.argv.some(arg => arg.startsWith("--brands=")) && Boolean(process.env.CATALOG_CHECKPOINT_REF);
  const products = new Map([...prior.products, ...(durable ? lastDiscovery.products ?? [] : [])].map(p => [p.id, p]));
  const brands = { ...prior.brands, ...(durable ? lastDiscovery.brands : {}) };
  const discontinued = new Map([...(prior.discontinued ?? []), ...(durable ? lastDiscovery.discontinued ?? [] : [])].map(p => [p.id, p]));
  const coverageByBrand = durable ? { ...lastDiscovery.coverage } : {};
  const completed = new Set(durable && lastDiscovery.resume?.incomplete ? lastDiscovery.resume.completed : []);
  const checkpoint = createCatalogCheckpoint(output, "discovery", durable ? process.env.CATALOG_CHECKPOINT_REF : "");
  let sinceSave = 0;
  const deadline = Date.now() + 25 * 60 * 1000;
  const date = process.env.ROUTINE_CATALOG_DATE ?? new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  const selection = process.argv.find(arg => arg.startsWith("--brands="))?.slice(9).split(",");
  const catalogStores = await loadCatalogStores(stores);
  if (selection?.some(key => !Object.hasOwn(catalogStores, key))) throw new Error("Unknown brand in --brands");
  const storesByHost = new Map();
  for (const [key, store] of Object.entries(catalogStores)) {
    if (selection && !selection.includes(key)) continue;
    if (completed.has(key)) continue;
    const host = store.domain.toLowerCase().replace(/^(?:www|m)\./, "");
    const hostStores = storesByHost.get(host) ?? [];
    hostStores.push([key, store]);
    storesByHost.set(host, hostStores);
  }
  const queue = [...storesByHost.values()];
  const workerCount = Math.min(queue.length, scheduled ? boundedInt(process.env.CATALOG_WORKERS, 12, 32) : 4);
  const startedAt = Date.now();
  const collectBrand = async ([key, store]) => {
    let robots = "";
    if (scheduled) {
      try {
        const url = `https://${store.domain}/robots.txt`;
        robots = (await gate.request(url, headers => exec("curl", ["-fsS", "--proto", "=https", "--max-time", "10", ...headers, "-A", "DearSinceCatalog/1.0", url], { maxBuffer: 100000 }))).stdout;
      }
      catch { /* An unavailable permission file cannot enable a scheduled crawl. */ }
      if (!/^\s*(user-agent|sitemap)\s*:/im.test(robots)) {
        coverageByBrand[key] = { name: store.brand, listedPathsExhausted: false, reason: "robots_unavailable_or_unrecognized" };
        console.log(`${store.brand}: robots unavailable or unrecognized; skipped`);
        return;
      }
    }
    const readPage = async (kind, path) => {
      const file = resolve(input, `${key}-${kind}`);
      const url = `https://${store.domain}${path}`;
      if ((durable && Date.now() >= deadline) || !gate.allowed(url)) return null;
      if (scheduled) await new Promise(resolve => setTimeout(resolve, 5000));
      if (refresh) {
        try { await gate.request(url, headers => exec("curl", ["-fsS", "--proto", "=https", "--max-time", "19", "--max-filesize", "10000000", ...headers,
          ...(scheduled ? ["-A", "DearSinceCatalog/1.0"] : []), "-o", file + ".new", "--", url]));
          await writeFile(file, await readFile(file + ".new")); }
        catch { return null; }
      }
      return readFile(file).then(b => decodeBody(b, store)).catch(() => null);
    };
    const { products: fresh, coverage } = await collectStoreCatalog(key, store, readPage, robots,
      product => discontinued.set(product.id, product), [...(lastDiscovery.coverage?.[key]?.deferredPaths ?? []), ...(lastDiscovery.coverage?.[key]?.unavailablePaths ?? [])]);
    coverageByBrand[key] = { name: store.brand, ...coverage };
    if (!Object.hasOwn(stores, key) && !prior.brands?.[key]?.officialCatalogUrl && fresh.size < 2) {
      console.log(`${store.brand}: candidate pending, ${fresh.size} usable skincare listings`);
      return;
    }
    if (coverage.usefulPages) {
      const byName = new Set();
      let added = 0;
      for (const p of fresh.values()) {
        const name = entryKey(p);
        if (knownIds.has(p.id) || knownNames.has(name) || byName.has(name)) continue;
        byName.add(name);
        products.set(p.id, { ...p, image: p.image ?? products.get(p.id)?.image });
        added++;
      }
      brands[key] = { name: store.brand, checkedAt: date, usefulPages: coverage.usefulPages, fetchedListings: fresh.size };
      console.log(`${store.brand}: ${fresh.size} product listings, ${added} after current lookup dedupe, ${coverage.checkedPages} checked pages, linked paths ${coverage.listedPathsExhausted ? "exhausted" : "incomplete"}`);
    } else console.log(`${store.brand}: no usable official list`);
  };
  // Brands sharing a storefront run sequentially to preserve its request pacing.
  await Promise.all(Array.from({ length: workerCount }, async () => {
    for (let hostStores; (hostStores = queue.shift()); ) {
      for (const brand of hostStores) {
        if (durable && Date.now() >= deadline) return;
        await collectBrand(brand);
        if (!durable || Date.now() < deadline) completed.add(brand[0]);
        if (durable && ++sinceSave % 10 === 0) await checkpoint(snapshot(true));
      }
    }
  }));
  console.log(`Official crawl: ${storesByHost.size} storefront hosts, ${workerCount} workers, ${Math.round((Date.now() - startedAt) / 1000)}s.`);
  function snapshot(incomplete) {
  const canonical = new Map();
  for (const p of products.values()) {
    if (discontinued.has(p.id) || employeeOffer(p) || getAdultFacialScopeIssue(p)) continue;
    const key = entryKey(p);
    if (!knownIds.has(p.id) && !knownNames.has(key) && !canonical.has(key)) canonical.set(key, p);
  }
  const list = [...canonical.values()].sort((a, b) => a.id.localeCompare(b.id, "en"));
  return { market: "KR", checkedAt: date,
    provenance: "official_listing_identity_only", discontinued: [...discontinued.values()],
    coverage: Object.fromEntries(Object.entries(coverageByBrand).sort()),
    brands: Object.fromEntries(Object.entries(brands).sort()), products: list,
    ...(durable && { cooldowns: gate.snapshot(), resume: { incomplete, completed: [...completed] } }) };
  }
  const incomplete = durable && Object.keys(catalogStores).some(key => !completed.has(key));
  const state = snapshot(incomplete);
  await checkpoint(state);
  const list = state.products;
  const indexedBrands = new Set(list.map(product => product.brand)).size;
  console.log(`${list.length} official listings across ${indexedBrands} indexed brands (${Object.keys(brands).length} with crawl metadata).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
