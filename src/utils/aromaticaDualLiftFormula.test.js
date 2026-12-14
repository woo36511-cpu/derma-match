import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { exactRoutineLookupProducts, getRoutineLookupProduct } from './routineLookup';

const lookupId = 'listed:8cb8513d372d97fe048a4d99';
const sourceUrl = 'https://aromatica.co/product/detail.html?product_no=2830';
const officialId = 'lookup:aromatica:2830';
const officialUrl = 'https://www.aromatica.co.kr/product/detail.html?product_no=2830';
const domesticIngredients = [
  '정제수',
  '코코-카프릴레이트/카프레이트',
  '글리세린',
  '우레아',
  '스쿠알란',
  '부틸렌글라이콜',
  '베타인',
  '나이아신아마이드',
  '1,2-헥산다이올',
  '프로판다이올',
  '트라넥사믹애씨드',
  '다마스크장미꽃오일',
  '비터오렌지꽃오일',
  '라벤더오일',
  '솔잣나무오일',
  '센티드제라늄꽃오일',
  '광곽향오일',
  '녹나무껍질오일',
  '일랑일랑꽃오일',
  '콜라겐',
  '소듐디엔에이',
  '소듐하이알루로네이트',
  '하이드롤라이즈드소듐하이알루로네이트',
  '카퍼트라이펩타이드-1',
  '아세틸헥사펩타이드-8',
  '팔미토일펜타펩타이드-4',
  '팔미토일테트라펩타이드-7',
  '팔미토일트라이펩타이드-1',
  '동백나무꽃소포',
  '카페인',
  '니코틴아마이드아데닌다이뉴클레오타이드',
  '류코노스톡/무발효여과물',
  '다마스크장미추출물',
  '동백나무꽃추출물',
  '판테놀',
  '풀루란',
  '해바라기씨오일',
  '다이포타슘글리시리제이트',
  '엑토인',
  '젤란검',
  '토코페롤',
  '칸디다 봄비콜라/글루코오스/메틸레이프씨데이트발효물',
  '잔탄검',
  '아데노신',
  '지치뿌리추출물',
  '다이프로필렌글라이콜',
  '베타-글루칸',
  '레시틴',
  '소듐클로라이드',
  '에틸헥실글리세린',
  '카프릴릴글라이콜',
  '소듐시트레이트',
  '소듐포스페이트',
  '시트릭애씨드',
  '소듐파이테이트',
  '트로메타민',
  '*리날룰',
  '*시트로넬올',
  '*제라니올'
];

test('links the ordered Korean declaration to Aromatica 2830 without changing search identity', () => {
  const product = getRoutineLookupProduct(lookupId);
  expect(product).toMatchObject({
    id: lookupId,
    name: '아로마티카 듀얼 리프트 에센스',
    category: 'serum',
    volume: '100ml',
    sourceProductId: '2830',
    listingUrl: sourceUrl,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(getRoutineLookupProduct(officialId)).toBe(product);
  expect(exactRoutineLookupProducts(product.name, 'serum')).toEqual([product]);
  expect(readOfficialFormula(null, product)).toMatchObject({
    name: product.name,
    category: 'serum',
    volume: '100ml',
    sourceUrl: officialUrl,
    evidenceUrl: sourceUrl,
    ingredients: domesticIngredients,
  });
  expect(products.some(item => item.id === lookupId || item.id === officialId)).toBe(false);
});
