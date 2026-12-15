import { getSearchableCleanserEntries } from './routineLookup';
import officialFormats from '../data/cleanserOfficialFormats.json';

// Synthetic classifier fixtures alone cannot prove that a reviewed format
// is reflected in the actual canonical search index.
test('Etude SoonJung 150ml reviewed bubble format reaches the actual search index', () => {
  const record = officialFormats['lookup:etude:42402'];
  const entries = getSearchableCleanserEntries();
  const exact = entries.filter(p => p.id === record.id ||
    p.experienceLookupId === record.id ||
    (p.legacyLookupIds ?? []).includes(record.id));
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
