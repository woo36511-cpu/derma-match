import { getCanonicalRoutineProductId, getRoutineLookupProduct, getSearchableCleanserEntries } from './routineLookup';
import { classifyCleanser } from './cleanserTaxonomy';
import catalogExpansion from '../data/catalogExpansion.json';
import officialFormats from '../data/cleanserOfficialFormats.json';

// Synthetic classifier fixtures alone cannot prove that a reviewed format
// is reflected in the actual canonical search index.
test('Etude SoonJung 150ml reviewed bubble format reaches the actual search index', () => {
  const record = officialFormats['lookup:etude:42402'];
  const entries = getSearchableCleanserEntries();
  // Existing lookup aliases resolve to the saved numeric canonical ID, not another search row.
  const canonicalId = getCanonicalRoutineProductId(record.id);
  expect(canonicalId).toBe(70);
  expect(getRoutineLookupProduct(record.id)?.id).toBe(canonicalId);
  const exact = entries.filter(p => p.id === canonicalId);
  expect(exact).toHaveLength(1);
  expect(exact[0]).toMatchObject({
    name: record.name,
    volume: record.volume,
    cleanserClassification: {
      subCategory: 'bubble',
      classificationBasis: 'official_format_reviewed',
    },
  });
  // A separately listed larger kit must not borrow this 150ml review.
  for (const p of entries.filter(p => p.id !== exact[0].id &&
    p.brand === '에뛰드' && /순정.*휩/.test(p.name) &&
    p.volume !== record.volume)) {
    if (!officialFormats[p.id]) {
      expect(p.cleanserClassification?.classificationBasis).not.toBe('official_format_reviewed');
    }
  }
});

test('the exact reviewed brand-page source is descriptive evidence only, not a cross-SKU match', () => {
  const product = catalogExpansion.find(p => p.id === 70);
  const record = officialFormats['lookup:etude:42402'];
  expect(product.legacyLookupIds).toContain(record.id);
  const source = product.evidence.sources.find(s => s.sourceType === 'official_domestic_brand_product_page');
  expect(source.url).toBe(record.sourceUrl);
  expect(classifyCleanser(product)).toEqual({ subCategory: 'bubble', classificationBasis: 'official_format_reviewed' });
  for (const variant of [
    { ...product, volume: '250ml' },
    { ...product, legacyLookupIds: [] },
    { ...product, evidence: { ...product.evidence, sources: [{ ...source, sourceType: 'retailer_product_page' }] } },
    { ...product, evidence: { ...product.evidence, sources: [{ ...source, url: 'https://www.etude.com/other-product/' }] } },
  ]) {
    expect(classifyCleanser(variant)?.classificationBasis).not.toBe('official_format_reviewed');
  }
});
