// Runs only inside a fresh user+mount namespace on a private, size-bound tmpfs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openSync, closeSync, writeSync, fstatSync, unlinkSync, statfsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const [mount,addon]=process.argv.slice(2);
assert.ok(mount.startsWith('/tmp/rahal-p212-') && resolve(mount)===mount);
assert.ok(readFileSync('/proc/self/mountinfo','utf8').split('\n').some(line=>
  line.split(' ')[4]===mount && line.includes(' - tmpfs ')));
assert.equal(statfsSync(mount).type,0x01021994);
assert.ok(statfsSync(mount).blocks*statfsSync(mount).bsize<=1048576);
assert.equal('DATABASE_URL' in process.env,false);
assert.equal('MIGRATION_DATABASE_URL' in process.env,false);
const native=createRequire(import.meta.url)(addon);
const register=['reserved','pressure','new-write'].map(name=>join(mount,name));
const handles=[];
try{
  const fd=openSync(register[0],'wx+',0o600);handles.push(fd);
  const receipt=native.reserve(fd,262144n),before=fstatSync(fd,{bigint:true});
  assert.equal(receipt.extent,262144n);
  assert.ok(before.blocks*512n>=262144n);
  const pressure=openSync(register[1],'wx',0o600);handles.push(pressure);
  const bytes=Buffer.alloc(65536,0x5a);
  let pressureBytes=0,sawENOSPC=false;
  try{for(let n=0;n<32;n++)pressureBytes+=writeSync(pressure,bytes);}
  catch(error){assert.equal(error.code,'ENOSPC');sawENOSPC=true;}
  assert.ok(sawENOSPC,'private bounded filesystem must really return ENOSPC');
  const newer=openSync(register[2],'wx+',0o600);handles.push(newer);
  assert.throws(()=>writeSync(newer,bytes),error=>error.code==='ENOSPC');
  assert.throws(()=>native.reserve(newer,4096n),/A23_RESERVE_(ENVELOPE|FAILED)/);
  // Already allocated blocks remain writable at full filesystem capacity.
  for(let offset=0;offset<262144;offset+=bytes.length)
    assert.equal(writeSync(fd,bytes,0,bytes.length,offset),bytes.length);
  const after=fstatSync(fd,{bigint:true});
  assert.equal(after.ino,before.ino);assert.equal(after.blocks,before.blocks);
  assert.equal(after.size,262144n);
  console.log(JSON.stringify({status:'PASSED',scope:'ACTUAL_RESERVE_PRIMITIVE_NOT_WHOLE_R5',
    filesystem:'private tmpfs 1MiB',pressureBytes,actualENOSPC:true,reservedBytes:262144,
    allocatedBytes:String(after.blocks*512n),reservedWriteAfterENOSPC:true,
    nativeSHA256:createHash('sha256').update(readFileSync(addon)).digest('hex'),
    wholeR5Complete:false}));
}finally{
  for(const fd of handles.reverse())closeSync(fd);
  for(const path of register){try{unlinkSync(path);}catch(error){if(error.code!=='ENOENT')throw error;}}
}
