/* Bootstrap is empty and disposable. Real target connections are opened
 * afterwards by the test DSO, explicitly selecting the registered VFS. */
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {realpathSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
const extension=realpathSync(process.argv[2]),root=realpathSync(process.argv[3]);
assert(root.startsWith(resolve('generated-artifacts/p212-a407/focused-')));
assert.equal(lstatSync(root).mode&0o777,0o700);
assert(!Object.hasOwn(process.env,'DATABASE_URL')&&!Object.hasOwn(process.env,'MIGRATION_DATABASE_URL'));
const db=new DatabaseSync(join(root,'bootstrap.sqlite'),{allowExtension:true});
try{
  db.loadExtension(extension,'sqlite3_testvfs407_init');db.enableLoadExtension(false);
}finally{db.close();}
console.log(JSON.stringify({event:'a407-vfs-test-bootstrap-closed',applicationData:false,guardianAuthority:false}));
