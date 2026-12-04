/** Real file-backed same-engine profile/type/giant-value diagnostics.
 * Uses the production reader plus a separately built diagnostic extension.
 * Never a substitute for retained Owner/all-actor or whole-engine admission. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {closeSync,constants,fstatSync,lstatSync,openSync,readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {V2_RETAINED_SCHEMA_SQL,V2_METADATA} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
type DB={prepare(sql:string):{get(...v:unknown[]):Record<string,unknown>|undefined;close():void};exec(sql:string):void;close():void;loadExtension(p:string,e:string):void;enableLoadExtension(v:boolean):void};
const sqlite=createRequire(import.meta.url)('node:sqlite') as {Database:new(p:string,o:object)=>DB};
const root=process.env.RAHAL_P212_TEST_ROOT!,workspace=fileURLToPath(new URL('../../',import.meta.url));
assert(/^\/tmp\/rahal-p212-a38-[a-zA-Z0-9_-]+$/.test(root)&&realpathSync(root)===root);
assert((lstatSync(root).mode&0o777)===0o700);
assert(!Object.hasOwn(process.env,'DATABASE_URL')&&!Object.hasOwn(process.env,'MIGRATION_DATABASE_URL'));
const hash=(data:Uint8Array)=>createHash('sha256').update(data).digest('hex');
assert.equal(hash(readFileSync('/proc/self/exe')),'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b');
const registered=new Map<string,{dev:bigint;ino:bigint}>();
function create(name:string){
  assert(/^[a-z0-9-]+\.sqlite$/.test(name));const path=join(root,name);
  const fd=openSync(path,constants.O_CREAT|constants.O_EXCL|constants.O_RDWR|constants.O_NOFOLLOW,0o600);
  try{const s=fstatSync(fd,{bigint:true});assert(s.isFile()&&s.nlink===1n);registered.set(path,{dev:s.dev,ino:s.ino});}
  finally{closeSync(fd);}return path;
}
function verify(path:string){
  const e=registered.get(path),s=lstatSync(path,{bigint:true});assert(e&&s.isFile()&&s.nlink===1n);
  assert(s.dev===e.dev&&s.ino===e.ino&&realpathSync(path)===path);
  assert(s.size<=8388608n);return {sha256:hash(readFileSync(path)),dev:String(s.dev),ino:String(s.ino),bytes:String(s.size)};
}
function get(db:DB,sql:string,...v:unknown[]){
  const s=db.prepare(sql);try{return s.get(...v);}finally{s.close();}
}
const pins:number[]=[];
function pin(key:string,filename:string){
  const p=process.env[key]!;
  assert(p.startsWith(workspace)&&new RegExp('^generated-artifacts/p212-a38/round-[a-z0-9-]+/'+filename+'$').test(p.slice(workspace.length)));
  assert.equal(realpathSync(p),p);
  const fd=openSync(p,constants.O_RDONLY|constants.O_NOFOLLOW),s=fstatSync(fd,{bigint:true});pins.push(fd);
  assert(s.isFile()&&s.nlink===1n&&(s.mode&0o222n)===0n&&s.uid===BigInt(process.getuid!()));
  assert.equal(hash(readFileSync(fd)),process.env[key+'_SHA256']);return '/proc/self/fd/'+fd;
}
const reader=pin('RAHAL_P212_READER_PATH','catalog-reader\\.so'),
  diagnostic=pin('RAHAL_P212_LIMITS_PATH','reader-limits\\.so');
const limits=[
  [0,65536,'length'],[1,65536,'sql-length'],[2,64,'column'],[3,64,'expr-depth'],
  [4,8,'compound-select'],[5,250000,'vdbe-op'],[6,128,'function-arg'],[7,1,'attached'],
  [9,16,'variable-number'],[10,0,'trigger-depth'],[13,64,'schema'],
] as const;
const cases:unknown[]=[];
function seed(name:string,change?:string){
  const p=create(name+'.sqlite'),db=new sqlite.Database(p,{allowExtension:false});
  try{
    // STRICT TEXT itself refuses BLOB/INTEGER. To reach the reader's actual
    // storage-class guard, deliberately alter this one disposable declaration
    // to STRICT ANY; do not disable defensive/trusted-schema controls.
    const ddl=name==='blob-type'||name==='integer-type'||name==='giant-blob'?
      V2_RETAINED_SCHEMA_SQL.replace('incarnation TEXT NOT NULL COLLATE BINARY','incarnation ANY NOT NULL COLLATE BINARY'):
      V2_RETAINED_SCHEMA_SQL;
    db.exec(`PRAGMA page_size=4096;${ddl};PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2;`);
    get(db,'INSERT INTO meta VALUES(1,2,?,?,?,?,?)',V2_METADATA.schema_identity,'a38-bounded-fixture',1,1,'{}');
    if(change)db.exec(change);
  }finally{db.close();}verify(p);return p;
}
const source=seed('profile-source'),before=verify(source);
try{
  for(const [id,cap,label] of limits){
    const ctx=create('profile-'+label+'.sqlite'),db=new sqlite.Database(ctx,{readOnly:true,allowExtension:true,defensive:true});
    try{
      db.loadExtension(diagnostic,'sqlite3_testlimits38_init');db.enableLoadExtension(false);
      const readback=limits.map(([n,v,k])=>{assert.equal(get(db,'SELECT a38_test_limit(?,NULL) AS v',n)?.v,v);return {id:n,maximum:v,name:k};});
      get(db,'ATTACH DATABASE ? AS scratch',source);
      const changed=cap===0?1:cap-1;
      assert.equal(get(db,'SELECT a38_test_limit(?,?) AS v',id,changed)?.v,changed);
      db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;BEGIN');
      assert.throws(()=>get(db,'SELECT a28_catalog_begin()'),/A38_CATALOG_LIMIT_PROFILE_CHANGED/);
      cases.push({name:'native-profile-readback-and-drift-'+label,passed:true,readback,
        changedLimit:{id,value:changed},productionGuardRefused:true,fixture:verify(ctx)});
    }finally{db.close();assert.deepEqual(verify(source),before);}
  }
  for(const [name,change,reason] of [
    ['blob-type',"UPDATE meta SET incarnation=x'00'",/A28_STORAGE_CLASS/],
    ['integer-type',"UPDATE meta SET incarnation=123",/A28_STORAGE_CLASS/],
    ['giant-text',"UPDATE meta SET incarnation=printf('%.*c',65537,'x')",/A28_EXTRA_OR_INVALID_ROW/],
    ['giant-blob',"UPDATE meta SET incarnation=zeroblob(65537)",/A28_EXTRA_OR_INVALID_ROW/],
  ] as const){
    const p=seed(name,change),initial=verify(p),ctx=create(name+'-context.sqlite');
    const db=new sqlite.Database(ctx,{readOnly:true,allowExtension:true,defensive:true});
    try{
      db.loadExtension(reader,'sqlite3_catalogreader28_init');db.enableLoadExtension(false);
      // Diagnostic-only mutator is absent from the production artifact.
      assert.throws(()=>get(db,'SELECT a38_test_limit(0,NULL)'),/no such function/);
      get(db,'ATTACH DATABASE ? AS scratch',p);
      db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA scratch.mmap_size=0;BEGIN');
      assert.equal(get(db,'SELECT a28_catalog_begin() AS v')?.v,65536);
      let frames=0,bytes=0,error='';
      try{for(;;){
        const chunk=get(db,'SELECT a28_catalog_next() AS v')?.v;
        if(chunk===null)break;
        assert(chunk instanceof Uint8Array&&chunk.byteLength<=65536);
        assert(++frames<=8278);bytes+=chunk.byteLength;assert(bytes<=262112);
      }}catch(e){error=e instanceof Error?e.message:String(e);}
      assert.match(error,reason);
      cases.push({name,passed:true,expectedRefusal:error,frames,bytes,source:initial,
        diagnosticMutatorAbsentFromProduction:true,
        declarationChangedToAnyForTypeFixture:name!=='giant-text',wholeEngineR3:false});
    }finally{db.close();assert.deepEqual(verify(p),initial);}
  }
  console.log(JSON.stringify({cases,passed:cases.length,failed:0,skipped:0,
    runtime:process.version,sourceUnchanged:true,nativeLimitsBeforeScratchAttach:true,
    wholeEngineR3:false,hardHeapLimitProved:false,actualOwnerGuardianLifecycle:false,
    U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED'},null,2));
}finally{for(const fd of pins)closeSync(fd);}
