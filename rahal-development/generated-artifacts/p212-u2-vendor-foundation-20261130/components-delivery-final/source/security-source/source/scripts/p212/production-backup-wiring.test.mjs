import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const P='artifacts/rahal/lib/rawEvidence/persistence/';
const read=n=>fs.readFileSync(P+n,'utf8');
const order=(s,...needles)=>{let at=-1;for(const n of needles){
 const next=s.indexOf(n,at+1);assert.ok(next>at,'missing or out-of-order '+n);at=next;
}};
test('real direct-MAIN Reader invokes native Backup before catalog inventory; legacy fixture remains separate',()=>{
 const s=read('catalogReaderA28.node.c');
 const begin=s.slice(s.indexOf('static void begin('),s.indexOf('static void send_row28('));
 order(begin,'catalog_limits38_profile','if(s->mainSchema)','r426_backup426(s->original426)',
  'r426_catalog426(s->original426)','sqlite3_set_authorizer(s->db','sqlite3_prepare_v3');
 assert.ok(s.includes('#include "productionBackupA426.node.h"'));
 assert.ok(s.includes('r426_source_destructor426(s->original426)'));
 assert.ok(read('storeOwnership.node.ts').includes('Node-only V2 ownership qualification'));
});
test('actual Owner canonical A22 and Store refusal still precede source/lease opening',()=>{
 const s=read('productionInspectionSession.node.ts');
 const entry=s.slice(s.indexOf('export function beginProductionInspectionSession'));
 order(entry,'requireWholeInspectionMaterialization29','inheritedProductionLease415()','productionAcquireR4');
 assert.ok(read('privateConnectionA29.node.ts').includes('V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED'));
});
test('native original-role refusal precedes open and SQLite Backup; only fixed Guardian Scratch path exists',()=>{
 const s=read('productionBackupA426.node.h');
 const b=s.slice(s.indexOf('static int r426_backup426('));
 order(b,'r426_idle426','r426_native_binding426','r426_pair426','r426_profile426',
  'sqlite3_open_v2','r426_target_file426','sqlite3_backup_init','r426_copy_steps426',
  'r426_finish426','r426_source_same426','r426_target_same426');
 assert.ok(b.includes('SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE|SQLITE_OPEN_NOMUTEX,r405_vfs.zName'));
 assert.ok(b.includes('"%s/catalog.sqlite",r413_binding.host.root'));
 assert.ok(!/\b(?:copyFile|readFile|writeFile|ATTACH\s+DATABASE)\b/.test(b));
});
test('Backup has one initialization, bounded progress and real interruption/error propagation',()=>{
 const s=read('productionBackupA426.node.h');
 const body=s.slice(s.indexOf('static int r426_copy_steps426'),s.indexOf('static int r426_target_file426'));
 order(body,'sqlite3_is_interrupted(s->source)','sqlite3_backup_step(s->backup,32)',
  'sqlite3_backup_pagecount','sqlite3_backup_remaining');
 assert.ok(body.includes('while(s->steps<attempts)'));
 assert.ok(body.includes('remaining>=s->remaining'));
 assert.ok(body.includes('if(rc!=SQLITE_OK&&rc!=SQLITE_DONE)return rc'));
 assert.equal((s.match(/sqlite3_backup_init\(/g)||[]).length,1);
});
test('real scalar/Backup/destination cleanup consumes independently and cannot retry uncertain close',()=>{
 const s=read('productionBackupA426.node.h');
 order(s.slice(s.indexOf('static int r426_finalize426')),'s->statement=NULL','sqlite3_finalize(owned)');
 const r=s.slice(s.indexOf('static int r426_retire426'),s.indexOf('static int r426_backup426'));
 order(r,'r426_finalize426','r426_finish426','s->destination&&!s->destinationCloseUnknown',
  's->destination=NULL','sqlite3_close(owned)','s->destination=owned','destinationCloseUnknown=1');
 assert.ok(s.includes('s->sourceCloseUnknown=s->sourceBorrowed'));
 assert.ok(!s.includes('sqlite3_close_v2('));
});
test('no manufactured source supplier, provider release, retry loop or terminal/reuse assertion',()=>{
 const s=read('productionBackupA426.node.h');
 const native=s.slice(s.indexOf('static int r426_native_binding426'),s.indexOf('static int r426_finalize426'));
 assert.ok(native.includes('return SQLITE_AUTH;'));
 assert.ok(native.includes('r413_binding.engine!=sqlite3_api'));
 const terminal=s.slice(s.indexOf('static int r426_terminal426'),s.indexOf('static int r426_native_binding426'));
 assert.ok(terminal.includes('(void)s;return 0;'));
 assert.ok(s.includes('if(!r426_idle426(s))return SQLITE_BUSY'));
 assert.ok(!/\b(?:while|for)\s*\([^)]*backup/.test(s));
});
test('source-bound review preserves all original 104 sites and adds only three explicit unadmitted native allocations',async()=>{
 const {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS}=await import('../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts');
 const sources=Object.fromEntries(Object.keys(RUNTIME_ALLOCATION_BINDINGS).map(n=>[n,read(n)]));
 const proof=runtimeAllocationProof(sources);
 const additions=proof.sites.filter(s=>s.producer.path.endsWith('productionBackupA426.node.h'));
 assert.equal(additions.length,3);assert.equal(proof.sites.length-additions.length,104);
 assert.deepEqual(additions.map(s=>s.producer.scannerLexicalSymbol),
  ['r426_scalar426','r426_backup426','r426_backup426']);
 assert.ok(additions.every(s=>s.maximumPayloadBytes===null));
});
