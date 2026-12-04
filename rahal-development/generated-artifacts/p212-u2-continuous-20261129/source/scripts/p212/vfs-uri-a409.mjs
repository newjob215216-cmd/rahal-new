/* Changed paths only; explicit disposable fixture and sanitized child env.
 * Test-only automatic callback verifies the ACTUAL Node-opened sqlite3*.
 * No claim that the production Owner/Guardian bootstrap has been wired. */
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,realpathSync,lstatSync,existsSync} from 'node:fs';
import {join,relative,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
const extension=realpathSync(process.argv[2]),root=realpathSync(process.argv[3]);
const parts=relative(realpathSync('generated-artifacts/p212-a409'),root).split(sep);
assert(parts.length===2&&/^focused-[0-9]+$/.test(parts[0])&&parts[1]==='uri-fixture');
assert.equal(lstatSync(root).mode&0o777,0o700);
assert.equal(extension,join(realpathSync(join(root,'..')),'uri-test.so'));
assert(!Object.hasOwn(process.env,'DATABASE_URL')&&!Object.hasOwn(process.env,'MIGRATION_DATABASE_URL'));
const bootstrap=new DatabaseSync(join(root,'bootstrap.sqlite'),{allowExtension:true});
let target;
try{
  const identity=bootstrap.prepare('SELECT sqlite_version() AS version,sqlite_source_id() AS source').get();
  assert.equal(identity.version,'3.54.0');
  assert.equal(identity.source,'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3');
  bootstrap.loadExtension(extension,'sqlite3_urivfs409_init');bootstrap.enableLoadExtension(false);
  const unavailable=pathToFileURL(join(root,'must-not-exist.sqlite'));
  unavailable.searchParams.set('vfs','unregistered-a409-no-fallback');
  assert.throws(()=>new DatabaseSync(unavailable.href));
  assert(!existsSync(join(root,'must-not-exist.sqlite')));
  const uri=pathToFileURL(join(root,'catalog.sqlite'));
  uri.searchParams.set('vfs','rahal-guardian-a405');uri.searchParams.set('mode','rwc');
  target=new DatabaseSync(uri.href,{allowExtension:false});
  assert.equal(target.prepare('SELECT a409_test_target() AS ok').get().ok,1);
  target.exec("CREATE TABLE uri_probe(id INTEGER PRIMARY KEY,value TEXT);INSERT INTO uri_probe VALUES(1,'bounded-uri');");
  assert.equal(target.prepare('SELECT value FROM uri_probe WHERE id=1').get().value,'bounded-uri');
  assert.equal(target.prepare('SELECT a409_test_target() AS ok').get().ok,1);
  target.close();target=undefined;
  assert.equal(bootstrap.prepare('SELECT a409_test_totals() AS ok').get().ok,1);
}finally{target?.close();bootstrap.close();}
const mappings=readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('libatomic.so.'));
assert(mappings.length>0&&mappings.every(s=>s.endsWith(
  '/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1.2.0')));
console.log(JSON.stringify({event:'a409-uri-fixture-closed',supportMappings:mappings,
  mappingBackingProof:'UNKNOWN',productionOwnerWired:false,applicationAdmission:'CLOSED'}));
