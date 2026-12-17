import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getRoutineLookupProduct } from './routineLookup';

const reviewed = [
  {
    id: 'listed:bd9792273af89cb8a267bd25',
    name: '앰플엔 퓨리파잉샷 호박효소 파우더 클렌저',
    volume: '50g',
    sourceProductId: 'FCXG060500',
    officialUrl: 'https://coreanamall.com/sp/products/view/FCXG060500',
    ingredients: [
      '옥수수전분',
      '소듐코코일이세티오네이트',
      '소듐라우로일글루타메이트',
      '다이글리세린',
      '락토바실러스/호박발효추출물(10ppm)',
      '탱자추출물',
      '푸른연꽃추출물',
      '류코노스톡/무발효여과물',
      '시트릭애씨드',
      '알란토인',
      '말토덱스트린',
      '파파인',
      '정제수',
      '글리세린',
      '부틸렌글라이콜',
      '브로멜라인',
    ],
  },
  {
    id: 'listed:461e3f24c6aace7e913c7704',
    name: '앰플엔 퓨리파잉샷 크림 클렌저',
    volume: '150ml',
    sourceProductId: 'FCXG060102',
    officialUrl: 'https://coreanamall.com/products/view/FCXG060102',
    ingredients: [
      '정제수',
      '스테아릭애씨드',
      '글리세린',
      '폴리쿼터늄-7',
      '피이지-8',
      '미리스틱애씨드',
      '포타슘하이드록사이드',
      '코카미도프로필베타인',
      '라우릭애씨드',
      '솔비톨',
      '포타슘코코일글리시네이트',
      '포타슘코코에이트',
      '글리세릴스테아레이트',
      '소듐라우로일글루타메이트',
      '탱자추출물',
      '알부민추출물',
      '푸른연꽃추출물',
      '다이프로필렌글라이콜',
      '아이소프로필미리스테이트',
      '메틸다이하이드로자스모네이트',
      '메틸렌다이옥시페닐메틸프로판알',
      '멕시칸주니퍼오일',
      '오렌지껍질오일',
      '사이클라멘알데하이드',
      '베르가모트오일',
      '감마-운데카락톤',
      '3-헥센올',
      '화산재',
      '다이소듐이디티에이',
      '페네틸알코올',
    ],
  },
];

test.each(reviewed)('publishes the verified domestic formula for $name without adding a recommendation product', candidate => {
  const item = getRoutineLookupProduct(candidate.id);
  expect(item).toMatchObject({
    id: candidate.id,
    name: candidate.name,
    brand: '앰플엔',
    category: 'cleanser',
    volume: candidate.volume,
    sourceProductId: candidate.sourceProductId,
  });

  const formula = readOfficialFormula(null, item);
  expect(formula).toMatchObject({
    name: candidate.name,
    category: 'cleanser',
    volume: candidate.volume,
    sourceUrl: candidate.officialUrl,
    evidenceUrl: candidate.officialUrl,
    hydrationSignal: false,
  });
  expect(formula.ingredients).toEqual(candidate.ingredients);
  expect(products.some(product => product.id === candidate.id)).toBe(false);
});
