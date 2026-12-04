/* Changed reader preflight only, NOT integrated U2 acceptance. Real approved
 * SQLite, isolated file-backed fixtures, no application DB/provider access. */
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,realpathSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join,relative,isAbsolute} from 'node:path';
import {V2_RETAINED_SCHEMA_SQL,V2_METADATA} from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
import {BoundedV2PhysicalObservation} from '../../artifacts/rahal/lib/rawEvidence/persistence/boundedObservation.node.ts';
import {compareBoundedV2} from '../../artifacts/rahal/lib/rawEvidence/persistence/boundedComparator.node.ts';
const extension=realpathSync(process.argv[2]),root=realpathSync(process.argv[3]);
const entry=process.argv[4]??'sqlite3_catalogreader28_init';
assert(root.startsWith(resolve('generated-artifacts/p212-a407/focused-')));
assert(!Object.hasOwn(process.env,'DATABASE_URL')&&!Object.hasOwn(process.env,'MIGRATION_DATABASE_URL'));
assert.equal(process.version,'v26.13.0');
const dir=join(root,'reader-fixtures');mkdirSync(dir,{mode:0o700});
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const results=[];
for(const [name,incarnation,rejected] of [['valid','a407-private',false],['oversized','x'.repeat(32769),true]]){
  const file=join(dir,name+'.sqlite'),host=join(dir,name+'-host.sqlite');
  const escaped=relative(root,file);assert(!escaped.startsWith('..')&&!isAbsolute(escaped));
  const seed=new DatabaseSync(file);
  try{
    seed.exec(`PRAGMA page_size=4096;PRAGMA trusted_schema=OFF;${V2_RETAINED_SCHEMA_SQL}
      PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2;`);
    const stmt=seed.prepare('INSERT INTO meta VALUES(1,2,?,?,?,?,?)');
    try{stmt.run(V2_METADATA.schema_identity,incarnation,1,1,'{}');}finally{stmt.close();}
  }finally{seed.close();}
  const before=digest(file),db=new DatabaseSync(host,{allowExtension:true});
  const scalar=sql=>{const s=db.prepare(sql);try{return s.get().v;}finally{s.close();}};
  try{
    assert.equal(scalar('select sqlite_version() AS v'),'3.54.0');
    assert.equal(scalar('select sqlite_source_id() AS v'),'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3');
    db.loadExtension(extension,entry);
    if(entry==='sqlite3_catalog28_init'){
      assert.equal(scalar('select a23_limit(0,-1) AS v'),65536);
      assert.equal(scalar('select a30_scratch_close_policy() AS v'),1);
      assert.throws(()=>db.loadExtension(extension,entry));
      assert.equal(scalar('select a23_limit(0,-1) AS v'),65536);
    }
    db.enableLoadExtension(false);
    const attach=db.prepare('ATTACH DATABASE ? AS scratch');
    try{attach.run('file:'+file+'?mode=ro');}finally{attach.close();}
    db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA scratch.mmap_size=0;BEGIN');
    if(rejected){
      assert.throws(()=>scalar('select a28_catalog_begin() AS v'),/A407_PREMATERIALIZATION_CATALOG_BOUND/);
      results.push({case:name,preflight:'REFUSED_BEFORE_OBSERVATION_BUFFER_OR_ROW_BLOB'});
    }else{
      assert.equal(scalar('select a28_catalog_begin() AS v'),65536);
      /* Fixture output allocation occurs only AFTER all native preflights.
       * This is not production whole-engine memory admission. */
      const wire=Buffer.alloc(262144);let frames=0,bytes=0;
      for(;;){
        const row=scalar('select a28_catalog_next() AS v');if(row===null)break;
        assert(row instanceof Uint8Array&&row.length<=65536&&++frames<=16384);
        assert(bytes+32+row.length<=wire.length);wire.set(row,32+bytes);bytes+=row.length;
      }
      const receipt=JSON.parse(scalar('select a28_catalog_finish() AS v'));
      assert.equal(receipt.bodyBytes,bytes);assert.equal(receipt.projections,86);
      wire.write('RAHAL22\0',0,'binary');wire.writeUInt32BE(1,8);wire.writeUInt32BE(86,12);
      wire.writeBigUInt64BE(BigInt(bytes+32),16);wire.writeBigUInt64BE(BigInt(receipt.rows),24);
      const body=wire.subarray(32,32+bytes);
      assert.equal(createHash('sha256').update(body).digest('hex'),receipt.sha256);
      const data=wire.subarray(0,32+bytes),sha=createHash('sha256').update(data).digest('hex');
      const sink=BoundedV2PhysicalObservation.receiver(data.length,sha,262144);
      sink.write(data);const comparison=compareBoundedV2(sink.end(),'U2_PRE_ENFORCEMENT');
      assert.equal(comparison.status,'BASELINE_MATCH');
      writeFileSync(join(root,'physical-observation.rah22'),data,{flag:'wx'});
      writeFileSync(join(root,'physical-comparison.json'),JSON.stringify({receipt,sha256:sha,comparison,
        mandatoryAcceptance:false,guardianAuthority:false},null,2)+'\n',{flag:'wx'});
      results.push({case:name,preflight:'EXACT_ALL_86',bytes,rows:receipt.rows,frames});
    }
    db.exec('ROLLBACK');
    /* Reader initialization must not reserve the VFS name with a null host. */
    assert.throws(()=>db.exec("ATTACH DATABASE 'file:/unapproved/catalog.sqlite?vfs=rahal-guardian-a405' AS absent"));
  }finally{db.close();}
  assert.equal(digest(file),before);
}
console.log(JSON.stringify({event:'a407-native-catalog-preflight',results,sourceUnchanged:true,
  internalSQLiteAllocationBounds:'UNKNOWN',mandatoryU2Acceptance:'NOT RUN'}));
