import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, symlinkSync, unlinkSync, rmdirSync, existsSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { assertFixturePath } from './sqlite-isolation.mjs';

const root=process.env.RAHAL_P212_TEST_ROOT;
test('fixture boundary refuses outside, URI, traversal, relative and symlink targets before opening',()=>{
  for(const path of ['/tmp/not-a-rahal-fixture.sqlite',join(root,'..','escaped.sqlite'),
    'relative.sqlite','file:/tmp/uri.sqlite',root]){
    assert.throws(()=>new DatabaseSync(path),/P212_/);
  }
  const link=join(root,'escape');
  symlinkSync('/tmp',link);
  try{assert.throws(()=>new DatabaseSync(join(link,'outside.sqlite')),/P212_/);}
  finally{unlinkSync(link);}
});
test('fixture boundary accepts isolated memory and a registered unique file; removes only owned objects',()=>{
  const dir=mkdtempSync(join(root,'sqlite-')),path=join(dir,'fixture.sqlite');
  // These exact SQLite-owned names are the cleanup register for this test.
  const registered=[path,path+'-wal',path+'-shm',path+'-journal'];
  for(const p of registered)assertFixturePath(p);
  const memory=new DatabaseSync(':memory:');
  const disk=new DatabaseSync(path);
  const identity=lstatSync(path);
  try{
    memory.exec('CREATE TABLE fixture(value INTEGER)');
    disk.exec('PRAGMA journal_mode=WAL; CREATE TABLE fixture(value INTEGER); INSERT INTO fixture VALUES(7)');
    assert.equal(disk.prepare('SELECT value FROM fixture').get().value,7);
    assert.throws(()=>disk.exec("ATTACH '/tmp/not-authorized.sqlite' AS other"),/P212_SQL_PATH_OPERATION_REFUSED/);
    assert.throws(()=>disk.prepare("VACUUM INTO '/tmp/not-authorized.sqlite'"),/P212_SQL_PATH_OPERATION_REFUSED/);
    assert.equal('DATABASE_URL' in process.env,false);
    assert.equal('MIGRATION_DATABASE_URL' in process.env,false);
  }finally{
    memory.close();disk.close();
    assert.equal(lstatSync(path).ino,identity.ino);
    for(const p of registered)if(existsSync(p)){
      assertFixturePath(p);assert.ok(lstatSync(p).isFile());unlinkSync(p);
    }
    rmdirSync(dir);
  }
});
