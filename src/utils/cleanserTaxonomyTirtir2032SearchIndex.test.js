import { classifyCleanser } from './cleanserTaxonomy';
import { getCanonicalRoutineProductId, getRoutineLookupProduct, getSearchableCleanserEntries } from './routineLookup';
import { getCleanserReviewedComparison } from './cleanserReviewedComparison';
import { cleanserFormulaFingerprint } from './cleanserFormulaFingerprint';
import usage from './cleanserUsageEvidence.js';
import formats from '../data/cleanserOfficialFormats.json';
import formulas from '../data/verifiedRoutineFormulas.json';
import ledger from '../data/catalogQualificationEvidence.json';

test('TIRTIR domestic 2032 190ml reviewed format and directions remain descriptive and hash-bound', () => {
  const id = 'listed:ef724275c097013ff9dd05af';
  const row = formats[id], formula = formulas[id], evidence = ledger[id];
  const p = getRoutineLookupProduct(id);
  expect(p).toMatchObject({id, name:row.name, volume:'190ml', listingUrl:row.sourceUrl});
  expect(formula).toMatchObject({name:row.name, category:'cleanser', volume:row.volume, sourceUrl:row.sourceUrl});
  expect(formula.ingredients).toHaveLength(51);
  expect(row.approvalEffect).toBe('none');
  expect(row.sourceUrl).toBe(formula.sourceUrl);
  expect(evidence.facts.useDirections.sourceUrl).toBe(formula.sourceUrl);
  expect(evidence.observations.sourceUrl).toBe(formula.sourceUrl);
  const matches = getSearchableCleanserEntries().filter(x => x.id === getCanonicalRoutineProductId(id));
  expect(matches).toHaveLength(1);
  expect(matches[0].cleanserClassification).toEqual({subCategory:'oil_to_foam', classificationBasis:'official_format_reviewed'});
  const exact = {id, name:row.name, volume:row.volume, listingUrl:row.sourceUrl, category:'cleanser'};
  for (const change of [{id:'listed:other'}, {volume:'30ml'}, {name:'다른 클렌저'}, {listingUrl:'https://example.com/other'}, {listingUrl:row.sourceUrl.replace('%EC%B9%98','')}]) {
    expect(classifyCleanser({...exact,...change}).classificationBasis).not.toBe('official_format_reviewed');
  }
  expect(classifyCleanser({...exact,category:'cleansing_balm'}).subCategory).toBe('excluded_balm');
  const hash = cleanserFormulaFingerprint(formula);
  expect(hash).toBe(evidence.formulaHash);
  expect(hash).toBe('50401304d3c6b9ae1ac409956f3af48e453ea46430a0947c9d5d83df73b0797a');
  expect(cleanserFormulaFingerprint({...formula,sourceUrl:formula.sourceUrl.replace('%EC%B9%98','')})).not.toBe(hash);
  const now = Math.max(Date.parse(formula.checkedAt), Date.parse(evidence.facts.useDirections.checkedAt));
  const input = {lookupId:id,formula,evidence,hash,now};
  const profile = usage.readUsageProfile(input);
  expect(profile.application).toMatchObject({dryFace:true, rinse:true});
  expect(profile.stage).toEqual({firstCleanse:null,secondCleanse:null,standalone:null});
  expect(Object.values(profile.conditionalStage).every(x=>x===null)).toBe(true);
  expect(Object.values(profile.performance).every(x=>x===null)).toBe(true);
  expect(usage.readUsageProfile({...input,hash:'mismatch'})).toBeNull();
  expect(usage.readUsageProfile({...input,evidence:{...evidence,formulaHash:'ea5b2342e0035679598d19da0ecfcabbc35f9250c7c9b28a4df53c26cb5cad0f'}})).toBeNull();
  expect(usage.readUsageProfile({...input,formula:{...formula,sourceUrl:'https://example.com/other'}})).toBeNull();
  expect(usage.readUsageProfile({...input,now:now+91*86400000})).toBeNull();
  expect(getCleanserReviewedComparison(p,{eligible:false},{cleanserStagePreference:'standalone'},formulas,ledger,now)).toBeNull();
});
