/** Prepared source only. A29 does not execute these behavioral cases. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {loadNativeHost29,openStoreConnection29,type NativeObjectHost29} from './privateConnectionA29.node.ts';
import {operationForPrivateHost29,stageDisabledPlan29} from './operationRegistryA29.node.ts';
import {nativeCoreIssuance29,SCHEDULE_RESOLUTION29} from './operationBoundaryA29.node.ts';
import {requireWholeInspectionMaterialization29} from './inspectionAdmissionA29.node.ts';
import {SqliteStore} from './sqlite.node.ts';
import {createHash} from 'node:crypto';
import {APPROVED_RUNTIME28} from './runtimeClosureA28.node.ts';
const root=dirname(fileURLToPath(import.meta.url));
const manifest=()=>JSON.parse(readFileSync(join(root,'native-artifacts/a29/build/manifest.json'),'utf8'));
type Port29={begin():number;substitute(value:object):number;forgeHandle():number;request():void;
  control(tx:number,verb:string):void;invalidate():void;sql(s:string):void;seal():void;reuse():void;unknown():void;identity():unknown};
function fixture(body:(port:Port29)=>void){
  const m=manifest(),native=loadNativeHost29(m.host.path,m.host.sha256);
  const {Database}=createRequire(import.meta.url)('node:sqlite') as {Database:new(path:string)=>Db};
  const db=new Database(':memory:'),handle=native.create(db);
  // Exact factory-created private object identity; no raw-pointer claim.
  db.setAuthorizer((...args)=>native.authorize(handle,...args));
  let transaction=0;
  const port:Port29=Object.freeze({
    begin:()=>transaction=native.begin(handle,db),substitute:(value:object)=>native.begin(handle,value),
    forgeHandle:()=>native.begin({transaction:1},db),
    request:()=>native.prepare(handle,transaction,{},'0'.repeat(64),'0'.repeat(64),'0'.repeat(64),'0'.repeat(64),[]),
    control:(tx:number,verb:string)=>native.control(handle,tx,verb),invalidate:()=>{native.invalidate(handle);},
    sql:(s:string)=>db.exec(s),seal:()=>native.seal(handle),reuse:()=>native.consume(handle,{}),
    unknown:()=>native.controlDone(handle,false),
    identity:()=>{const s=db.prepare('SELECT sqlite_version() AS version,sqlite_source_id() AS source');
      try{return s.get();}finally{s.close();}},
  });
  // Neither raw DB, native context nor Statement escapes even through the
  // qualification helper. Captured methods refuse after fixture disposal.
  try{body(port);}finally{native.invalidate(handle);db.close();}
}
type Db={setAuthorizer(cb:(a:number,b:string|null,c:string|null,d:string|null,e:string|null)=>number):void;
  prepare(s:string):{get():unknown;close():void};exec(sql:string):void;close():void};
test('runtime_and_sqlite_identity',()=>fixture(port=>{
  assert.equal(process.version,'v26.13.0');
  assert.equal(createHash('sha256').update(readFileSync('/proc/self/exe')).digest('hex'),APPROVED_RUNTIME28.node);
  port.begin();assert.deepEqual({...port.identity() as object},{version:APPROVED_RUNTIME28.sqliteVersion,source:APPROVED_RUNTIME28.sqliteSource});
}));
test('native_object_identity',()=>fixture(port=>{
  assert.throws(()=>port.substitute({}),/EXACT_CONNECTION/);
  assert.ok(port.begin()>0);
}));
test('native_connection_substitution',()=>fixture(port=>{
  assert.throws(()=>port.substitute({setAuthorizer(){}}),/EXACT_CONNECTION/);
}));
test('native_handle_forgery',()=>fixture(port=>{
  assert.throws(port.forgeHandle,/EXACT_CONNECTION/);
}));
test('native_issuer_disabled',()=>fixture(port=>{
  port.begin();assert.throws(port.request,/ISSUER_DISABLED/);
}));
test('native_transaction_substitution',()=>fixture(port=>{
  const tx=port.begin();assert.throws(()=>port.control(tx+1,'COMMIT'),/CONTROL_CONTEXT/);
}));
test('native_closed_binding',()=>fixture(port=>{
  port.invalidate();assert.throws(port.begin,/EXACT_CONNECTION/);
}));
test('native_sql_bypass',()=>fixture(port=>{
  assert.throws(()=>port.sql("ATTACH DATABASE ':memory:' AS bypass"));
  assert.throws(()=>port.sql('CREATE TABLE bypass(id INTEGER)'));
}));
test('native_ungranted_statement_reuse',()=>fixture(port=>{
  assert.throws(port.seal,/NOT_AUTHORIZED/);assert.throws(port.reuse,/REUSE_OR_SUBSTITUTION/);
}));
test('native_ambiguous_control',()=>fixture(port=>{
  const tx=port.begin();port.control(tx,'BEGIN');port.unknown();assert.throws(port.begin,/EXACT_CONNECTION/);
}));
test('core_capability_forgery',()=>assert.throws(nativeCoreIssuance29,/ISSUANCE_DISABLED/));
test('plan_envelope_forgery',()=>assert.throws(()=>operationForPrivateHost29({kind:'PRIVATE_OPERATION_29'}),/FORGED_OPERATION/));
test('registered_plan_not_authority',()=>{
  const token=stageDisabledPlan29({transaction:1,digest:'x',resourceDigest:'y',statements:[],blockers:[],
    postState:{invocation:'',event:''}});
  assert.throws(()=>operationForPrivateHost29(token),/PREREQUISITES_INCOMPLETE/);
});
test('unsupported_events_before_mutation',()=>{
  assert.equal(SCHEDULE_RESOLUTION29.length,15);assert.ok(SCHEDULE_RESOLUTION29.every(s=>!s.enabled&&s.missing.length>0));
  assert.equal(SCHEDULE_RESOLUTION29.filter(s=>s.relational==='EXACT_SINGLE_JOURNAL_INSERT_WITH_RETAINED_AFTER_PROJECTION').length,1);
});
test('whole_engine_refusal',()=>assert.throws(()=>requireWholeInspectionMaterialization29(1_000_000),/MAXIMUM_LIVE_UNPROVED/));
test('store_connection_before_open_gate',()=>{
  const path=join(root,'native-artifacts/a29/qualification-must-not-create.sqlite');
  assert.equal(existsSync(path),false);
  assert.throws(()=>openStoreConnection29(path),/V2_CATALOG_AND_TRUSTED_SCRATCH/);
  assert.equal(existsSync(path),false);
  // The actual Store prototype has no publicly exposed raw Database accessor.
  assert.equal(Object.getOwnPropertyDescriptor(SqliteStore.prototype,'db'),undefined);
});
