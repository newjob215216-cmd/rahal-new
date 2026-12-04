/** Filesystem-only negative controls. Never imports SQLite or the R5 DB suite. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync,renameSync,chmodSync,linkSync,
  symlinkSync,truncateSync,statSync,utimesSync,readdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {physicalFixtureIdentity,assertPhysicalFixturePreserved} from './physicalFixtureIdentity.node.ts';
function fixture(use:(path:string,dir:string)=>void){
  const dir=mkdtempSync(join(tmpdir(),'rahal-p212-r5-identity-')),path=join(dir,'original.sqlite');
  writeFileSync(path,'owned fixture bytes, not a SQLite database');
  try{use(path,dir);}finally{
    // Test owns every explicitly named artifact, including intentional links.
    const names=readdirSync(dir);assert.ok(names.every(n=>['original.sqlite','replacement','alias','outside'].includes(n)));
    chmodSync(dir,0o700);for(const name of names)unlinkSync(join(dir,name));rmdirSync(dir);
  }
}
test('R5 fixture identity: stable bytes and backing identity, no production authority',()=>fixture(path=>{
  const before=physicalFixtureIdentity(path),after=assertPhysicalFixturePreserved(before);
  assert.deepEqual(after,before);assert.equal(before.scope,'OWNED_PHYSICAL_FIXTURE_ONLY');
  assert.match(before.sha256,/^[0-9a-f]{64}$/);assert.equal(before.links,'1');assert.ok(Object.isFrozen(before));
}));
test('R5 fixture identity: byte-identical replacement is not the same original',()=>fixture((path,dir)=>{
  const before=physicalFixtureIdentity(path),replacement=join(dir,'replacement');
  writeFileSync(replacement,'owned fixture bytes, not a SQLite database');renameSync(replacement,path);
  assert.throws(()=>assertPhysicalFixturePreserved(before),/ORIGINAL_IDENTITY_OR_BYTES_CHANGED/);
}));
test('R5 fixture identity: same-sized modified content is rejected',()=>fixture(path=>{
  const before=physicalFixtureIdentity(path);writeFileSync(path,'OWNED fixture bytes, not a SQLite database');
  assert.throws(()=>assertPhysicalFixturePreserved(before),/ORIGINAL_IDENTITY_OR_BYTES_CHANGED/);
}));
test('R5 fixture identity: restored timestamp cannot conceal a content-preserving rewrite',()=>fixture(path=>{
  const before=physicalFixtureIdentity(path),s=statSync(path);
  writeFileSync(path,'owned fixture bytes, not a SQLite database');utimesSync(path,s.atime,s.mtime);
  assert.throws(()=>assertPhysicalFixturePreserved(before),/ORIGINAL_IDENTITY_OR_BYTES_CHANGED/);
}));
test('R5 fixture identity: permissions are part of preservation',()=>fixture(path=>{
  const before=physicalFixtureIdentity(path);chmodSync(path,0o400);
  assert.throws(()=>assertPhysicalFixturePreserved(before),/ORIGINAL_IDENTITY_OR_BYTES_CHANGED/);
}));
test('R5 fixture identity: an extra hard-link refuses ownership',()=>fixture((path,dir)=>{
  const before=physicalFixtureIdentity(path);linkSync(path,join(dir,'alias'));
  assert.throws(()=>assertPhysicalFixturePreserved(before),/REGULAR_SINGLE_LINK/);
}));
test('R5 fixture identity: symlink replacement is never followed',()=>fixture((path,dir)=>{
  const before=physicalFixtureIdentity(path),outside=join(dir,'outside');
  renameSync(path,outside);symlinkSync(outside,path);
  assert.throws(()=>assertPhysicalFixturePreserved(before),/REGULAR_SINGLE_LINK/);
}));
test('R5 fixture identity: size cap is checked before hashing a sparse oversized object',()=>fixture(path=>{
  truncateSync(path,67108865);assert.throws(()=>physicalFixtureIdentity(path),/FILE_TYPE_OR_SIZE/);
}));
test('R5 fixture identity: fixture directory must remain private',()=>fixture((path,dir)=>{
  chmodSync(dir,0o755);assert.throws(()=>physicalFixtureIdentity(path),/PRIVATE_DIRECTORY/);
}));
test('R5 fixture source: original identity is consumed and observer callbacks are inside armed cleanup',()=>{
  const source=readFileSync(new URL('./physicalCatalogFile.node.test.ts',import.meta.url),'utf8');
  assert.ok(source.includes('const original = physicalFixtureIdentity(source);'));
  assert.ok(source.includes('}, () => assertPhysicalFixturePreserved(original));'));
  assert.ok(source.includes('withInspectionCleanup(() => {\n      observeConnection?.(db, source);'));
  assert.ok(source.includes('return withInspectionCleanup(() => {\n        observeConnection?.(inspected, scratch);'));
  // No runtime fixture harness or SQLite import is executed by this assertion.
});
