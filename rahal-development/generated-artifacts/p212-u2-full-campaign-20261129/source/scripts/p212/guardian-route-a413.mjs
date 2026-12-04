/* Changed route checks with real approved engine, never synthetic authority.
 * Only the Owner-approved registration anchor is opened. No file DB/data.
 * Success-path Guardian authentication is deliberately NOT claimed.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {guardianSqliteUri413,GUARDIAN_VFS413} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardianSqliteUriA413.node.ts';
import {registerGuardianAnchor413} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardianAnchorA413.node.ts';

assert.equal(process.version,'v26.13.0');
assert.equal(process.env.DATABASE_URL,undefined);
assert.equal(process.env.MIGRATION_DATABASE_URL,undefined);
const file=path.resolve(process.argv[2]);
assert.match(file,/\/generated-artifacts\/p212-a413\/delivery-\d+\/build\/reader\.so$/);
let cases=0;
for(const name of ['/tmp/catalog.sqlite','/tmp/question?mode=ro&vfs=evil',
  '/tmp/fragment#name','/tmp/literal%2fsequence','/tmp/دليل 名.sqlite']){
  for(const mode of ['ro','rw','rwc']){
    const uri=new URL(guardianSqliteUri413(name,mode));
    assert.equal(uri.protocol,'file:');
    assert.equal(uri.host,'');
    assert.equal(uri.hash,'');
    assert.equal(fileURLToPath(uri),name);
    assert.deepEqual([...uri.searchParams.keys()],['vfs','mode']);
    assert.equal(uri.searchParams.get('vfs'),GUARDIAN_VFS413);
    assert.equal(uri.searchParams.get('mode'),mode);
    cases++;
  }
}
for(const bad of ['',':memory:','file:/tmp/catalog.sqlite?vfs=unix','relative.sqlite',
  '//server/file','/tmp/../file','/tmp/./file','/tmp//file','/tmp/file/',
  '/', '/tmp/a\0b','/tmp/a\\b','/tmp/\ud800','/'+ 'x'.repeat(4096)]){
  assert.throws(()=>guardianSqliteUri413(bad,'rw'),/CANONICAL_GUARDIAN_PATH_REQUIRED/);
  cases++;
}
assert.throws(()=>guardianSqliteUri413('/tmp/catalog.sqlite','rw&vfs=unix'),
  /CANONICAL_GUARDIAN_PATH_REQUIRED/);
cases++;
const digest=createHash('sha256').update(readFileSync(file)).digest('hex');
// There is no authentic native supplier in the production source tree.
// Loading through the REAL SQLite extension API must fail closed, not install
// a test host or return permanent-load success for an unregistered VFS.
assert.throws(()=>registerGuardianAnchor413(file,digest),
  /A413_AUTHENTICATED_GUARDIAN_TRANSPORT_NOT_INSTALLED:23/);
cases++;
assert.throws(()=>registerGuardianAnchor413(file,digest),
  /A413_SINGLE_REGISTRATION_ANCHOR_OR_QUARANTINE/);
cases++;
console.log(JSON.stringify({
  event:'a413-changed-routing',cases,
  sqlite:'3.54.0',sourceId:'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3',
  engineIdentityBasis:'Exact native extension bind/version/source checks preceded the observed AUTH failure',
  anchor:'ONE_MEMORY_ONLY; CLOSED_AFTER_REAL_EXTENSION_AUTH_FAILURE',
  syntheticAuthority:false,fileDatabasesOpened:0,
  actualOwnerOpened:false,authenticatedGuardianInstalled:false,
  permanentLoadSuccessVerified:false,integratedAcceptance:false,
  supportMappings:readFileSync('/proc/self/maps','utf8').split('\n').filter(x=>x.includes('libatomic.so')),
  mappingBackingIdentity:'UNKNOWN'
})+'\n');
