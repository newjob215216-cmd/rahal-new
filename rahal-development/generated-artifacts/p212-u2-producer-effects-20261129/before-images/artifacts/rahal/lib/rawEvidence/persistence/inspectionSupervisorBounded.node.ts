import { childEnvironment } from './childEnvironment.node.ts';
/** A22 isolated worker supervisor. Parent remains outside the new cgroup.
 * No app opening is exported; current source-proof gate refuses before spawn. */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants, openSync, closeSync, readSync, fstatSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { insist } from './model.ts';
import { a22OuterFrameBound, constructA22Observation, inspectA22BinaryHeader, verifyA22Digest } from './catalogBinary.node.ts';
import { requireA22MemoryAdmission, A22Refusal } from './inspectionMemory.node.ts';
import { A22_NATIVE_PINS, assertA22ArtifactDigest, type A22Artifact } from './inspectionPins.node.ts';
import { compareV2CatalogStage } from './catalogStage.node.ts';
import type { A22WorkerConfig } from './inspectionWorker.node.ts';

export type A22LaunchConfig=Omit<A22WorkerConfig,'scratch'|'extensionSha256'>&Readonly<{
  runtime:string; launcher:string; cgroupParent:string; pidsMax:number; timeoutMs:number;
}>;
function pinnedFD(path:string,kind:A22Artifact):number {
  insist(realpathSync(path)===path,'A22_ARTIFACT_SYMLINK');
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try {
    const before=fstatSync(fd,{bigint:true});
    insist(before.isFile(),'A22_ARTIFACT_IDENTITY');
    const hash=createHash('sha256'),buffer=Buffer.alloc(65536);
    for(;;) { const n=readSync(fd,buffer,0,buffer.length,null);if(!n)break;hash.update(buffer.subarray(0,n)); }
    const after=fstatSync(fd,{bigint:true});
    insist(before.dev===after.dev&&before.ino===after.ino&&before.size===after.size
      &&before.mtimeNs===after.mtimeNs&&before.ctimeNs===after.ctimeNs,'A22_ARTIFACT_IDENTITY');
    assertA22ArtifactDigest(kind,hash.digest('hex'));
    return fd;
  } catch(error) {closeSync(fd);throw error;}
}
export function checkA22WorkerExit(code:number|null,signal:string|null,receipt:string):void {
  insist(code===0&&signal===null&&/^A22_EXIT_V1 code=0 worker=[1-9][0-9]* group=rahal-a22-[0-9]+-[a-f0-9]+ placed=1 oom=0 oom_kill=0 peak=[0-9]+ swap=[01] oomgroup=[01] empty=1 removed=1\n$/.test(receipt),
    'A22_WORKER_EXIT_REFUSED');
}
export function checkA22OutputFrame(frame:Uint8Array,maximum:number) {
  insist(Number.isSafeInteger(maximum)&&maximum>0&&frame.byteLength>=128
    &&frame.byteLength<=a22OuterFrameBound(maximum),'A22_OUTPUT_LENGTH');
  const view=new DataView(frame.buffer,frame.byteOffset,frame.byteLength);
  const marker=[65,50,50,79,85,84,49,0];
  insist(marker.every((n,i)=>frame[i]===n),'A22_OUTPUT_MAGIC');
  const length=view.getBigUint64(8);
  insist(length<=BigInt(maximum)&&length===BigInt(frame.byteLength-128)
    &&view.getBigUint64(48)===length&&view.getUint32(96)===1,'A22_OUTPUT_DECLARATION');
  insist(frame.subarray(100,128).every(b=>b===0),'A22_OUTPUT_RESERVED');
  const binary=frame.subarray(128);
  const digest=Buffer.from(frame.subarray(16,48)).toString('hex');
  verifyA22Digest(binary,digest);inspectA22BinaryHeader(binary,maximum);
  return binary; // borrowed view, not a duplicate complete observation
}
export async function runA22SupervisedScratch(scratch:string,c:A22LaunchConfig,verifyLease:()=>void) {
  requireA22MemoryAdmission(c.memoryBudget);
  verifyLease();
  insist(Number.isSafeInteger(c.pidsMax)&&c.pidsMax>0&&Number.isSafeInteger(c.timeoutMs)&&c.timeoutMs>0,
    'A22_WORKER_BUDGET');
  const runtime=pinnedFD(c.runtime,'executable');
  let launcher:number|undefined,extension:number|undefined;
  try {
    launcher=pinnedFD(c.launcher,'launcher');
    extension=pinnedFD(c.extension,'extension');
    const support=pinnedFD(realpathSync(A22_NATIVE_PINS.supportPath),'support');
    closeSync(support);
    // Path loading of the extension still requires an immutable private build
    // artifact/factory. Identity pinning alone is not a general external-writer
    // exclusion mechanism; that gap is not silently treated as established.
    const config:A22WorkerConfig={scratch,extension:c.extension,extensionSha256:A22_NATIVE_PINS.extension,
      maximumCaptureBytes:c.maximumCaptureBytes,maximumCellBytes:c.maximumCellBytes,
      maximumRows:c.maximumRows,maximumCells:c.maximumCells,memoryBudget:c.memoryBudget,limits:c.limits};
    const text=JSON.stringify(config);insist(Buffer.byteLength(text)<=16384,'A22_WORKER_CONFIGURATION');
    const frame=await new Promise<Uint8Array>((resolve,reject)=>{
      // Receive allocations must be admitted/created before any child starts.
      const output=Buffer.alloc(a22OuterFrameBound(c.maximumCaptureBytes)),receipt=Buffer.alloc(512);
      // Launcher executable is also exec'd through its already verified fd.
      const child=spawn('/proc/self/fd/5',[c.cgroupParent,String(c.memoryBudget),String(c.pidsMax),c.runtime,
        '--experimental-strip-types',fileURLToPath(new URL('./inspectionWorker.node.ts',import.meta.url)),text],{
        env:childEnvironment({LD_LIBRARY_PATH:A22_NATIVE_PINS.supportPath.slice(0,A22_NATIVE_PINS.supportPath.lastIndexOf('/'))}),
        stdio:['ignore','pipe','pipe',runtime,'pipe',launcher!],
      });
      // /proc/self/fd is evaluated after the child's descriptor remapping.
      let used=0,receiptUsed=0,failure:Error|undefined,stderrBytes=0;
      const abort=(error:Error)=>{failure=error;child.kill('SIGTERM');};
      child.stdout!.on('data',(data:Buffer)=>{
        if(failure)return;
        if(data.length>output.length-used)abort(new A22Refusal('A22_OUTPUT_OVERFLOW',false));
        else {data.copy(output,used);used+=data.length;}
      });
      child.stderr!.on('data',(data:Buffer)=>{stderrBytes+=data.length;if(stderrBytes>4096)abort(new A22Refusal('A22_STDERR_OVERFLOW',false));});
      const channel=child.stdio[4] as import('node:stream').Readable;
      channel.on('data',(data:Buffer)=>{
        if(data.length>receipt.length-receiptUsed)abort(new A22Refusal('A22_RECEIPT_OVERFLOW',false));
        else {data.copy(receipt,receiptUsed);receiptUsed+=data.length;}
      });
      const timer=setTimeout(()=>abort(new A22Refusal('A22_WORKER_TIMEOUT',false)),c.timeoutMs);
      const hard=setTimeout(()=>{
        child.kill('SIGKILL');child.stdout?.destroy();child.stderr?.destroy();channel.destroy();
        reject(new A22Refusal('A22_WORKER_TEARDOWN_UNCONFIRMED',false));
      },c.timeoutMs+1000);
      child.once('error',error=>{failure=error;});
      child.once('close',(code,signal)=>{
        clearTimeout(timer);clearTimeout(hard);
        try {
          if(failure)throw failure;
          checkA22WorkerExit(code,signal,receipt.subarray(0,receiptUsed).toString('ascii'));
          resolve(output.subarray(0,used));
        } catch(error) {reject(new A22Refusal(`A22_RESULT_REFUSED:${String(error)}`,false));}
      });
    });
    verifyLease();
    const binary=checkA22OutputFrame(frame,c.maximumCaptureBytes);
    const observation=constructA22Observation(binary,c.maximumCaptureBytes,c.memoryBudget);
    const comparison=compareV2CatalogStage('U2_PRE_ENFORCEMENT',{stage:'U2_PRE_ENFORCEMENT',observation});
    insist(comparison.status==='BASELINE_MATCH','A22_COMPARATOR_REFUSED');
    return {observation,comparison,connectionClosed:true as const,workerReaped:true as const};
  } finally {
    if(extension!==undefined)closeSync(extension);
    if(launcher!==undefined)closeSync(launcher);
    closeSync(runtime);
  }
}
