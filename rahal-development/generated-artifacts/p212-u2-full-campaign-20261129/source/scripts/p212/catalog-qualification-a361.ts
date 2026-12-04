/** U2 disposable same-engine catalog/backup diagnostic, NOT the retained
 * Owner/Guardian acceptance path or whole-engine resource admission. No app DB
 * path argument is accepted. Every SQLite target is created exclusively below
 * the caller's fresh private test root before it is passed to node:sqlite. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {openSync,closeSync,constants,lstatSync,realpathSync,fstatSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {V2_RETAINED_SCHEMA_SQL,V2_METADATA,V2_CATALOG_SQL_PLAN} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
import {CATALOG_DECLARATIONS34,compareBoundedV2} from '../../artifacts/rahal/lib/rawEvidence/persistence/boundedComparator.node.ts';
import {BoundedV2PhysicalObservation} from '../../artifacts/rahal/lib/rawEvidence/persistence/boundedObservation.node.ts';
import {expectedCatalog36} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogManifestA36.node.ts';
import {acquirePrivateRowBody28} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts';
type Cell=string|number|null;
type Row=Record<string,Cell>;
type Statement={get(...v:Cell[]):Row|undefined;run(...v:Cell[]):unknown;iterate():Iterable<Cell[]>;setReturnArrays(v:boolean):void;close():void};
type DB={limits:Record<string,number>;prepare(sql:string):Statement;exec(sql:string):void;close():void;enableLoadExtension(v:boolean):void;loadExtension(path:string,entry:string):void};
const sqlite=createRequire(import.meta.url)('node:sqlite') as {
  Database:new(path:string,options:object)=>DB;Statement:Function;backup(db:DB,path:string,options:object):Promise<number>
};
const hash=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const root=process.env.RAHAL_P212_TEST_ROOT!;
assert(/^\/tmp\/rahal-p212-(?:a361|a37|a38)-[a-zA-Z0-9_-]+$/.test(root??'')&&realpathSync(root)===root);
assert(lstatSync(root).isDirectory()&&(lstatSync(root).mode&0o777)===0o700);
assert(!Object.hasOwn(process.env,'DATABASE_URL')&&!Object.hasOwn(process.env,'MIGRATION_DATABASE_URL'));
assert.equal(process.version,'v26.13.0');assert.equal(process.arch,'x64');assert.equal(process.platform,'linux');
assert.equal(typeof sqlite.Database,'function');assert.equal(typeof sqlite.Statement,'function');
const registered=new Map<string,{dev:bigint;ino:bigint}>();
function create(name:string){
  assert(/^[a-z0-9-]+\.sqlite$/.test(name));const path=join(root,name);
  const fd=openSync(path,constants.O_CREAT|constants.O_EXCL|constants.O_RDWR|constants.O_NOFOLLOW,0o600);
  try{
    const st=fstatSync(fd,{bigint:true});assert(st.isFile()&&st.nlink===1n);
    registered.set(path,{dev:st.dev,ino:st.ino});
    writeFileSync(join(root,'sqlite-targets.jsonl'),JSON.stringify({path,dev:String(st.dev),ino:String(st.ino),exclusive:true})+'\n',{flag:'a',mode:0o600});
  }finally{closeSync(fd);}
  return path;
}
function verify(path:string){
  const expected=registered.get(path);assert(expected);
  assert.equal(realpathSync(path),path);const st=lstatSync(path,{bigint:true});
  assert(st.isFile()&&st.nlink===1n&&st.dev===expected.dev&&st.ino===expected.ino);
  return {dev:String(st.dev),ino:String(st.ino),size:String(st.size),sha256:hash(readFileSync(path))};
}
function open(path:string,readOnly:boolean){
  verify(path);
  return new sqlite.Database(path,{readOnly,allowExtension:false,defensive:true,
    enableDoubleQuotedStringLiterals:false,enableForeignKeyConstraints:true,timeout:250});
}
function get(db:DB,sql:string,...values:Cell[]){
  const s=db.prepare(sql);try{return s.get(...values);}finally{s.close();}
}
function compileOptions(db:DB){
  const count=get(db,'SELECT count(*) AS n FROM pragma_compile_options')?.n;
  assert(Number.isSafeInteger(count)&&Number(count)>0&&Number(count)<=256);
  const stmt=db.prepare('SELECT compile_options FROM pragma_compile_options LIMIT 257'),values:string[]=[];
  stmt.setReturnArrays(true);
  try{
    for(const row of stmt.iterate()){
      assert(values.length<256&&row.length===1&&typeof row[0]==='string'&&Buffer.byteLength(row[0])<=1024);
      values.push(row[0]);
    }
  }finally{stmt.close();}
  assert.equal(values.length,count);return values;
}
function run(db:DB,sql:string,...values:Cell[]){
  const s=db.prepare(sql);try{return s.run(...values);}finally{s.close();}
}
function seed(path:string,ddl:string){
  const db=open(path,false);
  try{
    db.exec(`PRAGMA page_size=4096;PRAGMA journal_mode=DELETE;PRAGMA trusted_schema=OFF;${ddl}
      PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2;`);
    run(db,'INSERT INTO meta VALUES(1,2,?,?,?,?,?)',V2_METADATA.schema_identity,'a361-private-fixture',1,1,'{}');
  }finally{db.close();}
}
function observe(path:string){
  const before=verify(path),db=open(path,true);
  try{
    const runtime=get(db,'SELECT sqlite_version() AS version, sqlite_source_id() AS sourceID');
    assert.equal(runtime?.version,'3.54.0');
    assert.equal(runtime?.sourceID,'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3');
    const limits={length:65536,sqlLength:65536,attach:0};
    for(const [k,v] of Object.entries(limits)){db.limits[k]=v;assert.equal(db.limits[k],v);}
    db.enableLoadExtension(false);
    db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA mmap_size=0;PRAGMA temp_store=MEMORY;PRAGMA cache_size=-32;BEGIN');
    const readback=Object.fromEntries(['trusted_schema','query_only','mmap_size','temp_store','cache_size'].map(k=>[k,get(db,'PRAGMA '+k)]));
    assert.equal(readback.trusted_schema?.trusted_schema,0);assert.equal(readback.query_only?.query_only,1);
    assert.equal(readback.mmap_size?.mmap_size,0);assert.equal(readback.temp_store?.temp_store,2);
    assert.equal(readback.cache_size?.cache_size,-32);
    assert.equal(get(db,'SELECT count(*) AS n FROM (SELECT 1 FROM main.sqlite_schema LIMIT 65)')?.n,63,
      'PHYSICAL_INVENTORY_COUNT');
    const integrity=get(db,'PRAGMA integrity_check(1)');assert.equal(integrity?.integrity_check,'ok');
    assert.equal(get(db,'PRAGMA foreign_key_check'),undefined);
    const measured=V2_CATALOG_SQL_PLAN.map((q,p)=>{
      const expected=q.expectedRows??63,cols=Array.from({length:q.columns},(_,i)=>'c'+i);
      const sql=p===0?'SELECT trusted_schema FROM pragma_trusted_schema':
        p===84?'SELECT application_id FROM pragma_application_id':p===85?'SELECT user_version FROM pragma_user_version':q.sql;
      const bounded=`SELECT * FROM (${sql}) LIMIT ${expected+1}`;
      const cell=cols.map(c=>`CASE typeof(${c}) WHEN 'text' THEN length(CAST(${c} AS BLOB)) WHEN 'integer' THEN 8 ELSE 0 END`);
      const invalid=cols.map(c=>`(typeof(${c}) NOT IN ('text','integer','null') OR (typeof(${c})='integer' AND ${c} NOT BETWEEN -9007199254740991 AND 9007199254740991))`);
      const widest=cell.length===1?cell[0]:`max(${cell.join(',')})`;
      const metric=get(db,`WITH p(${cols.join(',')}) AS (${bounded}) SELECT count(*) AS n,
        coalesce(max(${widest}),0) AS widest,coalesce(sum(${cell.join('+')}),0) AS bytes,
        coalesce(max(${q.columns*5}+${cell.join('+')}),0) AS rowBytes,
        coalesce(max(${invalid.join(' OR ')}),0) AS invalid FROM p`)!;
      for(const key of ['n','widest','bytes','rowBytes','invalid'])assert(Number.isSafeInteger(metric[key])&&Number(metric[key])>=0);
      assert.equal(metric.n,expected,`PHYSICAL_PROJECTION_COUNT:${p}`);
      assert.equal(metric.invalid,0);assert(Number(metric.widest)<=32768);assert(Number(metric.rowBytes)<=65536);
      return {p,sql,bounded,columns:q.columns,rows:expected,bytes:Number(metric.bytes),
        widest:Number(metric.widest),rowBytes:Number(metric.rowBytes)};
    });
    // Every scalar preflight precedes wire allocation/row iteration. These
    // caps do NOT bound SQLite preparation, V8 or whole-process overhead.
    const length=32+measured.reduce((n,m)=>n+12+m.rows*m.columns*5+m.bytes,0);
    assert(length<=262144&&length>=32);
    const wire=Buffer.alloc(length);wire.write('RAHAL22\0');wire.writeUInt32BE(1,8);wire.writeUInt32BE(86,12);
    wire.writeBigUInt64BE(BigInt(length),16);wire.writeBigUInt64BE(BigInt(measured.reduce((n,m)=>n+m.rows,0)),24);
    let at=32;const projections:Cell[][][]=[];
    for(const m of measured){
      wire.writeUInt32BE(m.p,at);wire.writeUInt16BE(m.columns,at+4);wire.writeUInt32BE(m.rows,at+8);at+=12;
      const stmt=db.prepare(m.bounded),rows:Cell[][]=[];stmt.setReturnArrays(true);
      try{
        for(const row of stmt.iterate()){
          assert(rows.length<m.rows&&row.length===m.columns);let rowBytes=0;
          for(const value of row){
            assert(value===null||typeof value==='string'||typeof value==='number'&&Number.isSafeInteger(value));
            const size=value===null?0:typeof value==='string'?Buffer.byteLength(value):8;
            rowBytes+=5+size;assert(size<=32768&&rowBytes<=65536&&at+5+size<=wire.length);
            wire[at]=value===null?0:typeof value==='number'?1:2;wire.writeUInt32BE(size,at+1);at+=5;
            if(typeof value==='string')wire.write(value,at,size,'utf8');
            else if(typeof value==='number')wire.writeBigInt64BE(BigInt(value),at);
            at+=size;
          }rows.push(row);
        }
        assert.equal(rows.length,m.rows);
      }finally{stmt.close();}
      projections.push(rows);
    }
    assert.equal(at,length);const digest=hash(wire);
    const comparison=compareBoundedV2(BoundedV2PhysicalObservation.fromFixture(wire,digest,262144),'U2_PRE_ENFORCEMENT');
    const schema=projections[1];
    const counts={tables:schema.filter(r=>r[0]==='table').length,
      explicitIndexes:schema.filter(r=>r[0]==='index'&&r[3]!==null).length,
      primaryKeyAutoindexes:schema.filter(r=>r[0]==='index'&&r[3]===null).length,
      foreignKeys:projections.reduce((n,rows,p)=>p>=2&&p<29&&(p-2)%3===1?
        n+new Set(rows.map(row=>row[0])).size:n,0),
      triggers:schema.filter(r=>r[0]==='trigger').length};
    db.exec('ROLLBACK');
    return {runtime,compileOptions:compileOptions(db),readback,limits,nativeSchemaLimitConfiguredInThisDiagnostic:false,
      integrity,foreignKeyViolations:0,measured,counts,projections,
      foreignKeyColumnRows:measured.filter(m=>m.p>=2&&m.p<29&&(m.p-2)%3===1).reduce((n,m)=>n+m.rows,0),
      wire:{bytes:length,sha256:digest},comparison,before,
      qualificationScope:'ISOLATED_PHYSICAL_CATALOG_NOT_RETAINED_OWNER_ADMISSION'};
  }finally{db.close();assert.deepEqual(verify(path),before,'FIXTURE_SOURCE_CHANGED_DURING_OBSERVATION');}
}
const cases:Record<string,unknown>[]=[],expected=expectedCatalog36();
process.once('uncaughtException',error=>{
  // Preserve completed actual observations on a later harness/integration
  // failure. This is a failed receipt, never a successful negative test.
  writeFileSync(join(root,'partial-failed-receipt.json'),JSON.stringify({
    result:'FAILED',error:error.message,stack:error.stack,expected,cases
  },null,2),{flag:'wx',mode:0o600});
  console.error(error);process.exitCode=1;
});
const base=create('catalog-main.sqlite');seed(base,V2_RETAINED_SCHEMA_SQL);
const positive=observe(base);assert.equal(positive.comparison.status,'BASELINE_MATCH');
assert.deepEqual(positive.counts,{tables:9,explicitIndexes:46,primaryKeyAutoindexes:8,foreignKeys:39,triggers:0});
cases.push({name:'exact-file-backed-physical-catalog',result:'VERIFIED_ISOLATED',...positive});
const sourceBefore=verify(base),source=open(base,true),destination=create('catalog-backup.sqlite');
let pages:number;
try{
  const pageCount=get(source,'PRAGMA page_count')?.page_count,pageSize=get(source,'PRAGMA page_size')?.page_size;
  assert(Number.isSafeInteger(pageCount)&&Number(pageCount)>0&&pageSize===4096&&Number(pageCount)*4096<=8388608);
  pages=await sqlite.backup(source,destination,{rate:8});
  assert.equal(pages,pageCount);
}finally{source.close();}
assert.deepEqual(verify(base),sourceBefore);
const backed=observe(destination);assert.equal(backed.comparison.status,'BASELINE_MATCH');
cases.push({name:'same-engine-online-backup-main',result:'VERIFIED_ISOLATED',pages,
  sourceUnchanged:true,sourceBefore,sourceAfter:verify(base),...backed});
// Exercise the actual SAME-engine row reader and retained private acquisition,
// not a structural imitation. This still does not issue memory/disk admission.
const readerPath=process.env.RAHAL_P212_READER_PATH!,readerHash=process.env.RAHAL_P212_READER_SHA256!;
const workspace=fileURLToPath(new URL('../../',import.meta.url));
assert(readerPath.startsWith(workspace)&&
  /^generated-artifacts\/p212-(?:a361|a37|a38)\/round-[a-z0-9-]+\/catalog-reader\.so$/.test(readerPath.slice(workspace.length)));
assert(/^[a-f0-9]{64}$/.test(readerHash)&&realpathSync(readerPath)===readerPath);
const readerFd=openSync(readerPath,constants.O_RDONLY|constants.O_NOFOLLOW);
const diagnosticMapsBefore=readFileSync('/proc/self/maps','utf8');
try{
  const st=fstatSync(readerFd,{bigint:true});
  assert(st.isFile()&&st.nlink===1n&&(st.mode&0o222n)===0n&&st.uid===BigInt(process.getuid!()));
  assert.equal(hash(readFileSync(readerFd)),readerHash);
  const context=create('native-reader-context.sqlite'),before=verify(destination);
  const db=new sqlite.Database(context,{readOnly:true,allowExtension:true,defensive:true,
    enableDoubleQuotedStringLiterals:false,enableForeignKeyConstraints:true,timeout:250});
  try{
    assert.equal(db.limits.schema,undefined); // unsupported JS name is not a native limit
    db.loadExtension('/proc/self/fd/'+readerFd,'sqlite3_catalogreader28_init');
    db.enableLoadExtension(false);
    assert.throws(()=>db.loadExtension('/proc/self/fd/'+readerFd,'sqlite3_catalogreader28_init'));
    assert.throws(()=>get(db,"SELECT load_extension(?,?)",'/proc/self/fd/'+readerFd,'sqlite3_catalogreader28_init'));
    run(db,'ATTACH DATABASE ? AS scratch',destination);
    db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA scratch.mmap_size=0;BEGIN');
    const acquired=acquirePrivateRowBody28(db);
    assert.equal(acquired.comparison.status,'BASELINE_MATCH');
    assert.equal(acquired.applicationAdmission,'CLOSED');assert.equal(acquired.memoryAdmission,'UNPROVED');
    db.exec('ROLLBACK');
    cases.push({name:'actual-same-engine-native-row-reader',result:'VERIFIED_ISOLATED',
      comparison:acquired.comparison,receipt:acquired.receipt,extensionSHA256:readerHash,
      extensionLoadingDisabledAfterBootstrap:true,memoryAdmission:acquired.memoryAdmission});
  }finally{db.close();assert.deepEqual(verify(destination),before);}
  assert.equal(hash(readFileSync(readerPath)),readerHash);
}finally{closeSync(readerFd);}
const mutations=[
  ['missing-index',V2_RETAINED_SCHEMA_SQL+`;DROP INDEX ${CATALOG_DECLARATIONS34.explicitIndexes[0].name};`],
  ['extra-index',V2_RETAINED_SCHEMA_SQL+';CREATE INDEX a38_extra_index ON rides(next_ordinal);'],
  ['missing-table',V2_RETAINED_SCHEMA_SQL+';DROP TABLE rides;'],
  ['extra-table',V2_RETAINED_SCHEMA_SQL+';CREATE TABLE a38_extra_table(id INTEGER PRIMARY KEY);'],
  ['missing-autoindex',V2_RETAINED_SCHEMA_SQL.replace('key TEXT PRIMARY KEY COLLATE BINARY','key TEXT NOT NULL COLLATE BINARY')],
  ['missing-fk',V2_RETAINED_SCHEMA_SQL.replace(/,\n  CONSTRAINT fk_sessions_scope FOREIGN KEY [^\n]+/,'')],
  ['column-order',V2_RETAINED_SCHEMA_SQL.replace('key TEXT PRIMARY KEY COLLATE BINARY,\n  account_key TEXT NOT NULL COLLATE BINARY',
    'account_key TEXT NOT NULL COLLATE BINARY,\n  key TEXT PRIMARY KEY COLLATE BINARY')],
  ['changed-collation',V2_RETAINED_SCHEMA_SQL.replace('incarnation TEXT NOT NULL COLLATE BINARY','incarnation TEXT NOT NULL COLLATE NOCASE')],
  ['wrong-fk-action',V2_RETAINED_SCHEMA_SQL.replace('ON DELETE NO ACTION','ON DELETE RESTRICT')],
  ['generated-hidden',V2_RETAINED_SCHEMA_SQL.replace(') STORED',') VIRTUAL')],
  ['unexpected-trigger',V2_RETAINED_SCHEMA_SQL+';CREATE TRIGGER a361_unexpected AFTER INSERT ON rides BEGIN SELECT 1;END;'],
  ['altered-check',V2_RETAINED_SCHEMA_SQL.replace('CHECK (','CHECK (1 OR ')],
  ['wrong-fk-timing',V2_RETAINED_SCHEMA_SQL.replace('DEFERRABLE INITIALLY DEFERRED','NOT DEFERRABLE INITIALLY IMMEDIATE')],
] as const;
for(const [name,ddl] of mutations){
  assert.notEqual(ddl,V2_RETAINED_SCHEMA_SQL);const path=create(name+'.sqlite');seed(path,ddl);
  let refused=false,detail:unknown;
  try{const observed=observe(path);refused=observed.comparison.status==='INCOMPATIBLE';detail=observed;}
  catch(error){
    const message=error instanceof Error?error.message:String(error);
    // An unrelated constructor, parser, profile, cleanup or runtime failure is
    // NOT a successful negative catalog test.
    assert(message.includes('PHYSICAL_PROJECTION_COUNT:')||message.includes('PHYSICAL_INVENTORY_COUNT'),
      'UNEXPECTED_NEGATIVE_FAILURE:'+message);
    refused=true;detail={error:message};
  }
  assert(refused,'MUTATED_CATALOG_ACCEPTED:'+name);
  // Independently exercise the production SAME-engine native stream on every
  // mutation. The earlier scalar diagnostic is not substituted for this path.
  const before=verify(path),ctx=create(name+'-native.sqlite');
  const db=new sqlite.Database(ctx,{readOnly:true,allowExtension:true,defensive:true});
  const fd=openSync(readerPath,constants.O_RDONLY|constants.O_NOFOLLOW);
  let nativeError='';
  try{
    assert.equal(hash(readFileSync(fd)),readerHash);
    db.loadExtension('/proc/self/fd/'+fd,'sqlite3_catalogreader28_init');db.enableLoadExtension(false);
    try{
      run(db,'ATTACH DATABASE ? AS scratch',path);
      db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA scratch.mmap_size=0;BEGIN');
      acquirePrivateRowBody28(db);
    }catch(error){nativeError=error instanceof Error?error.message:String(error);}
    assert.match(nativeError,/A34_EXACT_PHYSICAL_INVENTORY|A28_INCOMPLETE_PROJECTION|A28_PHYSICAL_CATALOG_INCOMPATIBLE|A28_CATALOG_PREPARE|too many schema objects/i,
      'UNEXPECTED_NATIVE_NEGATIVE_FAILURE:'+name+':'+nativeError);
  }finally{db.close();closeSync(fd);assert.deepEqual(verify(path),before);}
  cases.push({name,result:'REFUSED_AS_REQUIRED',detail,nativeError,nativeSourceUnchanged:true,after:verify(path)});
}
// Actual COMMIT behavior, auxiliary two-table fixtures. This is deliberately
// NOT labeled as a test of all 39 frozen-schema FK insertion paths.
for(const deferred of [false,true]){
  const path=create(deferred?'timing-deferred.sqlite':'timing-immediate.sqlite'),db=open(path,false);
  try{
    db.exec(`PRAGMA foreign_keys=ON;CREATE TABLE parent(id INTEGER PRIMARY KEY);
      CREATE TABLE child(id INTEGER PRIMARY KEY,p INTEGER REFERENCES parent(id) ${deferred?'DEFERRABLE INITIALLY DEFERRED':'NOT DEFERRABLE INITIALLY IMMEDIATE'});BEGIN`);
    let insertRejected=false,commitRejected=false;
    try{db.exec('INSERT INTO child VALUES(1,999)');}catch{insertRejected=true;}
    if(deferred){assert(!insertRejected);try{db.exec('COMMIT');}catch{commitRejected=true;}assert(commitRejected);db.exec('ROLLBACK');}
    else {assert(insertRejected);db.exec('ROLLBACK');}
    assert.equal(get(db,'SELECT count(*) AS n FROM child')?.n,0);
    cases.push({name:deferred?'auxiliary-deferred-commit':'auxiliary-immediate-statement',result:'VERIFIED_AUXILIARY',insertRejected,commitRejected});
  }finally{db.close();}
}
console.log(JSON.stringify({expected,cases,selected:cases.length,passed:cases.length,failed:0,skipped:0,
  runtime:{execPath:process.execPath,version:process.version,arch:process.arch,pid:process.pid,
    abi:process.versions.modules,napi:process.versions.napi,v8:process.versions.v8,uv:process.versions.uv,
    nodeSHA256:hash(readFileSync('/proc/self/exe'))},
  loadedMappings:{beforeNative:diagnosticMapsBefore,afterNative:readFileSync('/proc/self/maps','utf8'),
    classification:'DISPLAY_ONLY_NOT_CAUSAL_BACKING_PROOF'},
  finalFiles:[...registered.keys()].map(path=>({path,...verify(path)})),
  scope:'U2_FOCUSED_FILE_BACKED_CATALOG_AND_BACKUP_DIAGNOSTIC',
  profile:'diagnostic profile; not complete retained Scratch profile qualification',
  fullAcceptance:false,sourceImmutableWithinReadBackupChecks:true,
  actualOwnerGuardianLifecycle:false,runtimeClosureComplete:false,applicationAdmission:'CLOSED',
  nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accounting:{complete:false},
  U1:'CLOSED',U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED'},null,2));
