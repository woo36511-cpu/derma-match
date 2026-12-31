import verifiedFormulas from '../data/verifiedRoutineFormulas.json';
import { CAUTION_FAMILIES, getSurveyCautionFit, reviewDeclaredCautions } from './surveyCautionFit';
import { products } from '../data/products';

test('current declared caution families are classified, not assigned clinical efficacy', () => {
 const examples=['향료','티트리잎오일','에탄올','레티놀','글라이콜릭애씨드','살리실릭애씨드','글루코노락톤','벤조일퍼옥사이드','트라넥사믹애씨드','알파-알부틴','코직애씨드','아스코빅애씨드','바쿠치올','멘톨','파파인','4-터피네올','석시닉애씨드','하이드롤라이즈드해면','프로폴리스추출물','t-부틸알코올'];
 const result=reviewDeclaredCautions(examples);
 expect(result.matches.map(m=>m.family)).toEqual(CAUTION_FAMILIES.map(f=>f.id));
 expect(result.eligibilityEffect).toBe('none');
 expect(result.efficacyConfirmed).toBe(false);
 expect(result.individualToleranceConfirmed).toBe(false);
});
test('a declared scent is not an observed reaction; vulnerable survey answers change preference only', () => {
 const ingredients=['향료','리모넨 (0.01%)'];
 for(const context of [{},{isSensitive:false},{observedSkin:{reactionPattern:'one'}}]){
  expect(reviewDeclaredCautions(ingredients,context).fragrancePreference).toBe(false);
 }
 for(const context of [{isSensitive:true},{observedSkin:{reactionPattern:'repeated'}},{careNeeds:{barrierCareNeed:7}},{irritated:['cream']}]){
  expect(reviewDeclaredCautions(ingredients,context).fragrancePreference).toBe(true);
 }
 expect(reviewDeclaredCautions(ingredients,{isSensitive:true}).matches).toHaveLength(1);
});
test('similar-looking excipients must not be mistaken for active or fragrance declarations', () => {
 expect(reviewDeclaredCautions(['Phenoxyethanol','Cetyl Alcohol','Cetearyl Alcohol','Butyloctyl Salicylate','Citric Acid','세테아릴알코올','페녹시에탄올'],{isSensitive:true}).matches).toEqual([]);
});
test('unverified or partial ingredient lists cannot contribute to ranking', () => {
 const product={fullIngredients:['향료'], evidence:{domesticFormulaVerified:true,fullIngredientsVerified:false}};
 expect(getSurveyCautionFit(product,{isSensitive:true})).toBeNull();
 expect(getSurveyCautionFit({...product,evidence:{domesticFormulaVerified:true,fullIngredientsVerified:true}},{isSensitive:true}).fragrancePreference).toBe(true);
});
test('recompute every loaded product under normal and sensitive survey contexts without granting eligibility', () => {
 expect(products.length).toBeGreaterThan(0);
 for(const product of products){
  const normal=getSurveyCautionFit(product,{isSensitive:false});
  const sensitive=getSurveyCautionFit(product,{isSensitive:true});
  const expectedSensitive=normal===null?null:{...normal,vulnerable:true,fragrancePreference:normal.matches.some(m=>m.family==='fragrance')};
  expect(sensitive).toEqual(expectedSensitive);
  expect(normal===null?null:normal.eligibilityEffect).toBe(normal===null?null:'none');
  expect(normal===null?null:normal.fragrancePreference).toBe(normal===null?null:false);
 }
});

test('scan every verified formula and report coverage without assigning unverified product effects', () => {
 const counts=Object.fromEntries(CAUTION_FAMILIES.map(f=>[f.id,0]));
 const rows=Object.values(verifiedFormulas);
 expect(rows.length).toBeGreaterThan(0);
 for(const formula of rows){
  expect(Array.isArray(formula.ingredients)).toBe(true);
  const normal=reviewDeclaredCautions(formula.ingredients,{isSensitive:false});
  const sensitive=reviewDeclaredCautions(formula.ingredients,{isSensitive:true});
  expect(normal.matches).toEqual(sensitive.matches);
  expect(sensitive.eligibilityEffect).toBe('none');
  expect(normal.fragrancePreference).toBe(false);
  for(const match of normal.matches)counts[match.family]++;
 }
 console.info('survey-caution-fit census',JSON.stringify({formulas:rows.length,counts}));
});


test('ethanol evidence is formulation-specific context, not a new score or universal threshold', () => {
 const result=reviewDeclaredCautions(['에탄올','Cetyl Alcohol','Phenoxyethanol'],{isSensitive:true});
 expect(result.matches).toHaveLength(1);
 expect(result.matches[0]).toMatchObject({family:'ethanol',review:'individual_review_pending'});
 expect(result.matches[0].sources).toContain('https://pubmed.ncbi.nlm.nih.gov/40954169/');
 expect(result.matches[0].researchNote).toContain('9명');
 expect(result.fragrancePreference).toBe(false);
 expect(result.eligibilityEffect).toBe('none');
 expect(result.individualToleranceConfirmed).toBe(false);
});

test('propolis is a distinct declared contact-allergy clue, not an automatic preference or ban', () => {
 const actual=verifiedFormulas['lookup:sidmool:76900'];
 expect(actual.ingredients).toContain('프로폴리스추출물(85%,국내산)');
 const formula=reviewDeclaredCautions(actual.ingredients,{isSensitive:true});
 expect(formula.matches.find(m=>m.family==='propolis')).toMatchObject({declared:['프로폴리스추출물(85%,국내산)'],review:'individual_review_pending'});
 expect(formula.fragrancePreference).toBe(false);
 expect(formula.eligibilityEffect).toBe('none');
 expect(formula.individualToleranceConfirmed).toBe(false);
 const names=['프로폴리스추출물(8,767 ppm)','프로폴리스추출물(20ppm)','Propolis Extract','밀랍','꿀추출물','봉독','Beeswax','Honey Extract'];
 const result=reviewDeclaredCautions(names,{isSensitive:true});
 expect(result.matches).toHaveLength(1);
 expect(result.matches[0]).toMatchObject({family:'propolis',declared:names.slice(0,3)});
 expect(result.fragrancePreference).toBe(false);
 expect(result.eligibilityEffect).toBe('none');
});
