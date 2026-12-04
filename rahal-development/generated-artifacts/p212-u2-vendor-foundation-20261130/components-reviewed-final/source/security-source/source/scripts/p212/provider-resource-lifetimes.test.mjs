/** Real accounting consumer, never a provider/Owner/SQLite execution path. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {resourceProof34,phaseResourceMatrix35,diskObligationMatrix35} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
test('provider arenas stay in actual bootstrap and receipt/teardown graphs without fabricated bounds',()=>{
 const p=resourceProof34(),term=p.memory.terms.find(t=>t.id==='ProviderJournalArenas');
 assert.ok(term);assert.equal(term.actor,'Guardian provider control plane');
 assert.equal(term.payloadBytes,null);assert.equal(term.maximumInstances,null);
 assert.equal(p.memory.maximumBytes,null);assert.equal(p.accountingComplete,false);
 assert.equal(p.reader.some(t=>t.source.includes('providerJournalA432')),false);
 for(const id of [0,5]){
  const c=p.wholeEngineSixCategoryGraph.categories.find(c=>c.category===id);
  assert.ok(c.terms.includes(term.id));assert.ok(c.producers.includes(term));
  assert.equal(c.admissible,false);assert.equal(c.globalMaximum,null);
 }
});
test('provider data and readback buffers conservatively overlap all eight phases',()=>{
 const rows=phaseResourceMatrix35().filter(r=>r.term==='ProviderJournalArenas');
 assert.equal(rows.length,8);
 for(const r of rows){
  assert.equal(r.payloadMaximumBytes,null);assert.equal(r.maximumInstanceCount,null);
  assert.equal(r.maximumTotalBytes,null);
  assert.ok(r.sourceLocation.includes('providerJournalA432.node.h'));
 }
});
test('RecoveryMetadata distinguishes outer intent durability from inner namespace journals',()=>{
 const p=resourceProof34(),r=diskObligationMatrix35().find(r=>r.id==='RecoveryMetadata');
 assert.ok(r);
 assert.ok(r.source.includes('providerJournalA432.node.h'));
 assert.ok(r.capacityOrigin.includes('pre-provisioned control-plane'));
 assert.equal(r.payloadBytes,null);assert.equal(r.maximumInstances,null);
 assert.ok(r.releaseProof.includes('checked descriptor closes'));
 assert.ok(r.parentVolume.includes('never relabel'));
 assert.equal(p.disk.terms.length,10);assert.equal(p.disk.maximumBytes,null);
 assert.ok(p.diskLifetimes.find(r=>r.term==='RecoveryMetadata').end.includes('authenticated provider release'));
});
