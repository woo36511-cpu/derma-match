import verifiedFormulas from '../data/verifiedRoutineFormulas.json';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';
import { getRankedProductCandidates } from './routineRecommendation';

const reviewedCases = [
  {
    id: 'listed:cfcda5f902be2f21580a1e05',
    name: '[탄력광채] 넘버즈인 9번 나드 바이오 리프팅 원액 에센스 50ml',
    category: 'serum',
    volume: '50ml',
    sourceUrl: 'https://numbuzin.com/product/9%EB%B2%88-nad-bio-%EB%A6%AC%ED%94%84%ED%8C%85-%EC%9B%90%EC%95%A1-%EC%97%90%EC%84%BC%EC%8A%A4-50ml/59/',
    ingredientCount: 120,
    ingredientHash: 1212353057,
    formulaName: '넘버즈인 9번 nad bio 리프팅 원액 에센스',
  },
  {
    id: 'listed:3337e54aefb40d4316e58b80',
    name: '넘버즈인 2번 로즈 PDRN 콜라겐 플럼핑 세럼 투엑스 30ml',
    category: 'serum',
    volume: '30ml',
    sourceUrl: 'https://www.numbuzin.com/product/2%EB%B2%88-2x-%EB%A1%9C%EC%A6%88-pdrn-%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%94%8C%EB%9F%8D%ED%95%91-%EC%84%B8%EB%9F%BC-30ml/143/category/56/display/1/',
    evidenceUrl: 'https://www.numbuzin.com/product/2%EB%B2%88-2x-%EB%A1%9C%EC%A6%88-pdrn-%EC%BD%9C%EB%9D%BC%EA%B2%90-%ED%94%8C%EB%9F%8D%ED%95%91-%EC%84%B8%EB%9F%BC-30ml/143/category/56/display/1/',
    ingredientCount: 67,
    ingredientHash: 1980113140,
  },
];

test.each(reviewedCases)('publishes the reviewed domestic formula under $id without granting recommendation eligibility', ({
  id,
  name,
  category,
  volume,
  sourceUrl,
  evidenceUrl,
  ingredientCount,
  ingredientHash,
  formulaName,
}) => {
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, name, category, volume });
  expect(searchRoutineProducts(name).matches.map(product => product.id)).toContain(id);

  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({ name: formulaName ?? name, category, volume, sourceUrl });
  expect(formula.evidenceUrl).toBe(evidenceUrl);
  expect(formula.ingredients).toHaveLength(ingredientCount);

  let hash = 2166136261;
  const serialized = JSON.stringify(formula.ingredients);
  for (let i = 0; i < serialized.length; i += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  expect(hash).toBe(ingredientHash);

  expect(getRankedProductCandidates('serum', 10).map(candidate => candidate.id)).not.toContain(id);
});

test('keeps the unverified 500ml Ninewishes option searchable without borrowing the 150ml formula', () => {
  const id = 'listed:b57c5ad40ed7905b54c14e49';
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({
    id,
    name: '[100시간수분지속/대용량] 나인위시스 비건 하이드라 앰플 토너 500ml',
    category: 'toner',
    listingOnly: true,
    formulaVerified: false,
  });
  expect(searchRoutineProducts(item.name).matches.map(product => product.id)).toContain(id);
  expect(readOfficialFormula(null, item)).toBeNull();
});

test('preserves the reviewed base cream record and leaves the gift-set listed ID unverified', () => {
  const baseId = 'lookup:numbuzin:26';
  const giftId = 'listed:a16e293033b970cbb25f20a9';
  const base = getRoutineLookupProduct(baseId);
  const gift = getRoutineLookupProduct(giftId);

  expect(base).toMatchObject({ brand: '넘버즈인', category: 'moisturizer' });
  expect(verifiedFormulas[baseId]).toMatchObject({ category: 'moisturizer', volume: '80ml' });
  expect(verifiedFormulas[baseId].ingredients).toHaveLength(59);
  expect(gift).toMatchObject({
    id: giftId,
    name: '[수딩진정] 넘버즈인 1번 판토텐산 액티브 수딩크림 80ml 기획',
    category: 'moisturizer',
    listingOnly: true,
    formulaVerified: false,
  });
  expect(searchRoutineProducts(gift.name).matches.map(product => product.id)).toContain(giftId);
  expect(readOfficialFormula(null, gift)).toBeNull();
  expect(getRankedProductCandidates('cream', 10).map(candidate => candidate.id)).not.toContain(giftId);
});

test('retains the official NAD lookup and its exact domestic formula on the existing listed ID', () => {
  const id = 'listed:cfcda5f902be2f21580a1e05';
  const officialId = 'lookup:numbuzin:59';
  const item = getRoutineLookupProduct(id);
  expect(item).toMatchObject({ id, formulaLookupId: officialId });
  expect(getRoutineLookupProduct(officialId)).toEqual(item);
  expect(readOfficialFormula(null, item)).toBe(verifiedFormulas[officialId]);
});
