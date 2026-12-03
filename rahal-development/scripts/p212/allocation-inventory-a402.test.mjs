/** Tooling-only source scanning. No producer import, SQLite or actor launch. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {jsSites,inventory402} from './allocation-inventory-a402.mjs';
import {reviewedSites402} from './allocation-review-a402.mjs';
test('allocation scanner: cleanup callback retains the named lexical producer',()=>{
  const rows=jsSites('function producer(){return cleanup(()=>{const b=Buffer.allocUnsafeSlow(1);},()=>close());}','sample.ts');
  assert.equal(rows.length,1);assert.equal(rows[0].function,'producer');
  assert.equal(rows[0].creator,'Buffer.allocUnsafeSlow');
});
test('allocation scanner: nested named functions are distinct producers',()=>{
  const rows=jsSites('function outer(){Buffer.alloc(1);function inner(){Buffer.alloc(2);}Buffer.alloc(3);}','sample.ts');
  assert.deepEqual(rows.map(r=>r.function),['outer','inner','outer']);
});
test('allocation scanner: anonymous module and variable-bound callbacks stay distinct',()=>{
  const rows=jsSites('call(()=>Buffer.alloc(1)); const named=()=>Buffer.alloc(2);','sample.ts');
  assert.deepEqual(rows.map(r=>r.function),['<module>','named']);
});
test('allocation scanner: all callback allocations survive enumeration, never collapsed into one site',()=>{
  const rows=jsSites('function f(){wrap(()=>Buffer.alloc(1),()=>Buffer.alloc(2));}','sample.ts');
  assert.equal(rows.length,2);assert.ok(rows.every(r=>r.function==='f'));
  assert.notEqual(rows[0].at,rows[1].at);
});
test('allocation scanner: actual catalog allocator binds to its reviewed producer and exact current source',()=>{
  const file='artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts';
  const source=fs.readFileSync(file,'utf8'),hash=crypto.createHash('sha256').update(source).digest('hex');
  const review=reviewedSites402.find(r=>r.term==='CatalogArena');
  assert.equal(review.sha256,hash);
  const rows=jsSites(source,file).filter(r=>r.function==='acquirePrivateRowBody28'&&r.creator==='Buffer.allocUnsafeSlow');
  assert.equal(rows.length,1);
  const report=inventory402(),matches=report.sites.filter(s=>s.site===review.site);
  assert.equal(matches.length,1);assert.equal(matches[0].term,'CatalogArena');
  assert.equal(matches[0].reviewed,true);assert.equal(report.missing.length,0);
  assert.equal(report.inventoryComplete,false);assert.equal(report.admission,'REFUSED');
});
