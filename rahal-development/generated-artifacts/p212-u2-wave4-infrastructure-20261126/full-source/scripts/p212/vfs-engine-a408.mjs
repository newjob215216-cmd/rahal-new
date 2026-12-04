/* Empty, disposable test bootstrap only. Native target connections explicitly
 * select the VFS; synthetic callbacks do not establish Guardian authority. */
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,realpathSync,lstatSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
const extension=realpathSync(process.argv[2]),root=realpathSync(process.argv[3]);
const parts=relative(realpathSync('generated-artifacts/p212-a408'),root).split(sep);
assert(parts.length===2&&/^focused-[0-9]+$/.test(parts[0])&&parts[1]==='wal-fixture');
assert.equal(lstatSync(root).mode&0o777,0o700);
assert.equal(extension,join(resolve(root,'..'),'test-vfs.so'));
assert(!Object.hasOwn(process.env,'DATABASE_URL')&&!Object.hasOwn(process.env,'MIGRATION_DATABASE_URL'));
const db=new DatabaseSync(join(root,'bootstrap.sqlite'),{allowExtension:true});
try{
  const identity=db.prepare('SELECT sqlite_version() AS version,sqlite_source_id() AS source').get();
  assert.equal(identity.version,'3.54.0');
  assert.equal(identity.source,'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3');
  assert.equal(typeof (await import('node:sqlite')).backup,'function');
  db.loadExtension(extension,'sqlite3_testvfs407_init');db.enableLoadExtension(false);
}finally{db.close();}
const maps=readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('libatomic.so.'));
assert(maps.length>0);
assert(maps.every(s=>s.endsWith('/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1.2.0')));
console.log(JSON.stringify({event:'a408-typed-wal-bootstrap-closed',applicationData:false,guardianAuthority:false,
  backupExportPresent:true,supportMappings:maps,mappingBackingProof:'UNKNOWN'}));
