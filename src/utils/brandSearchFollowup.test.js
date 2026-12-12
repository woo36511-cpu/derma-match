import { createHash } from 'crypto';
import { products } from '../data/products';
import { readOfficialFormula } from '../services/officialCosmetics';
import { getCurrentRoutineProduct, makeCurrentRoutineEntry } from './currentRoutineReview';
import { exactRoutineLookupProducts, getRoutineLookupProduct, searchRoutineProducts } from './routineLookup';

const searchProducts = [
  ['listed:364d4e1ad9606e5679b09863', '524', 'toner'],
  ['listed:67207bae3c7f4e5886ceb4a8', '1229', 'cleanser'],
  ['listed:93d32d80495cd89cb04f4005', '1429', 'cleanser'],
  ['listed:a0d1cc5c980a352c5af5c344', '15', 'serum'],
  ['listed:770acc5977d3969eab1f6e7c', '2186', 'serum'],
  ['listed:0af2e3444eb77e1d84bbb561', '2188', 'serum'],
  ['listed:92244015fb963d7d7e9675d5', '2245', 'moisturizer'],
  ['listed:3c4af0020adc10f5f2747b7f', '31', 'moisturizer'],
  ['listed:07822f866ecd9eefaba8dfb6', '1428', 'toner'],
  ['listed:ecb51e4ffc26504c64fb0b8d', '2476', 'moisturizer'],
  ['listed:1d3c23a38861c3767aa97fa2', '2160', 'cleanser'],
  ['listed:e01d85994a14a6006c5b7496', '2148', 'serum'],
  ['listed:bd9f7ed77d92959182ad41e3', '2371', 'cleanser'],
  ['listed:d46ef7a644b5daeba85056c9', '2801', 'serum'],
];

test.each(searchProducts)('keeps domestic search product %s addressable without enabling recommendations', (id, sourceProductId, category) => {
  const product = getRoutineLookupProduct(id);
  expect(product).toMatchObject({ id, sourceProductId, category, listingOnly: true, formulaVerified: false });
  expect(id).toBe(`listed:${createHash('sha256').update(product.listingUrl).digest('hex').slice(0, 24)}`);
  expect(product.image).toMatch(/^https:\/\/[^/]+\/web\/product\/big\//);
  expect(exactRoutineLookupProducts(product.name, category)).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, [category]).matches).toContain(product);
  expect(searchRoutineProducts(product.name, 12, false, ['sunscreen']).matches).not.toContain(product);
  expect(getCurrentRoutineProduct(makeCurrentRoutineEntry(product))).toBe(product);
  expect(readOfficialFormula(null, product)).toBeNull();
  expect(products.some(item => item.id === id)).toBe(false);
});
