import { childEnvironment } from './childEnvironment.node.ts';
/** Fixture-only dedicated supervisor launcher. No admission-gate replacement. */
import { spawn } from 'node:child_process';
import { createHash,randomBytes } from 'node:crypto';
import { constants,openSync,closeSync,fstatSync,readSync,readFileSync,lstatSync,writeSync,writeFileSync,renameSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { insist } from './model.ts';
import { loadPrivateA23Support } from './inspectionAddressSpace.node.ts';
import { A23_NATIVE_PINS } from './inspectionA23Pins.node.ts';
type Artifact=Readonly<{path:string;sha256:string;bytes:number}>;
export type A24Manifest=Readonly<{
  artifacts:Readonly<Record<'runtime'|'bundle'|'guardian'|'extension'|'support'|'atomic'|'lease',Artifact>>;
  inputs:Readonly<Record<string,Readonly<{sha256:string;bytes:number}>>>;
  resolvedDependencyFiles:readonly Artifact[];
  scratchCleanup?:'A30_EARLY_GUARDIAN_REGISTRY';
}>;
export type A24RunConfig=Readonly<{manifest:A24Manifest;fault?:string;parentCgroup?:string}>;
const settled=new WeakSet<object>();
export function a24CleanupProved(value:unknown){return typeof value==='object'&&value!==null&&settled.has(value);}
function digest(fd:number){
  const h=createHash('sha256'),b=Buffer.alloc(65536);
  for(let at=0;;){const n=readSync(fd,b,0,b.length,at);if(!n)break;h.update(b.subarray(0,n));at+=n;}return h.digest('hex');
}
function artifact(a:Artifact){
  const fd=openSync(a.path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try{
    const s=fstatSync(fd,{bigint:true});
    insist(s.isFile()&&s.size===BigInt(a.bytes)&&s.size<=268435456n&&digest(fd)===a.sha256,'A24_ARTIFACT_IDENTITY');
    const t=fstatSync(fd,{bigint:true});
    insist(s.dev===t.dev&&s.ino===t.ino&&s.size===t.size&&s.ctimeNs===t.ctimeNs,'A24_ARTIFACT_CHANGED');
    return fd;
  }catch(e){closeSync(fd);throw e;}
}
function verifyInputs(m:A24Manifest){
  for(const[path,expected]of Object.entries(m.inputs)){
    insist(expected.bytes<=4194304,'A24_SOURCE_SIZE');
    const fd=artifact({path,sha256:expected.sha256,bytes:expected.bytes});closeSync(fd);
  }
  for(const dependency of m.resolvedDependencyFiles){const fd=artifact(dependency);closeSync(fd);}
}
export async function runA24SupervisedFixture(scratch:string,config:A24RunConfig,leaseFd:number,verifyLease:()=>void,verifySource:()=>void){
  verifyLease();verifyInputs(config.manifest);
  const m=config.manifest.artifacts,dir=dirname(scratch),fds:number[]=[];
  const directory=openSync(dir,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);
  fds.push(directory);
  const before=fstatSync(directory,{bigint:true}),named=lstatSync(dir,{bigint:true});
  insist(before.ino===named.ino&&before.dev===named.dev&&(before.mode&0o777n)===0o700n,'A24_SCRATCH_IDENTITY');
  const open=(a:Artifact)=>{const fd=artifact(a);fds.push(fd);return fd;};
  let restoreArtifact:(()=>void)|undefined;
  try{
    const runtime=open(m.runtime),bundle=open(m.bundle),guardian=open(m.guardian),extension=open(m.extension),support=open(m.support),atomic=open(m.atomic);
    const bootstrap=loadPrivateA23Support(join(dirname(dirname(m.guardian.path)),'../a23/inspectionAddressSpace.node'),A23_NATIVE_PINS.support);
    const sealedGuardian=bootstrap.seal(guardian);fds.push(sealedGuardian);
    insist(digest(sealedGuardian)===m.guardian.sha256&&bootstrap.sealed(sealedGuardian),'A24_GUARDIAN_SEAL');
    const nonce=randomBytes(32).toString('hex');
    const args=[config.parentCgroup??'/sys/fs/cgroup/user.slice/shell.slice',dir,nonce,'20000',
      m.runtime.sha256,m.bundle.sha256,m.guardian.sha256,m.extension.sha256,m.support.sha256,m.atomic.sha256];
    const child=spawn('/proc/self/fd/5',args,{
      env:childEnvironment({RAHAL_A24_FAULT:config.fault??'none'}),
      stdio:['pipe','pipe','pipe',runtime,bundle,sealedGuardian,extension,support,'pipe',leaseFd,directory,atomic],
    });
    // The original owner still holds its own native lease; the guardian now
    // retains its duplicate until actual kernel drain and Scratch deletion.
    closeSync(leaseFd);leaseFd=-1;
    const stdout=Buffer.alloc(2097152),stderr=Buffer.alloc(65536),control=Buffer.alloc(262144);
    let a=0,b=0,c=0,parsed=0,overflow=false,sourceFailure:unknown;
    const append=(target:Buffer,used:number,chunk:Buffer)=>{
      if(chunk.length>target.length-used){overflow=true;child.kill('SIGTERM');return used;}target.set(chunk,used);return used+chunk.length;
    };
    const controlPipe=child.stdio.at(8),input=child.stdin;
    insist(child.stdout&&child.stderr&&controlPipe&&input,'A24_GUARDIAN_PIPES');
    child.stdout.on('data',(v:Buffer)=>{a=append(stdout,a,v);});
    child.stderr.on('data',(v:Buffer)=>{b=append(stderr,b,v);});
    controlPipe.on('data',(v:Buffer)=>{
      c=append(control,c,v);
      for(;;){
        const end=control.indexOf(10,parsed);if(end<0||end>=c)break;
        try{
          const record=JSON.parse(control.subarray(parsed,end).toString())as Record<string,unknown>;
          if(record.event==='start'&&record.guardian===child.pid&&
            ['artifact-mutation','artifact-replacement'].includes(config.fault??'')){
            // Explicit ignored-product fault fixture only. The C guardian
            // already holds the original no-follow descriptors at this point.
            insist(!restoreArtifact,'A24_FAULT_ONCE');
            const original=readFileSync(bundle);
            if(config.fault==='artifact-mutation'){
              const fd=openSync(m.bundle.path,constants.O_WRONLY|constants.O_NOFOLLOW);
              try{writeSync(fd,Buffer.from([original[0]^1]),0,1,0);}finally{closeSync(fd);}
              restoreArtifact=()=>{
                const fd=openSync(m.bundle.path,constants.O_WRONLY|constants.O_NOFOLLOW);
                try{writeSync(fd,original,0,original.length,0);}finally{closeSync(fd);}
              };
            }else{
              const retained=m.bundle.path+'.a24-original';renameSync(m.bundle.path,retained);
              writeFileSync(m.bundle.path,"throw Error('A24_UNVERIFIED_REPLACEMENT_EXECUTED');\n",{mode:0o500});
              restoreArtifact=()=>renameSync(retained,m.bundle.path);
            }
          }
          if(record.event==='drained'){
            insist(record.guardian===child.pid&&record.drained===1,'A24_DRAIN_IDENTITY');
            try{verifySource();input.end(Buffer.from([1]));}
            catch(e){sourceFailure=e;input.end(Buffer.from([0]));}
          }
        }catch(e){sourceFailure=e;child.kill('SIGTERM');}
        parsed=end+1;
      }
    });
    const timer=setTimeout(()=>child.kill('SIGTERM'),22000);
    const status=await new Promise<{code:number|null;signal:string|null}>((resolve,reject)=>{
      child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));
    });clearTimeout(timer);
    const raw=control.subarray(0,c).toString(),text=stdout.subarray(0,a).toString(),err=stderr.subarray(0,b).toString();
    const records=raw.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line) as Record<string,unknown>);
    const final=records.at(-1),start=records[0];
    const delegated=config.manifest.scratchCleanup==='A30_EARLY_GUARDIAN_REGISTRY';
    insist(!overflow&&start?.event==='start'&&start.guardian===child.pid&&final?.event==='final'
      &&final.guardian===child.pid&&final.supervisor===start.supervisor&&final.drained===1
      &&final.noChildren===1
      &&(delegated?final.scratchDeleted===0&&final.scratchCleanupDelegated===1&&final.sourceVerifiedAck===1:
        final.scratchDeleted===1)&&final.groupsRemoved===1,'A24_GUARDIAN_CLEANUP_UNPROVED');
    if(delegated){
      const after=lstatSync(dir,{bigint:true});
      insist(after.ino===before.ino&&after.dev===before.dev&&after.isDirectory(),'A30_SCRATCH_HANDOFF_IDENTITY');
    }else{
      try{lstatSync(dir);throw Error('A24_SCRATCH_STILL_PRESENT');}
      catch(e){insist((e as NodeJS.ErrnoException).code==='ENOENT','A24_SCRATCH_STILL_PRESENT');}
    }
    const audit=Object.freeze({status,start,final,control:raw,stdout:text,stderr:err});
    try{
      if(sourceFailure)throw sourceFailure;
      verifyInputs(config.manifest);
      for(const item of Object.values(m)){const fd=artifact(item);closeSync(fd);}
    }catch(e){
      const failure=Object.assign(new Error(`A24_POST_EXECUTION_REFUSED:${String(e)}`),{audit});
      settled.add(failure);throw failure;
    }
    if(status.code!==0||status.signal!==null||final.success!==1){
      const failure=Object.assign(new Error(`A24_INSPECTION_REFUSED:${status.code}`),{audit});
      settled.add(failure);throw failure;
    }
    const result=Object.freeze({workerReaped:true as const,connectionClosed:true as const,
      report:JSON.parse(text) as Record<string,unknown>,audit});
    settled.add(result);return result;
  }finally{
    restoreArtifact?.();
    if(leaseFd>=0)closeSync(leaseFd);
    for(const fd of fds)closeSync(fd);
  }
}
