import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow=readFileSync(new URL('../../.github/workflows/qualification-approval-proposal.yml',import.meta.url),'utf8');
const directInputs=[
  "src/data/cleanserOfficialFormats.json",
  "src/data/qualificationFunctionalReviewRecords.json",
  "src/utils/discontinuedProducts.js",
  "src/utils/productExperienceIdentity.js"
];
test('reviewed cleanser, functional and identity changes trigger both proposal paths',()=>{
 for(const event of ['pull_request','push']){
  const section=workflow.split('\n  '+event+':\n')[1]?.split(/\n  [a-z_]+:/)[0];
  assert.ok(section, event+' trigger missing');
  for(const input of directInputs) assert.ok(section.includes("      - '"+input+"'"),event+' does not watch '+input);
 }
});
test('scheduled and manual re-evaluation remain enabled; no freshness bypass',()=>{
 assert.match(workflow,/\n  workflow_dispatch:/);
 assert.match(workflow,/\n  schedule:\n/);
 assert.match(workflow,/Check daily minimum runtime regression/);
 assert.match(workflow,/Check legacy restoration and restricted basic-care runtime/);
});
