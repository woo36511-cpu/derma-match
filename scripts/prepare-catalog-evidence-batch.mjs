import { readFile, writeFile } from 'node:fs/promises';
import { loadCatalogStores } from './official-brand-directory.mjs';
import { stores } from './sync-official-routine-catalog.mjs';

const read = async path => JSON.parse(await readFile(path, 'utf8'));
const write = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + '\n');
const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

async function prepareBrands() {
  const domestic = await read('domestic-handoff.json');
  const registered = await loadCatalogStores(stores);
  const registeredNames = new Set(Object.values(registered).flatMap(store => [store.brand, store.alias].map(normalize)));
  const selected = [];
  const skipped = [];
  for (const { candidate, products } of domestic.candidates) {
    if (!candidate || products?.filter(product => product.url && product.name).length < 2) continue;
    if (Object.hasOwn(registered, candidate.key) || registeredNames.has(normalize(candidate.brand)) ||
        selected.some(row => row.key === candidate.key)) continue;
    // Validate candidate rows individually so an unsupported catalog cannot block the batch.
    await write('brand-candidate-check.json', [...selected, candidate]);
    try {
      const trial = await loadCatalogStores(stores, 'brand-candidate-check.json');
      if (!Object.hasOwn(trial, candidate.key)) {
        skipped.push({ key: candidate.key, reason: 'duplicate_or_shared_store' });
        continue;
      }
      selected.push(candidate);
    } catch (error) {
      skipped.push({ key: candidate.key, reason: error.message });
    }
    if (selected.length === 30) break;
  }
  await write('brand-candidate-report.json', { selected: selected.map(row => row.key), skipped });
  await write('brand-candidates.json', selected);
}

async function prepareExperience() {
  const [catalog, formulas, handoff] = await Promise.all([
    read('src/data/routineLookupExpansion.json'),
    read('src/data/verifiedRoutineFormulas.json'),
    read('experience-handoff.json'),
  ]);
  const history = new Map();
  for (const record of handoff.records) {
    const key = JSON.stringify([record.lookupId, normalize(record.volume)]);
    const previous = history.get(key);
    if (!previous || String(previous.checkedAt) < String(record.checkedAt)) history.set(key, record);
  }
  const rows = catalog.products.flatMap(product => {
    const formula = formulas[product.id];
    if (!formula || formula.name !== product.name || normalize(formula.volume) !== normalize(product.volume) ||
        formula.sourceUrl !== product.officialUrl || !formula.ingredients?.length) return [];
    const prior = history.get(JSON.stringify([product.id, normalize(product.volume)]));
    return [{ lookupId: product.id, name: product.name, volume: product.volume, officialUrl: product.officialUrl,
      formulaCheckedAt: formula.checkedAt, priorCheckedAt: prior?.checkedAt ?? null,
      priorStatus: prior?.status ?? null, status: prior ? 'prior_evidence_requires_version_check' : 'review_source_needed' }];
  });
  rows.sort((a, b) => (a.priorCheckedAt ?? '').localeCompare(b.priorCheckedAt ?? '') || a.lookupId.localeCompare(b.lookupId));
  await write('experience-batch.json', { catalogCount: catalog.products.length, identityReadyCount: rows.length, rows });
  console.log(`Prepared ${rows.length} of ${catalog.products.length} product identities for authorized review-source checks.`);
}

const mode = process.argv[2];
if (mode === 'brands') await prepareBrands();
else if (mode === 'experience') await prepareExperience();
else throw new Error('Expected brands or experience');
