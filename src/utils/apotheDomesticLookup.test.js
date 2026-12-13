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
  expect(readOfficialFormula(null, item)).toBeNull();
  expect(products.some(product => product.id === candidate.id)).toBe(false);
});
