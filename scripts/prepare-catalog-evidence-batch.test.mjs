import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

test('experience join works without installed packages or brand crawler, preserving exact matching and latest prior review', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'catalog-experience-no-deps-'));
  try {
    await mkdir(join(dir, 'src/data'), {recursive: true});
    await copyFile(new URL('./prepare-catalog-evidence-batch.mjs', import.meta.url), join(dir,'prepare.mjs'));
    const write = (p,x) => writeFile(join(dir,p), JSON.stringify(x));
    const products = ['a','b','c','d','e','f'].map(id => ({id, name: id, volume:'100ml', officialUrl:'https://example.test/'+id}));
    const formulas = Object.fromEntries(products.map(p => [p.id,{name:p.name,volume:'100 mL',sourceUrl:p.officialUrl,ingredients:['water'],checkedAt:'2026-12-25'}]));
    formulas.c.name = 'wrong';
    formulas.d.sourceUrl = 'https://example.test/wrong';
    formulas.e.ingredients = [];
    formulas.f.volume = '200ml';
    const handoff = {records:[
      {lookupId:'a',volume:'100 mL',checkedAt:'2026-12-01',status:'old'},
      {lookupId:'a',volume:'100ml',checkedAt:'2026-12-03',status:'latest'},
      {lookupId:'a',volume:'200ml',checkedAt:'2026-12-05',status:'wrong volume'},
    ]};
    const inputs = {'src/data/routineLookupExpansion.json':{products},'src/data/verifiedRoutineFormulas.json':formulas,'experience-handoff.json':handoff};
    for (const [p,v] of Object.entries(inputs)) await write(p,v);
    execFileSync(process.execPath,['prepare.mjs','experience'],{cwd:dir});
    const result = JSON.parse(await readFile(join(dir,'experience-batch.json'),'utf8'));
    assert.deepEqual(result,{catalogCount:6,identityReadyCount:2,rows:[
      {lookupId:'b',name:'b',volume:'100ml',officialUrl:'https://example.test/b',formulaCheckedAt:'2026-12-25',priorCheckedAt:null,priorStatus:null,status:'review_source_needed'},
      {lookupId:'a',name:'a',volume:'100ml',officialUrl:'https://example.test/a',formulaCheckedAt:'2026-12-25',priorCheckedAt:'2026-12-03',priorStatus:'latest',status:'prior_evidence_requires_version_check'},
    ]});
    for (const [p,v] of Object.entries(inputs)) assert.equal(await readFile(join(dir,p),'utf8'),JSON.stringify(v));
  } finally { await rm(dir,{recursive:true,force:true}); }
});
