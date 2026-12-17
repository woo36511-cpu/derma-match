import { readOfficialFormula } from "../services/officialCosmetics";
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from "./currentRoutineReview";
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from "./routineLookup";
import { getRankedProductCandidates } from "./routineRecommendation";

const products = [
  [
    "listed:8a50ea84810f6e51e9cd7fd6",
    "86",
    "serum",
    "3ml x 24",
    "https://m.capuccinishop.co.kr/product/%EB%89%B4%ED%8A%B8%EB%A6%AC%ED%8B%B0%EB%B8%8C-%EB%A6%AC%EC%A0%9C%EB%84%88%EB%A0%88%EC%9D%B4%ED%8C%85-%EC%95%B0%ED%94%8C/86/category/83/display/1/",
    "https://m.capuccinishop.co.kr/web/product/medium/202605/2420422d6e0387983c431accd1fcc14e.png"
  ],
  [
    "listed:d8b37adabb7d95115ab2a229",
    "84",
    "serum",
    "15ml",
    "https://m.capuccinishop.co.kr/product/%EC%8A%A4%ED%8C%9F-%EB%94%94%EB%AF%B8%EB%8B%88%EC%89%AC/84/category/83/display/1/",
    "https://m.capuccinishop.co.kr/web/product/medium/202605/5dc9bbf727e23c69306081501f1500c6.png"
  ],
  [
    "listed:81e8109368dba62e3bffee71",
    "78",
    "serum",
    "2ml x 24",
    "https://m.capuccinishop.co.kr/product/%EB%A1%9C%EC%96%84%EC%A0%A4%EB%A6%AC-%ED%8E%98%EC%9D%B4%EC%85%9C-%EC%95%B0%ED%94%8C/78/category/83/display/1/",
    "https://m.capuccinishop.co.kr/web/product/medium/202605/08813b5663f67c29156ecb2dcc7107e5.png"
  ],
  [
    "listed:445d2b69a9b41054bad6979e",
    "76",
    "serum",
    "15ml",
    "https://m.capuccinishop.co.kr/product/%EC%8A%A4%ED%8C%9F-sos-%EC%86%94%EB%A3%A8%EC%85%98/76/category/83/display/1/",
    "https://m.capuccinishop.co.kr/web/product/medium/202605/3fa1df33d08d4d83a2c4d534ee059be4.png"
  ],
  [
    "listed:24f3a3d894c389f9bb8ef241",
    "74",
    "moisturizer",
    "200ml",
    "https://m.capuccinishop.co.kr/product/%ED%86%A8%EB%A0%88%EB%9F%B0%EC%8A%A4-%EB%A6%AC%EC%B9%98-%EC%BC%80%EC%96%B4/74/category/83/display/1/",
    "https://m.capuccinishop.co.kr/web/product/medium/202605/e5709d34aaf574dc9a9782d7c9c9e824.png"
  ],
  [
    "listed:662e41ad59157a36e1a5fb93",
    "45",
    "serum",
    "3ml x 24",
    "https://m.capuccinishop.co.kr/product/%EC%9D%B8%ED%85%90%EC%8A%A4-%ED%95%98%EC%9D%B4%EB%93%9C%EB%A0%88%EC%9D%B4%ED%8C%85-%EC%95%B0%ED%94%8C/45/category/83/display/1/",
    "https://m.capuccinishop.co.kr/web/product/medium/202605/4c867e510fe0c0bccfd14984a67b6007.png"
  ]
];

test.each(products)("keeps verified Germaine de Capuccini product %s searchable without recommendation eligibility", (id, sourceProductId, category, volume, listingUrl, image) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, listingUrl, image, category, volume, listingOnly: true, formulaVerified: false });
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 20, false, [category]).matches).toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(getRankedProductCandidates(category, 20).map(candidate => candidate.id)).not.toContain(id);
  expect(readOfficialFormula(null, product)).toBeNull();
});
