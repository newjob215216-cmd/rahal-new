/** Same-engine native reader boundaries on current-test registered files.
 * Not retained Owner/Guardian qualification or whole-engine R3 admission. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {closeSync,constants,fstatSync,lstatSync,openSync,readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {V2_RETAINED_SCHEMA_SQL,V2_METADATA} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
type Statement={get(...args:unknown[]):Record<string,unknown>|undefined;close():void};
type DB={prepare(sql:string):Statement;exec(sql:string):void;close():void;loadExtension(path:string,entry:string):void;enableLoadExtension(v:boolean):void};
const sqlite=createRequire(import.meta.url)('node:sqlite') as {Database:new(path:string,options:object)=>DB};
const root=process.env.RAHAL_P212_TEST_ROOT!,reader=process.env.RAHAL_P212_READER_PATH!;
const workspace=fileURLToPath(new URL('../../',import.meta.url));
const hash=(data:Uint8Array)=>createHash('sha256').update(data).digest('hex');
assert(/^\/tmp\/rahal-p212-(?:a37|a38)-[a-zA-Z0-9_-]+$/.test(root)&&realpathSync(root)===root);
assert((lstatSync(root).mode&0o777)===0o700);
assert(reader.startsWith(workspace)&&/^generated-artifacts\/p212-(?:a37|a38)\/round-[a-z0-9-]+\/catalog-reader\.so$/.test(reader.slice(workspace.length)));
assert(realpathSync(reader)===reader);
assert(!Object.hasOwn(process.env,'DATABASE_URL')&&!Object.hasOwn(process.env,'MIGRATION_DATABASE_URL'));
assert.equal(hash(readFileSync('/proc/self/exe')),'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b');
const readerFd=openSync(reader,constants.O_RDONLY|constants.O_NOFOLLOW),rs=fstatSync(readerFd,{bigint:true});
assert(rs.isFile()&&rs.nlink===1n&&(rs.mode&0o222n)===0n&&rs.uid===BigInt(process.getuid!()));
assert.equal(hash(readFileSync(readerFd)),process.env.RAHAL_P212_READER_SHA256);
const loaded='/proc/self/fd/'+readerFd,registered=new Map<string,{dev:bigint;ino:bigint}>();
function create(name:string){
  assert(/^[a-z0-9-]+\.sqlite$/.test(name));const path=join(root,name);
  const fd=openSync(path,constants.O_CREAT|constants.O_EXCL|constants.O_RDWR|constants.O_NOFOLLOW,0o600);
  try{const s=fstatSync(fd,{bigint:true});assert(s.isFile()&&s.nlink===1n);registered.set(path,{dev:s.dev,ino:s.ino});}
  finally{closeSync(fd);}
  return path;
}
function verify(path:string){
  const expected=registered.get(path),s=lstatSync(path,{bigint:true});assert(expected);
  assert(s.isFile()&&s.nlink===1n&&s.dev===expected.dev&&s.ino===expected.ino&&realpathSync(path)===path);
  return {sha256:hash(readFileSync(path)),dev:String(s.dev),ino:String(s.ino),bytes:String(s.size)};
}
function get(db:DB,sql:string,...args:unknown[]){
  const statement=db.prepare(sql);try{return statement.get(...args);}finally{statement.close();}
}
const cases:unknown[]=[];
try{
  for(const name of ['cell-max','cell-plus-one','invalid-utf8','aggregate-plus-one','schema-plus-one']){
    const source=create('boundary-'+name+'.sqlite');
    let ddl=V2_RETAINED_SCHEMA_SQL;
    if(name==='aggregate-plus-one'){
      const comment='/*'+ 'x'.repeat(7200)+'*/';
      ddl=ddl.replace(/(CREATE (?:UNIQUE )?INDEX \S+)( ON )/g,'$1 '+comment+'$2');
      assert.notEqual(ddl,V2_RETAINED_SCHEMA_SQL);
    }
    let db=new sqlite.Database(source,{allowExtension:false,enableForeignKeyConstraints:true});
    try{
      db.exec(`PRAGMA page_size=4096;${ddl};PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2;`);
      const incarnation=name==='cell-max'?'x'.repeat(32768):name==='cell-plus-one'?'x'.repeat(32769):'bounded-fixture';
      get(db,'INSERT INTO meta VALUES(1,2,?,?,?,?,?)',V2_METADATA.schema_identity,incarnation,1,1,'{}');
      if(name==='invalid-utf8')db.exec("UPDATE meta SET incarnation=CAST(x'80' AS TEXT)");
      if(name==='schema-plus-one')db.exec('CREATE VIEW a37_extra AS SELECT 1');
    }finally{db.close();}
    const before=verify(source),context=create('context-'+name+'.sqlite');
    db=new sqlite.Database(context,{readOnly:true,allowExtension:true,defensive:true});
    let chunks=0,bodyBytes=0,error:string|undefined;
    try{
      assert.equal(get(db,'SELECT sqlite_version() AS v')?.v,'3.54.0');
      assert.equal(get(db,'SELECT sqlite_source_id() AS v')?.v,
        '2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3');
      db.loadExtension(loaded,'sqlite3_catalogreader28_init');db.enableLoadExtension(false);
      // Known valid module and entrypoint, not a nonexistent-path negative.
      assert.throws(()=>get(db,'SELECT load_extension(?,?)',loaded,'sqlite3_catalogreader28_init'),
        /not authorized|extension loading is disabled/i);
      try{
        get(db,'ATTACH DATABASE ? AS scratch',source);
        db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA scratch.mmap_size=0;BEGIN');
        assert.equal(get(db,'SELECT a28_catalog_begin() AS v')?.v,65536);
        for(;;){
          const chunk=get(db,'SELECT a28_catalog_next() AS v')?.v;
          if(chunk===null)break;
          assert(chunk instanceof Uint8Array&&chunk.byteLength>0&&chunk.byteLength<=65536);
          assert(++chunks<=8192+86);bodyBytes+=chunk.byteLength;assert(bodyBytes<=262144-32);
        }
        assert.equal(typeof get(db,'SELECT a28_catalog_finish() AS v')?.v,'string');
      }catch(e){error=e instanceof Error?e.message:String(e);}
      if(name==='cell-max')assert.equal(error,undefined);
      if(name==='cell-plus-one')assert.match(error??'',/A28_CELL_BOUND/);
      if(name==='invalid-utf8')assert.match(error??'',/A28_INVALID_UTF8/);
      if(name==='aggregate-plus-one')assert.match(error??'',/A28_TOTAL_OBSERVATION_BOUND/);
      if(name==='schema-plus-one')assert.match(error??'',/too many schema objects/i);
      cases.push({name,passed:true,chunks,bodyBytes,expectedRefusal:error??null,
        sourceBefore:before,extensionLoadingDisabledWithValidArtifact:true});
    }finally{db.close();assert.deepEqual(verify(source),before);}
  }
  assert.equal(hash(readFileSync(reader)),process.env.RAHAL_P212_READER_SHA256);
  console.log(JSON.stringify({cases,passed:cases.length,failed:0,skipped:0,
    runtime:process.version,extensionSHA256:process.env.RAHAL_P212_READER_SHA256,
    extensionPin:{path:reader,fd:readerFd,dev:String(rs.dev),ino:String(rs.ino),mode:String(rs.mode),
      uid:String(rs.uid),links:String(rs.nlink),bytes:String(rs.size),backingMappingProof:false},
    sourceUnchanged:true,actualOwnerGuardianLifecycle:false,wholeEngineR3:false,
    applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
    accounting:{complete:false},U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED'},null,2));
}finally{closeSync(readerFd);}
