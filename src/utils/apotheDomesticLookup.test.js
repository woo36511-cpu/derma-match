import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const expected = [
  {
    id: 'listed:493176fa2169e8d62a9743ca',
    name: '아포테 튤립알엑스 피디알엔 파우더 클렌저',
    category: 'cleanser',
    volume: '70g',
    sourceProductId: '66',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=66',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20260225/dc350b9c28ec39db3e9dbc70c254c5ca.png',
  },
  {
    id: 'listed:aa3946266096244df3e1460b',
    name: '아포테 튤립알엑스 피디알엔 레티날 나이트 셀 앰플',
    category: 'serum',
    volume: '14ml',
    sourceProductId: '68',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=68',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20260508/81e0fe5b467b7703be927b111e5842f4.png',
  },
  {
    id: 'listed:d5c9f38df60393e5e18fd70a',
    name: '아포테 튤립알엑스 판테놀 브이크림',
    category: 'moisturizer',
    volume: '50ml',
    sourceProductId: '64',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=64',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20260225/17cc7310000b6e46ab475cd6fa56d057.png',
  },
  {
    id: 'listed:a5d8d85ba0d18f9d7f8861e0',
    name: '아포테 바쿠카올 브라이트닝 스크럽 클렌저',
    category: 'cleanser',
    volume: '100ml',
    sourceProductId: '58',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=58',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20260326/566f447b79990e0c7cd7bc4b216886e9.png',
  },
  {
    id: 'listed:19d8ba7c12285d5a6a7e97b1',
    name: '아포테 엑소좀 멜라글루 브라이트닝 크림',
    category: 'moisturizer',
    volume: '50ml',
    sourceProductId: '57',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=57',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20250901/477a1dc76ca0c8d7879e3a0c340b414d.png',
  },
  {
    id: 'listed:cf50c279188e5859fe6e2098',
    name: '아포테 엑소좀 멜라글루 다크 스팟 앰플',
    category: 'serum',
    volume: '30ml',
    sourceProductId: '56',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=56',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20260326/fbbad45418ec4bd2df834354b56def31.png',
  },
  {
    id: 'listed:d3c3cbe1a06c28ec9376b0ed',
    name: '아포테 엑소좀 안티폴루션 토닝 패드',
    category: 'toner',
    volume: '170ml',
    sourceProductId: '55',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=55',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20260326/d8de9e8a2a502db271fb5f421eacecf4.png',
  },
  {
    id: 'listed:947101b6cab3c01bbd8f4ba5',
    name: '아포테 엑소좀 스쿠알 톡스 부스터 크림 미스트',
    category: 'moisturizer',
    volume: '100ml',
    sourceProductId: '45',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=45',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20261118/7c861ad79f62ad515eb3e7c983f3ffd4.png',
  },
  {
    id: 'listed:58f73a592bfcb1ab852a5395',
    name: '아포테 엑소좀 스쿠알 톡스3 앰플',
    category: 'serum',
    volume: '30ml',
    sourceProductId: '44',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=44',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20261118/ed06a9b604eda1e388b73e720c21062a.png',
  },
  {
    id: 'listed:550e659b7334a86d67aaa70d',
    name: '아포테 펩타이드11 보툴리눔 텐션 업 리페어 크림',
    category: 'moisturizer',
    volume: '50ml',
    sourceProductId: '43',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=43',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20250519/ba01eccdc138aacde38900ded8c506e3.png',
  },
  {
    id: 'listed:c797807ce4eeb8fa6db157be',
    name: '아포테 펩타이드11 보툴리눔 멀티 리커버리 앰플',
    category: 'serum',
    volume: '30ml',
    sourceProductId: '42',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=42',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20250519/8669047d7870ba16966e4adf96f9d6e6.png',
  },
  {
    id: 'listed:443c76e3bb38912458bf695f',
    name: '아포테 펩타이드11 보툴리눔 에센스 에멀전',
    category: 'moisturizer',
    volume: '150ml',
    sourceProductId: '41',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=41',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20250519/022cb76a920d780f5626c89d73f5b8cd.png',
  },
  {
    id: 'listed:f7912b74e7f3f08356d69687',
    name: '아포테 펩타이드11 보툴리눔 에센스 토너',
    category: 'toner',
    volume: '250ml',
    sourceProductId: '38',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=38',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20250519/6e54ace3e816070c6180f02b1dc1f94c.png',
  },
  {
    id: 'listed:be4d8c3855e159c1e28c9cde',
    name: '아포테 포어 딥 클린 pH 밸런싱 폼 클렌저',
    category: 'cleanser',
    volume: '120ml',
    sourceProductId: '36',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=36',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20250519/4b95db89e7e7d3aef0e0169b8e6edd26.png',
  },
  {
    id: 'listed:60d1d3a10d17056978f92c34',
    name: '아포테 튤립 베리어 비건 앰플',
    category: 'serum',
    volume: '30ml',
    sourceProductId: '35',
    listingUrl: 'https://apothe.kr/product/detail.html?cate_no=29&display_group=1&product_no=35',
    image: 'https://ecimg.cafe24img.com/pg1841b63163868018/es2018/web/product/big/20250519/8d8d555c42c2ff32da57f0d271315395.png',
  },
];

test.each(expected)('publishes $name without granting recommendation eligibility', candidate => {
  expect(candidate.id).toBe(`listed:${createHash('sha256').update(candidate.listingUrl).digest('hex').slice(0, 24)}`);

  const item = getRoutineLookupProduct(candidate.id);
  expect(item).toMatchObject({
    ...candidate,
    brand: '아포테',
    brandAlias: 'APOTHE',
    listingOnly: true,
    formulaVerified: false,
  });
  expect(exactRoutineLookupProducts(item.name, item.category)).toContain(item);
  expect(searchRoutineProducts(`아포테 ${item.name}`, 12, false, [item.category]).matches).toContain(item);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(item))).toBe(item);
  expect(products.some(product => product.id === candidate.id)).toBe(false);
});

const productsWithReviewedFormulas = new Set([
  'listed:493176fa2169e8d62a9743ca',
  'listed:aa3946266096244df3e1460b',
  'listed:d5c9f38df60393e5e18fd70a',
  'listed:a5d8d85ba0d18f9d7f8861e0',
  'listed:19d8ba7c12285d5a6a7e97b1',
  'listed:cf50c279188e5859fe6e2098',
  'listed:d3c3cbe1a06c28ec9376b0ed',
  'listed:58f73a592bfcb1ab852a5395',
  'listed:550e659b7334a86d67aaa70d',
  'listed:c797807ce4eeb8fa6db157be',
  'listed:947101b6cab3c01bbd8f4ba5',
  'listed:443c76e3bb38912458bf695f',
  'listed:f7912b74e7f3f08356d69687',
  'listed:be4d8c3855e159c1e28c9cde',
  'listed:60d1d3a10d17056978f92c34',
]);
const productsWithoutReviewedFormulas = expected.filter(({ id }) => !productsWithReviewedFormulas.has(id));

test('keeps every formula without completed review unverified', () => {
  const formulas = productsWithoutReviewedFormulas.map(({ id }) => readOfficialFormula(null, getRoutineLookupProduct(id)));
  expect(formulas).toEqual(productsWithoutReviewedFormulas.map(() => null));
});
