/** Pure source facts only; importing producers, SQLite or launchers forbidden. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';
import {CATALOG_ALLOCATION_BINDINGS,catalogAllocationProof,type CatalogAllocationSources} from './catalogAllocationProof.node.ts';
import {resourceProof34} from './resourceProofA34.node.ts';
const sources=Object.fromEntries(Object.keys(CATALOG_ALLOCATION_BINDINGS).map(file=>
  [file,readFileSync(new URL('./'+file,import.meta.url),'utf8')])) as CatalogAllocationSources;
const proof=()=>catalogAllocationProof(sources);
const site=(id:string)=>proof().sites.find(s=>s.id===id)!;
const hash=(text:string)=>createHash('sha256').update(text).digest('hex');
test('semantic allocation: exact live producer bindings and deterministic frozen output',()=>{
  const p=proof();
  assert.equal(p.bindings.length,13);assert.equal(p.sites.length,13);
  assert.equal(new Set(p.sites.map(s=>s.id)).size,p.sites.length);
  assert.equal(JSON.stringify(p),JSON.stringify(proof()));assert.ok(Object.isFrozen(p.sites));
  for(const s of p.sites){
    const name=s.source.path.split('/').at(-1)! as keyof CatalogAllocationSources;
    assert.equal(s.source.sha256,hash(sources[name]));
    assert.equal(sources[name].slice(s.source.offset,s.source.offset+s.source.text.length),s.source.text);
  }
});
for(const file of Object.keys(CATALOG_ALLOCATION_BINDINGS) as (keyof CatalogAllocationSources)[]){
  test('semantic allocation: stale source refuses '+file,()=>{
    assert.throws(()=>catalogAllocationProof({...sources,[file]:sources[file]+'\n'}),/STALE_SOURCE/);
  });
}
test('semantic allocation: wrong producer cannot inherit a valid arena binding',()=>{
  const file='catalogAcquireA28.node.ts';
  assert.throws(()=>catalogAllocationProof({...sources,[file]:sources[file].replace(
    'Buffer.allocUnsafeSlow(CATALOG_BOUNDS28.bodyBytes+32)','Buffer.allocUnsafeSlow(1)')}),/STALE_SOURCE/);
  assert.equal(site('CatalogArena').source.symbol,'acquirePrivateRowBody28');
  assert.equal(site('CatalogArena').maximumPayloadBytes,262144);
  assert.equal(site('ReaderRowStatic').maximumPayloadBytes,65536);
});
test('semantic allocation: missing pre-effect gate cannot become admission',()=>{
  for(const file of ['privateConnectionA29.node.ts','productionInspectionSession.node.ts'] as const)
    assert.throws(()=>catalogAllocationProof({...sources,[file]:sources[file].replace(
      'requireWholeInspectionMaterialization29(memoryBudget);','')}),/STALE_SOURCE/);
  const p=proof();
  assert.equal(p.admission,'REFUSED');
  assert.match(site('CatalogArena').missingProof,/No whole-engine gate in exported private body/);
  assert.match(site('SQLiteColumnBytesConversion').preventivePoint,/No demonstrated preventive/);
  assert.equal(site('SQLiteColumnBytesConversion').maximumPayloadBytes,null);
});
test('semantic allocation: multiplicity is per invocation or image, never global or physical reclamation',()=>{
  assert.equal(site('ReaderRowStatic').scope,'PER_LOADED_EXTENSION_IMAGE');
  assert.match(site('ReaderRowStatic').lifetime.start,/BEFORE atomic/);
  assert.match(site('ReaderRowStatic').lifetime.end,/destroy only resets/);
  assert.equal(site('CatalogArena').maximumInstancesInScope,1);
  assert.equal(site('ScalarJSChunk').maximumInstancesInScope,null);
  for(const s of proof().sites){
    assert.equal(s.globalMaximumInstances,null);
    assert.equal(s.allocatorAlignmentAndMetadataBytes,null);
    assert.equal(s.lifetime.physicalReleaseProved,false);
  }
});
test('semantic allocation: teardown and native result copies retain conservative overlap',()=>{
  const p=proof();
  assert.ok(p.overlap.some(e=>e.from==='CatalogArena'&&e.to==='PrivateReceiver'));
  assert.ok(p.overlap.some(e=>e.from==='ReaderRowStatic'&&e.to==='SQLiteResultCopy'));
  assert.ok(p.overlap.every(e=>!e.exclusivityProved));
  assert.ok(p.sites.every(s=>s.lifetime.retainedThroughTeardown));
  assert.equal(p.cleanup.terminalReleaseProved,false);assert.equal(p.cleanup.armedBeforeBegin,true);
  assert.equal(p.ledger.worker.selectedWirePayloadMaximum,524288);
  assert.equal(p.ledger.teardown.maximum,null);assert.equal(p.ledger.teardown.coexistsWithAllRetainedSites,true);
});
test('semantic allocation: missing or accessor source is refused without invoking it',()=>{
  assert.throws(()=>catalogAllocationProof({} as CatalogAllocationSources),/SOURCE_INPUT/);
  let invoked=false;
  const altered={...sources};
  Object.defineProperty(altered,'catalogReaderA28.node.c',{get(){invoked=true;return sources['catalogReaderA28.node.c'];}});
  assert.throws(()=>catalogAllocationProof(altered),/SOURCE_INPUT/);assert.equal(invoked,false);
});
test('semantic allocation: existing whole-engine proof consumes source facts but stays non-admissible',()=>{
  assert.equal(resourceProof34().catalogSemanticAllocation,null);
  const p=resourceProof34(undefined,sources),s=p.catalogSemanticAllocation!;
  assert.deepEqual(s,proof());assert.equal(p.maximumEngineBytes,null);
  assert.equal(p.memory.maximumBytes,null);assert.equal(p.accountingComplete,false);
  assert.ok(s.sites.every(t=>t.admissible===false));
  assert.equal(s.U2,'OPEN');assert.equal(s.U3,'NOT_ACTIVATED');assert.equal(s.U4,'NOT_ACTIVATED');
});
test('semantic allocation: maintained reviewed arena inventory matches the live source',()=>{
  const inventory=readFileSync(new URL('../../../../../scripts/p212/allocation-review-a402.mjs',import.meta.url),'utf8');
  assert.ok(inventory.includes("sha256:'"+hash(sources['catalogAcquireA28.node.ts'])+"'"));
});
test('semantic mutation: wrong multiplicity cannot reuse the reviewed single-image binding',()=>{
  const file='catalogReaderA28.node.c';
  assert.throws(()=>catalogAllocationProof({...sources,[file]:sources[file].replace(
    'static Reader reader_arena405;','static Reader reader_arena405[2];')}),/STALE_SOURCE/);
  const p=proof();
  assert.throws(()=>{(p.sites[0] as unknown as {globalMaximumInstances:number}).globalMaximumInstances=1;},TypeError);
  assert.equal(p.sites[0].globalMaximumInstances,null);
});
test('semantic mutation: altered native teardown cannot inherit the reviewed lifetime',()=>{
  const file='catalogReaderA28.node.c',text=sources[file];
  const altered=text.replace('memset(s,0,sizeof(*s));','/* removed teardown */');
  assert.notEqual(altered,text);
  assert.throws(()=>catalogAllocationProof({...sources,[file]:altered}),/STALE_SOURCE/);
});
test('semantic mutation: a removed cleanup edge cannot assert teardown exclusivity',()=>{
  const file='catalogAcquireA28.node.ts',text=sources[file];
  const altered=text.replace('a28_catalog_cleanup(${completed?0:1})','a28_catalog_cleanup(0)');
  assert.notEqual(altered,text);
  assert.throws(()=>catalogAllocationProof({...sources,[file]:altered}),/STALE_SOURCE/);
  const p=proof();
  assert.throws(()=>{(p.overlap[0] as unknown as {exclusivityProved:boolean}).exclusivityProved=true;},TypeError);
  assert.equal(p.overlap[0].exclusivityProved,false);
});
test('semantic allocation: decoder limits bind actual effects and retain UNKNOWN allocator bytes',()=>{
  const p=proof(),row=site('DecodedRowContainer'),string=site('DecodedCellString');
  assert.ok(p.preEffectChecks.structuralGate.offset<p.sites.find(s=>s.id==='StructuralDecoder')!.source.offset);
  assert.ok(p.preEffectChecks.totalRows.offset<row.source.offset);
  assert.ok(p.preEffectChecks.cellLimit.offset<string.source.offset);
  assert.ok(p.preEffectChecks.rowLimit.offset<string.source.offset);
  assert.equal(row.maximumInstancesInScope,8192);
  assert.equal(string.maximumPayloadBytes,2*CATALOG_BOUNDS28.cellBytes);
  assert.equal(string.globalMaximumInstances,null);
  assert.equal(string.allocationBytesIncludingMetadata,null);
});
test('semantic allocation: all six A22 categories bind the actual maintained refusal source',()=>{
  const p=proof();
  assert.equal(p.a22Categories.length,6);
  for(const [n,category]of p.a22Categories.entries()){
    assert.equal(category.id,'A22-C'+(n+1));
    assert.equal(category.source.sha256,hash(sources['inspectionMemory.node.ts']));
    assert.ok(category.reviewedSiteIds.every(id=>p.sites.some(s=>s.id===id)));
    assert.equal(category.maximumBytes,null);assert.equal(category.admissible,false);
  }
});
test('semantic mutation: an unbounded decoder cannot inherit its reviewed per-call bound',()=>{
  const file='catalogBinary.node.ts';
  for(const guard of ["insist(length<=CATALOG_BOUNDS28.cellBytes,'A22_CELL_BYTE_LIMIT');",
    "insist(rows<=CATALOG_BOUNDS28.rows-totalRows,'A22_ROWS_LIMIT');"]){
    assert.ok(sources[file].includes(guard));
    assert.throws(()=>catalogAllocationProof({...sources,[file]:sources[file].replace(guard,'')}),/STALE_SOURCE/);
  }
});
test('semantic mutation: a lost BinaryCell retainer cannot assert release of receiver backing',()=>{
  const file='boundedObservation.node.ts';
  assert.throws(()=>catalogAllocationProof({...sources,[file]:sources[file].replace('this.#bytes=bytes;','')}),/STALE_SOURCE/);
  const p=proof(),cell=site('BinaryCellView');
  assert.equal(cell.maximumInstancesInScope,null);
  assert.equal(cell.cleanupRetainers.complete,false);
  assert.match(cell.cleanupRetainers.known[0].owner,/entire receiver Buffer/);
  assert.equal(p.cleanup.chargeSurvivesObservationLossWithEscapedCells,true);
  assert.equal(p.cleanup.terminalReleaseProved,false);
});
