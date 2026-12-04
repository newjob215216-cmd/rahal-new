/** Fresh isolated file databases only. No app/Owner/Guardian/native admission. */
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const out=path.resolve('generated-artifacts/p212-u2-continuous-20261129');
const extension=path.join(out,'sqlite-file-fixture.so');
const root=fs.mkdtempSync(path.join(out,'sqlite-fixture.'));
fs.chmodSync(root,0o700);
const sourcePath=path.join(root,'source.sqlite');
let checks=0;
const check=fn=>{fn();checks++;};
const writer=new DatabaseSync(sourcePath);
fs.chmodSync(sourcePath,0o600);
writer.exec('PRAGMA page_size=512;PRAGMA journal_mode=WAL;PRAGMA wal_autocheckpoint=0;PRAGMA foreign_keys=ON;CREATE TABLE parent(id INTEGER PRIMARY KEY);CREATE TABLE child(id INTEGER PRIMARY KEY,parent INTEGER REFERENCES parent(id) DEFERRABLE INITIALLY DEFERRED,payload TEXT);BEGIN;INSERT INTO parent VALUES(1)');
const insert=writer.prepare('INSERT INTO child VALUES(?,1,?)');
for(let i=1;i<=3000;i++)insert.run(i,'x'.repeat(200));
writer.exec('COMMIT');
const source=new DatabaseSync(sourcePath,{readOnly:true,allowExtension:true});
source.loadExtension(extension,'sqlite3_fixture435_init');
source.exec('BEGIN');
check(()=>assert.equal(source.prepare('SELECT count(*) AS n FROM child').get().n,3000));
check(()=>assert.ok(fs.statSync(sourcePath+'-wal').size>0));
const full=JSON.parse(source.prepare('SELECT fixture_copy435(?,0) AS result').get('complete.sqlite').result);
check(()=>assert.equal(full.result,101));
check(()=>assert.equal(full.finish,0));
check(()=>assert.equal(full.close,0));
check(()=>assert.ok(full.steps>1));
let destination=new DatabaseSync(path.join(root,'complete.sqlite'));
destination.exec('PRAGMA foreign_keys=ON');
check(()=>assert.equal(destination.prepare('SELECT count(*) AS n FROM child').get().n,3000));
check(()=>assert.equal(destination.prepare('PRAGMA integrity_check').get().integrity_check,'ok'));
check(()=>assert.equal(destination.prepare('PRAGMA foreign_key_check').all().length,0));
destination.exec('BEGIN;INSERT INTO child VALUES(4000,999,\'deferred failure\')');
check(()=>assert.throws(()=>destination.exec('COMMIT'),/FOREIGN KEY constraint failed/));
check(()=>assert.equal(destination.isTransaction,true));
destination.exec('ROLLBACK;BEGIN;INSERT INTO child VALUES(4000,1,\'authorized fixture retry\');COMMIT');
check(()=>assert.equal(destination.prepare('SELECT parent FROM child WHERE id=4000').get().parent,1));
destination.close();
destination=new DatabaseSync(path.join(root,'complete.sqlite'),{readOnly:true});
check(()=>assert.equal(destination.prepare('SELECT count(*) AS n FROM child').get().n,3001));
destination.close();
try{source.prepare('SELECT fixture_copy435(?,1)').get('interrupted.sqlite');}
catch(error){check(()=>assert.match(error.message,/interrupt/i));}
const interrupted=JSON.parse(source.prepare('SELECT fixture_report435() AS result').get().result);
check(()=>assert.equal(interrupted.result,9));
check(()=>assert.equal(interrupted.steps,1));
check(()=>assert.equal(interrupted.close,0));
destination=new DatabaseSync(path.join(root,'interrupted.sqlite'));
check(()=>assert.equal(destination.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE name='child'").get().n,0));
destination.close();
// Retry is a NEW private fixture target, never unqualified production reuse.
const retry=JSON.parse(source.prepare('SELECT fixture_copy435(?,0) AS result').get('retry.sqlite').result);
check(()=>assert.equal(retry.result,101));
destination=new DatabaseSync(path.join(root,'retry.sqlite'),{readOnly:true});
check(()=>assert.equal(destination.prepare('SELECT count(*) AS n FROM child').get().n,3000));
check(()=>assert.equal(destination.prepare('PRAGMA foreign_key_check').all().length,0));
destination.close();
check(()=>assert.equal(source.prepare('SELECT count(*) AS n FROM child').get().n,3000));
source.exec('ROLLBACK');source.close();
writer.exec('PRAGMA wal_checkpoint(TRUNCATE)');writer.close();
check(()=>assert.equal(fs.existsSync(sourcePath+'-wal'),false));
check(()=>assert.equal(fs.existsSync(sourcePath+'-shm'),false));
const inventory=fs.readdirSync(root).map(name=>({name,bytes:fs.statSync(path.join(root,name)).size}));
fs.writeFileSync(path.join(out,'sqlite-file-inventory.json'),JSON.stringify({root,inventory,full,interrupted,retry},null,2),{flag:'wx'});
// Close all fixture DB handles before owned fixture-directory cleanup.
fs.rmSync(root,{recursive:true});
check(()=>assert.equal(fs.existsSync(root),false));
console.log(JSON.stringify({checks,failed:0,scope:'REAL_FILE_BACKED_PRODUCTION_COPY_AND_FINISH_HELPERS_ONLY',
 engine:full.engine,sourceReadonly:true,productionAuthority:false,productionActors:0,
 frozenRuntimeQualified:false,liveProviderCalls:0,fixtureCleanup:true}));
