// Read-only review. Use an explicit timestamp to reproduce a snapshot.
// No raw reviews, emails, or contact details go into the output.
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const load=createRequire(import.meta.url);
const formulas=load('../../src/data/verifiedRoutineFormulas.json');
const ledger=load('../../src/data/catalogQualificationEvidence.json');
const alternate=load('../../src/data/basicCareAlternateEvidence.json');
const references=load('../../src/data/quantitativeObservationReview.json');
const {resolveBasicCareFacts}=load('../../src/utils/basicCareEvidenceFacts');
const {readQuantities}=load('../../src/utils/publicQuantities');
const now=process.argv[2]?Date.parse(process.argv[2]):Date.now();
if(!Number.isFinite(now))throw new Error('Expected an ISO date');
const count=key=>Object.values(ledger).filter(e=>e.observations?.[key]!=null).length;
const summary={at:new Date(now).toISOString(),formulas:Object.keys(formulas).length,
 studyObservations:count('study'),targetObservations:count('officialTarget'),
 productsWithAmounts:0,individual:0,material:0,unspecified:0,unparsed:0,conflicts:0,
 numericDeclaredPH:0,descriptionOnlyPH:0,measuredPH:0,measuredAmounts:0,
 manufacturerNotes:0,reviewedEndpoints:0,comparisonProtocols:0};
const examples=[],missingReferences=Object.keys(references).filter(id=>!formulas[id]);
for(const [id,formula] of Object.entries(formulas)){
 const {name,category,volume,sourceUrl,ingredients}=formula;
 const hash=createHash('sha256').update(JSON.stringify([name,category,volume,sourceUrl,ingredients])).digest('hex');
 const source={id,formula,hash,now,evidence:ledger[id],alternate:alternate[id]};
 const {graded}=resolveBasicCareFacts(source);
 const q=readQuantities({...source,graded});
 if(q.amounts.length)summary.productsWithAmounts++;
 for(const item of q.amounts){
  if(item.origin==='measured')summary.measuredAmounts++;
  else summary[item.value.scope]++;
 }
 for(const item of q.ph){
  if(item.origin==='measured')summary.measuredPH++;
  else if(item.value.min===null)summary.descriptionOnlyPH++;
  else summary.numericDeclaredPH++;
 }
 summary.unparsed+=q.unparsedLabels.length;
 summary.conflicts+=q.conflicts.length;
 summary.manufacturerNotes+=q.notes.length;
 for(const field of ['hydrationMeasurement','irritationMeasurement']){
  for(const row of graded.fields[field]??[]){
   if(row.tier!=='S')continue;
   summary.reviewedEndpoints++;
   if(row.protocol)summary.comparisonProtocols++;
  }
 }
 if(q.notes.length||q.ph.length||q.unparsedLabels.length||id==='lookup:torriden:2393')
  examples.push({id,name,ph:q.ph.map(x=>x.value),notes:q.notes.map(x=>x.endpoint),
   unparsed:q.unparsedLabels,...(id==='lookup:torriden:2393'&&{declarations:q.amounts.map(x=>x.value)})});
}
console.log(JSON.stringify({summary,missingReferences,examples},null,2));
