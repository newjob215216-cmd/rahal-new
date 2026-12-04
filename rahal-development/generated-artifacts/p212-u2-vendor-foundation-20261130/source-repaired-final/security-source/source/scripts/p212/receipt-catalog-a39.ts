import assert from 'node:assert/strict';
import {readFileSync,realpathSync,lstatSync,openSync,constants,closeSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {CausalTransportEvidence39} from '../../artifacts/rahal/lib/rawEvidence/persistence/causalTransportA39.node.ts';
import {expectedCatalog36} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogManifestA36.node.ts';
import {V2_RETAINED_SCHEMA_SQL,V2_METADATA} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
assert(!Object.hasOwn(process.env,'DATABASE_URL')&&!Object.hasOwn(process.env,'MIGRATION_DATABASE_URL'));
assert.equal(process.version,'v26.13.0');
const root=process.env.RAHAL_P212_TEST_ROOT!;
assert(/^\/tmp\/rahal-p212-a39-[a-zA-Z0-9_-]+$/.test(root)&&realpathSync(root)===root&&
  (lstatSync(root).mode&0o777)===0o700);
const receipt=process.env.RAHAL_P212_TRANSPORT_RECEIPT!;
assert(/^generated-artifacts\/p212-a39\/round-[a-z0-9-]+\/transport-0.stdout$/.test(receipt));
const events=readFileSync(receipt,'utf8').trim().split('\n').map((line:string)=>JSON.parse(line) as Record<string,unknown>);
const evidence=new CausalTransportEvidence39();events.forEach(e=>evidence.observe(e));
const graph=evidence.finish();assert.equal(graph.transfers.length,1);assert.equal(graph.transfers[0].paired,true);
assert.equal(graph.transfers[0].rights.length,1);assert.deepEqual(graph.unresolved,[]);
assert.equal(graph.runtimeClosureComplete,false);
assert.throws(()=>{
  const changed=new CausalTransportEvidence39();
  events.forEach(e=>changed.observe(e.event==='a39-transfer-right'&&e.direction==='receive'?{...e,parentGeneration:99999}:e));
},/A39_TRANSFER_GENERATION_EDGE/);
const catalog=expectedCatalog36();
assert(Object.isFrozen(catalog)&&Object.isFrozen(catalog.tables)&&Object.isFrozen(catalog.tables[0])&&
  Object.isFrozen(catalog.tables[0].tokens)&&Object.isFrozen(catalog.foreignKeys));
assert.throws(()=>Reflect.set(catalog.tables[0],'name','tampered')||(()=>{throw Error('immutable');})(),/immutable/);
const sqlite=createRequire(import.meta.url)('node:sqlite');
const seed=join(root,'catalog.sqlite'),context=join(root,'context.sqlite');
for(const path of [seed,context]){
  const fd=openSync(path,constants.O_CREAT|constants.O_EXCL|constants.O_RDWR|constants.O_NOFOLLOW,0o600);closeSync(fd);
}
const dbSeed=new sqlite.Database(seed,{defensive:true});
try{dbSeed.exec(`${V2_RETAINED_SCHEMA_SQL};PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2;`);}
finally{dbSeed.close();}
const reader=process.env.RAHAL_P212_READER_PATH!,limits=process.env.RAHAL_P212_LIMITS_PATH!;
for(const [p,pin]of [[reader,process.env.RAHAL_P212_READER_SHA256],[limits,process.env.RAHAL_P212_LIMITS_SHA256]] as const){
  assert(p.startsWith(process.cwd()+'/generated-artifacts/p212-a39/round-')&&realpathSync(p)===p);
  assert.equal(createHash('sha256').update(readFileSync(p)).digest('hex'),pin);
}
const before=createHash('sha256').update(readFileSync(seed)).digest('hex');
const db=new sqlite.Database(context,{readOnly:true,allowExtension:true,defensive:true});
function get(sql:string,...values:unknown[]){const s=db.prepare(sql);try{return s.get(...values);}finally{s.close();}}
try{
  db.loadExtension(reader,'sqlite3_catalogreader28_init');db.loadExtension(limits,'sqlite3_testlimits38_init');
  db.enableLoadExtension(false);get('ATTACH DATABASE ? AS scratch',seed);
  assert.deepEqual(get('SELECT sqlite_version() AS version,sqlite_source_id() AS source'),Object.assign(Object.create(null),{
    version:'3.54.0',source:'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3'}));
  db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;BEGIN');
  assert.equal(get('SELECT a28_catalog_begin() AS v')?.v,65536);
  assert(get('SELECT a28_catalog_next() AS v')?.v instanceof Uint8Array);
  get('SELECT a38_test_limit(0,65535)');
  assert.throws(()=>get('SELECT a28_catalog_next()'),/A28_CURSOR_EXPIRED/);
}finally{db.close();}
assert.equal(createHash('sha256').update(readFileSync(seed)).digest('hex'),before);
console.log(JSON.stringify({actualNativeTransferReceipt:graph,catalogDeeplyImmutable:true,
  midCursorLimitDriftRefused:true,fixtureUnchanged:true,U2:'OPEN',allActorLifecycle:false,
  supportMappings:readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('libatomic.so'))},null,2));
