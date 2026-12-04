/* One disposable FILE-BACKED connection at a time, actual pinned node:sqlite.
 * No application fixture, provider receipt, source database or U2 acceptance.
 */
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,realpathSync,readFileSync} from 'node:fs';
import {resolve,join,relative,isAbsolute} from 'node:path';
const extension=realpathSync(process.argv[2]),root=realpathSync(process.argv[3]);
assert.ok(root.startsWith(resolve('generated-artifacts/p212-a405/focused-') ));
const dir=join(root,'reader-fixture');mkdirSync(dir,{mode:0o700});
const file=join(dir,'owner.sqlite'),escaped=relative(root,file);
assert.ok(!escaped.startsWith('..')&&!isAbsolute(escaped));
assert.equal(process.version,'v26.13.0');
const source='2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3';
for(let pass=0;pass<2;pass++){
  const db=new DatabaseSync(file,{allowExtension:true});
  try{
    const version=db.prepare('select sqlite_version() as v,sqlite_source_id() as s').get();
    assert.equal(version.v,'3.54.0');assert.equal(version.s,source);
    db.loadExtension(extension,'sqlite3_catalogreader28_init');
    db.enableLoadExtension(false);
    /* Duplicate/reentrant extension initialization must not replace a live
     * reader arena or create another workspace. */
    db.enableLoadExtension(true);
    assert.throws(()=>db.loadExtension(extension,'sqlite3_catalogreader28_init'));
    db.enableLoadExtension(false);
    assert.throws(()=>db.prepare('select a28_catalog_begin()').get(),/PRIVATE_READ_TRANSACTION_REQUIRED/);
    /* The registered wrapper has no native Guardian transport and MUST refuse
     * rather than open an unreserved filesystem object. */
    assert.throws(()=>db.exec("ATTACH DATABASE 'file:/unapproved/catalog.sqlite?vfs=rahal-guardian-a405' AS denied"));
  }finally{db.close();}
}
const maps=readFileSync('/proc/self/maps','utf8').split('\n').filter(x=>x.includes('libatomic'));
console.log(JSON.stringify({event:'a405-reader-fixed-arena',node:process.version,sqlite:'3.54.0',
  sourceId:source,passes:2,connectionsConcurrent:1,fileBacked:true,
  reloadRefused:true,unconfiguredVfsRefused:true,libatomicMappings:maps,U2:'OPEN'}));
