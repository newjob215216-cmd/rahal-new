import { childEnvironment } from './childEnvironment.node.ts';
/** Separate mapping-only process entry. No PFN access or catalog result. */
import { createHash } from 'node:crypto';
import { openSync,closeSync,constants,readSync,fstatSync } from 'node:fs';
import { spawn } from 'node:child_process';
import * as sqlite from 'node:sqlite';
import assert from 'node:assert/strict';
declare const A25_LEASE_PATH:string;
declare const A25_LEASE_SHA:string;
const sha=(fd:number)=>{
  const h=createHash('sha256'),b=Buffer.alloc(65536);
  for(let at=0;;){const n=readSync(fd,b,0,b.length,at);if(!n)break;h.update(b.subarray(0,n));at+=n;}return h.digest('hex');
};
function text(path:string,max:number){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW),b=Buffer.alloc(max+1);let used=0;
  try{for(;;){assert.ok(used<b.length);const n=readSync(fd,b,used,b.length-used,null);if(!n)break;used+=n;}assert.ok(used<=max);return b.subarray(0,used).toString();}
  finally{closeSync(fd);}
}
function proc(pid:number){
  // Follow only the kernel magic link for this already-known process's image.
  const fd=openSync(`/proc/${pid}/exe`,constants.O_RDONLY),s=fstatSync(fd);
  const executable={device:s.dev,inode:s.ino,bytes:s.size,rounded:Math.ceil(s.size/4096)*4096,sha256:sha(fd)};closeSync(fd);
  return{pid,executable,maps:text(`/proc/${pid}/maps`,1048576),rollup:text(`/proc/${pid}/smaps_rollup`,65536),
    status:text(`/proc/${pid}/status`,65536),membership:text(`/proc/${pid}/cgroup`,4096)};
}
const native=()=>{
  const m={exports:{}};process.dlopen(m,'/proc/self/fd/7');return m.exports as any;
};
function files(n:any){
  return Object.fromEntries(Object.entries({runtime:3,bundle:4,guardian:5,extension:6,support:7,atomic:11}).map(([role,fd])=>{
    const s=fstatSync(fd);assert.equal(n.sealed(fd),true);
    return [role,{fd,device:s.dev,inode:s.ino,bytes:s.size,rounded:Math.ceil(s.size/4096)*4096,sha256:sha(fd),
      requiredSeals:15,allRequiredSealsReadBack:true,charge:'first written in bounded Supervisor by retained native guardian code'}];
  }));
}
function extensions(){
  const fd=openSync(A25_LEASE_PATH,constants.O_RDONLY|constants.O_NOFOLLOW);assert.equal(sha(fd),A25_LEASE_SHA);
  const lease={exports:{}};process.dlopen(lease,`/proc/self/fd/${fd}`);closeSync(fd);
  const {Database}=sqlite as any,db=new Database(':memory:',{allowExtension:true,defensive:true});
  const s=db.prepare('SELECT sqlite_version() AS version, sqlite_source_id() AS sourceId'),id=s.get();s.close();
  assert.equal(id.version,'3.54.0');db.loadExtension('/proc/self/fd/6','sqlite3_catalogcapture_init');db.close();
  return id;
}
async function main(){
  const n=native(),role=process.argv[2];
  if(role==='worker'){
    n.waitByte(0);const address=n.install(),identity=extensions();
    n.blocking(1);console.log(JSON.stringify({stage:'RUNTIME_MAPPING_PROBE_A25',role,pid:process.pid,address,
      artifacts:files(n),process:proc(process.pid),sqliteIdentity:identity,acceptedObservation:false},
      (_,v)=>typeof v==='bigint'?v.toString():v));return;
  }
  assert.equal(role,'supervisor');
  const child=spawn('/proc/self/fd/5',['--worker','{}'],{
    env:childEnvironment({LD_PRELOAD:'/proc/self/fd/11'}),stdio:['pipe','pipe','pipe',3,4,5,6,7,10,'ignore','ignore',11,12,'pipe'],
  });assert.ok(child.pid&&child.stdin&&child.stdout&&child.stderr);
  const address=n.install();child.stdin.end(Buffer.from([1]));
  const b=Buffer.alloc(1048576),err=Buffer.alloc(16384);let used=0,e=0,overflow=false;
  child.stdout.on('data',(v:Buffer)=>{if(v.length>b.length-used){overflow=true;child.kill('SIGKILL');return;}b.set(v,used);used+=v.length;});
  child.stderr.on('data',(v:Buffer)=>{if(v.length>err.length-e){overflow=true;child.kill('SIGKILL');return;}err.set(v,e);e+=v.length;});
  const timeout=setTimeout(()=>child.kill('SIGKILL'),10000);
  const status=await new Promise<{code:number|null;signal:string|null}>((resolve,reject)=>{
    child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));
  });clearTimeout(timeout);assert.equal(status.code,0);assert.equal(status.signal,null);assert.equal(overflow,false);
  const worker=JSON.parse(b.subarray(0,used).toString());assert.equal(worker.pid,child.pid);
  extensions();const artifacts=files(n);
  for(const key of Object.keys(artifacts)){assert.deepEqual(worker.artifacts[key],artifacts[key]);}
  n.blocking(1);console.log(JSON.stringify({stage:'RUNTIME_MAPPING_PROBE_A25',role,pid:process.pid,address,artifacts,
    process:proc(process.pid),guardian:proc(process.ppid),worker,workerReaped:status,
    acceptedObservation:false,nativeMaterialization:'REFUSED'},(_,v)=>typeof v==='bigint'?v.toString():v));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
