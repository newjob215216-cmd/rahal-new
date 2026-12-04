import { childEnvironment } from './childEnvironment.node.ts';
/** Disposable qualification driver. Never imports an application opener. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { closeSync,constants,fstatSync,openSync,readSync,writeFileSync,mkdirSync,rmdirSync,existsSync } from 'node:fs';
import { spawn,execFileSync } from 'node:child_process';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { A25_PROPOSAL_MATRIX,A25_U3_CONTRACT,prepareA25U3Inspection } from './inspectionContractA25.node.ts';
import { loadPrivateA23Support } from './inspectionAddressSpace.node.ts';
import { A23_NATIVE_PINS } from './inspectionA23Pins.node.ts';
import { captureA25LiveFiles } from './inspectionInventoryA25.node.ts';
const p=dirname(fileURLToPath(import.meta.url)),out=join(p,'native-artifacts/a25');
const json=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
function digest(path:string){
  const fd=openSync(path,constants.O_RDONLY),s=fstatSync(fd),b=Buffer.alloc(65536),h=createHash('sha256');
  try{assert.ok(s.size<=268435456);for(let at=0;;){const n=readSync(fd,b,0,b.length,at);if(!n)break;h.update(b.subarray(0,n));at+=n;}return h.digest('hex');}
  finally{closeSync(fd);}
}
const text=(path:string,max=1048576)=>{
  const fd=openSync(path,constants.O_RDONLY),b=Buffer.alloc(max+1);let at=0;
  try{for(;;){assert.ok(at<b.length);const n=readSync(fd,b,at,b.length-at,null);if(!n)break;at+=n;}assert.ok(at<=max);return b.subarray(0,at).toString();}
  finally{closeSync(fd);}
};
function statValue(group:any,key:string){const line=String(group['memory.stat']).split('\n').find(l=>l.startsWith(key+' '));assert.ok(line);return BigInt(line.split(' ')[1]);}
async function run(mode:string){
  const support=loadPrivateA23Support(join(p,'native-artifacts/a23/inspectionAddressSpace.node'),A23_NATIVE_PINS.support);
  const fd=openSync(join(out,'charge-experiment'),constants.O_RDONLY|constants.O_NOFOLLOW),sealed=support.seal(fd);closeSync(fd);
  const s=fstatSync(sealed),sealedExecutable={device:s.dev,inode:s.ino,bytes:s.size,rounded:Math.ceil(s.size/4096)*4096,
    sha256:digest(join(out,'charge-experiment')),firstCharge:'external driver; conservative complete-file bound required',sealed:true};
  const child=spawn('/proc/self/fd/3',['--start','/sys/fs/cgroup/user.slice/shell.slice',mode],
    {env:childEnvironment({}),stdio:['ignore','pipe','pipe',sealed]});closeSync(sealed);
  assert.ok(child.pid&&child.stdout&&child.stderr);
  const stdout=Buffer.alloc(4194304),stderr=Buffer.alloc(16384);let a=0,b=0,overflow=false;
  child.stdout.on('data',(v:Buffer)=>{if(v.length>stdout.length-a){overflow=true;child.kill('SIGTERM');return;}stdout.set(v,a);a+=v.length;});
  child.stderr.on('data',(v:Buffer)=>{if(v.length>stderr.length-b){overflow=true;return;}stderr.set(v,b);b+=v.length;});
  const root=`/sys/fs/cgroup/user.slice/shell.slice/rahal-a25-${child.pid}`;
  const timer=setTimeout(()=>{if(existsSync(root))writeFileSync(join(root,'cgroup.kill'),'1');child.kill('SIGTERM');},25000);
  const status=await new Promise<{code:number|null;signal:string|null}>((resolve,reject)=>{
    child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));
  });clearTimeout(timer);
  const raw=stdout.subarray(0,a).toString(),err=stderr.subarray(0,b).toString();
  writeFileSync(join(out,`${mode}.ndjson`),raw);writeFileSync(join(out,`${mode}.stderr`),err);
  const records=raw.trim().split('\n').filter(Boolean).map(v=>JSON.parse(v));
  if(status.code!==0||overflow){
    if(existsSync(root)){try{writeFileSync(join(root,'cgroup.kill'),'1');}catch{}}
    throw Object.assign(Error(`A25_NATIVE_REFUSED:${status.code}:${err}`),{status,records});
  }
  const final=records.find(v=>v.final)?.final;assert.ok(final?.noChildren&&final.sourceUnchanged&&final.scratchDeleted&&final.exclusiveReacquired);
  for(const rel of ['work/supervisor','work/worker','work','owner','']){
    const dir=join(root,rel);assert.equal(text(join(dir,'cgroup.procs'),4096).trim(),'');rmdirSync(dir);
  }
  assert.ok(!existsSync(root));
  const phases=records.filter(v=>v.phase),at=(name:string)=>{const v=phases.find(v=>v.phase===name);assert.ok(v,name);return v;};
  if(mode==='sharing'){
    const first=at('memfd-created-first-written-sealed'),one=at('one-supervisor-mapping'),two=at('two-supervisor-mappings'),
      both=at('shared-two-processes'),remap=at('repeated-remapping'),survivor=at('supervisor-exited-worker-retains'),
      released=at('all-shared-descriptors-released');
    for(const v of [first,one,two,both,remap,survivor]){
      assert.equal(statValue(v.workAggregate,'shmem'),16777216n,v.phase);
      assert.equal(statValue(v.workAggregate,'file'),16777216n,v.phase);
    }
    assert.equal(statValue(released.workAggregate,'shmem'),0n);
    const sharedIdentity=records.find(v=>v.sharedIdentity).sharedIdentity;
    const inode=String(sharedIdentity.inode);
    assert.ok(one.supervisor.sharedMappings.includes(inode)&&both.worker.sharedMappings.includes(inode));
  }else if(mode==='aggregate') assert.equal(final.aggregateOnlyOOM,true);
  else assert.equal(records.find(v=>v.enospc)?.enospc.errno,28);
  const mapTexts=records.filter(v=>v.phase).flatMap(v=>[v.owner?.maps,v.supervisor?.maps,v.worker?.maps].filter(Boolean));
  const result={mode,status,groupsRemoved:true,records,sealedExecutable,liveFileBindings:captureA25LiveFiles(mapTexts),stdoutBytes:a,stderrBytes:b,
    selectedModelTestPassed:true,fullA24OwnerIntegrationQualified:false,gates:A25_U3_CONTRACT.gates};
  writeFileSync(join(out,`${mode}.json`),json(result)+'\n');return {mode,status,phases:phases.length};
}
async function main(){
  mkdirSync(out,{recursive:true,mode:0o700});assert.equal(process.version,'v26.13.0');
  assert.equal(digest('/proc/self/exe'),'adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0');
  const flags=['-std=c11','-O2','-Wall','-Wextra','-Werror'];
  execFileSync('cc',[...flags,join(p,'inspectionChargeA25.node.c'),'-o',join(out,'charge-experiment')],{stdio:'inherit'});
  assert.throws(()=>prepareA25U3Inspection(),/UNBOUND/);
  assert.equal(A25_PROPOSAL_MATRIX.length,28);assert.equal(A25_U3_CONTRACT.T,null);assert.equal(A25_U3_CONTRACT.schemaLimit,null);
  writeFileSync(join(out,'u3-contract.json'),json(A25_U3_CONTRACT)+'\n');
  writeFileSync(join(out,'proposal-matrix.json'),json(A25_PROPOSAL_MATRIX)+'\n');
  const results=[];for(const mode of ['sharing','aggregate','enospc'])results.push(await run(mode));
  console.log(json({results,contract:'REFUSED_BEFORE_ATTACHMENT',R4:'REFUSED',U2:'OPEN'}));
}
main().catch(e=>{writeFileSync(join(out,'failure.json'),json({error:String(e),stack:e.stack,details:e})+'\n');console.error(e);process.exitCode=1;});
