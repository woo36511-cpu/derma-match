import verifiedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';
import { getRankedProductCandidates } from './routineRecommendation';

const reviewedCases = [
  {
    "id": "listed:e841a7725722cec378a86f78",
    "name": "엠도씨 릴리프 폼 클렌징 150g",
    "category": "cleanser",
    "rankCategory": "cleanser",
    "volume": "150g",
    "count": 28,
    "hash": 3411694811,
    "sourceUrl": "https://shinsegaemall.ssg.com/item/itemView.ssg?itemId=1000815541027&salestrNo=6005&siteNo=6004"
  },
  {
    "id": "listed:82b94c90d0d1ab0ebb4d377a",
    "name": "엠도씨 릴리프 이지 투 폼 클렌징 300ml",
    "category": "cleanser",
    "rankCategory": "cleanser",
    "volume": "300ml",
    "count": 37,
    "hash": 1622518119,
    "sourceUrl": "https://www.skinrx.co.kr/Shop/ViewProduct.asp?ca=39&czone=&itemcd=800351043&mcd=M12451954"
  },
  {
    "id": "listed:8ecacb528b7f5c153590a7c1",
    "name": "엠도씨 멘진 앰플 크림 50g",
    "category": "moisturizer",
    "rankCategory": "cream",
    "volume": "50g",
    "count": 54,
    "hash": 2645287658,
    "sourceUrl": "https://www.skinrx.co.kr/Shop/ViewProduct.asp?itemcd=800351041&mcode=main_b_product"
  }
];

test.each(reviewedCases)('publishes the reviewed MdoC formula for $id without granting recommendation eligibility', ({
  id, name, category, rankCategory, volume, count, hash: expectedHash, sourceUrl,
}) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name, category, volume, listingOnly: true });
  expect(searchRoutineProducts(name).matches.map(product => product.id)).toContain(id);
  const formula = readOfficialFormula(null, item);
  expect(formula).toBe(verifiedFormulas[id]);
  expect(formula).toMatchObject({ category, volume, sourceUrl });
  expect(formula.ingredients).toHaveLength(count);
  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(expectedHash);
  expect(getRankedProductCandidates(rankCategory, 10).map(candidate => candidate.id)).not.toContain(id);
});

test('does not borrow a reviewed MdoC formula across another size or the held serum', () => {
  const cleanser = getRoutineLookupProduct('listed:e841a7725722cec378a86f78');
  const serum = getRoutineLookupProduct('listed:4937b1af2b4fc989d733944c');
  expect(readOfficialFormula(null, { ...cleanser, volume: '300g' })).toBeNull();
  expect(readOfficialFormula(null, serum)).toBeNull();
});
