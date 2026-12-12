import fs from 'node:fs';
import { fingerprint } from './qualification/evaluate.mjs';
import { readUsageProfile } from './qualification/cleanserUsageProfile.mjs';
const read=name=>JSON.parse(fs.readFileSync(new URL('../src/data/'+name,import.meta.url),'utf8'));
const formulas=read('verifiedRoutineFormulas.json'), evidence=read('catalogQualificationEvidence.json');
const profiles=[],holds=[];
for(const [id,e] of Object.entries(evidence)){
  if(e.facts?.role?.value!=='cleansing'&&formulas[id]?.category!=='cleanser')continue;
  const f=formulas[id];
  if(!f){holds.push({id,reason:'missing_active_formula'});continue;}
  const hash=fingerprint(f),profile=readUsageProfile({lookupId:id,formula:f,evidence:e,hash});
  if(profile)profiles.push(profile);else holds.push({id,reason:e.formulaHash!==hash?'formula_hash_mismatch':'directions_unconfirmed_or_stale'});
}
console.log(JSON.stringify({basis:'published formula fingerprint + reviewed domestic directions; not recommendation approval',verifiedDirectionProfiles:profiles.length,holds,profiles},null,2));
