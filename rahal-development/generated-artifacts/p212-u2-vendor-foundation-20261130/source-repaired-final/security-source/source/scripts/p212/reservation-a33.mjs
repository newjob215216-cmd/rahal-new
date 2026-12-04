// Focused primitive evidence on this exact filesystem; not U2 acceptance.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {openSync,closeSync,writeSync,linkSync,unlinkSync,fstatSync,statfsSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
const [addon,root]=process.argv.slice(2);
assert.ok(resolve(root)===root&&root.startsWith('/tmp/rahal-p212-'));
assert.ok(!('DATABASE_URL' in process.env)&&!('MIGRATION_DATABASE_URL' in process.env));
const native=createRequire(import.meta.url)(resolve(addon)),registered=[],fds=[];
const file=name=>{
  const path=join(root,name);console.log(JSON.stringify({event:'target-authorized-before-open',path}));
  const fd=openSync(path,'wx+',0o600);registered.push(path);fds.push(fd);return fd;
};
const results=[];
try{
  const fd=file('reserved');
  const before=fstatSync(fd,{bigint:true}),receipt=native.reserve(fd,262144n),after=fstatSync(fd,{bigint:true});
  assert.equal(after.size,262144n);assert.ok(after.blocks*512n>=262144n);
  assert.equal(after.ino,before.ino);assert.equal(after.dev,before.dev);
  assert.equal(receipt.capacityStatus,'NOT_RESERVED');
  assert.equal(receipt.fsMagic,BigInt(statfsSync(root).type));
  results.push('exact-file-allocated-with-filesystem-identity-not-global-reservation');
  assert.throws(()=>native.reserve(fd,1n),/RESERVE_ENVELOPE/);results.push('nonempty-refused');
  const hard=file('hardlinked'),alias=join(root,'alias');
  linkSync(join(root,'hardlinked'),alias);registered.push(alias);
  assert.throws(()=>native.reserve(hard,1n),/RESERVE_ENVELOPE/);results.push('hardlinked-refused');
  const dir=openSync(root,'r');fds.push(dir);
  assert.throws(()=>native.reserve(dir,1n),/RESERVE_ENVELOPE/);results.push('directory-refused');
  assert.throws(()=>native.reserve(fd,-1n),/RESERVE_ARGUMENT/);results.push('negative-refused');
  assert.throws(()=>native.reserve(fd,2n**63n),/RESERVE_ARGUMENT/);results.push('overflow-refused');
  // Write only within the bounded allocated region; never fill this filesystem.
  assert.equal(writeSync(fd,Buffer.alloc(4096,7),0,4096,0),4096);
  results.push('bounded-write-inside-allocated-extent');
  console.log(JSON.stringify({scope:'CURRENT_NODE_PRIMITIVE_NOT_APPROVED_OWNER',selected:results.length,passed:results.length,
    failed:0,skipped:0,results,mountinfo:readFileSync('/proc/self/mountinfo','utf8'),
    capacityStatus:'NOT_RESERVED',ENOSPC:'NOT_REPEATED_NO_NEW_NAMESPACE_OR_PROJECT_FILESYSTEM_EXHAUSTION'},null,2));
}finally{
  for(const fd of fds.reverse())closeSync(fd);
  // Only exact current-test registered paths; no recursive cleanup.
  for(const path of registered.reverse())unlinkSync(path);
}
