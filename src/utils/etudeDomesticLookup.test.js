import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const productCase = {
  "id": "listed:d071aa3d42790c0a8ef2ec47",
  "name": "에뛰드 순정 판텐소사이드10 시카밤",
  "category": "moisturizer",
  "otherCategory": "cleanser",
  "sourceProductId": "60162",
  "volume": "50ml",
  "listingUrl": "https://www.amoremall.com/kr/ko/product/detail?onlineProdSn=60162"
};

test('preserves Etude domestic search and routine access without recommendation approval', () => {
  const { id, name, category, otherCategory, sourceProductId, volume, listingUrl } = productCase;
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({
    id,
    name,
    category,
    sourceProductId,
    volume,
    listingUrl,
    listingOnly: true,
    formulaVerified: false,
  });
  expect(product.image).toMatch(/^https:\/\//);
  expect(exactRoutineLookupProducts(name, category)).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(name, 12, false, [otherCategory]).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(candidate => candidate.id === id)).toBe(false);
});
