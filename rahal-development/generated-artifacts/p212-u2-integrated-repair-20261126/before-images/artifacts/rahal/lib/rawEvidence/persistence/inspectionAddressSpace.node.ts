/** Dedicated disposable worker bootstrap only. No application admission API. */
import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, openSync, readFileSync, readSync, realpathSync } from 'node:fs';
import { insist } from './model.ts';
import { A22_NATIVE_PINS, assertA22ArtifactDigest } from './inspectionPins.node.ts';
import { A23_NATIVE_PINS } from './inspectionA23Pins.node.ts';
export const A23_HEADROOM=268435456;
export const A23_CGROUP_BYTES=536870912;
export type AddressReceipt=Readonly<Record<'baseline'|'headroom'|'ceiling'|'soft'|'hard'|'after',bigint>>;
export interface A23NativeSupport {
  install():AddressReceipt;probe():Readonly<Record<string,bigint|boolean>>;
  seal(fd:number):number;reserve(fd:number,extent:bigint):Readonly<Record<string,bigint>>;
  sealed(fd:number):boolean;prepareOomFixture():void;touchOomFixture():never;
}
const issued=new WeakSet<object>();
export function digestDescriptor(fd:number):string {
  const hash=createHash('sha256'),chunk=Buffer.alloc(65536);
  for(let at=0;;){const n=readSync(fd,chunk,0,chunk.length,at);if(!n)break;hash.update(chunk.subarray(0,n));at+=n;}
  return hash.digest('hex');
}
export function loadPrivateA23Support(path:string,expected:string):A23NativeSupport {
  insist(expected===A23_NATIVE_PINS.support,'A23_SUPPORT_ORACLE');
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try {
    const before=fstatSync(fd,{bigint:true});insist(before.isFile()&&digestDescriptor(fd)===expected,'A23_SUPPORT_PROVENANCE');
    const module={exports:{}};process.dlopen(module,`/proc/self/fd/${fd}`);
    const after=fstatSync(fd,{bigint:true});
    insist(before.ino===after.ino&&before.dev===after.dev&&before.size===after.size&&before.ctimeNs===after.ctimeNs
      &&digestDescriptor(fd)===expected,'A23_SUPPORT_CHANGED');
    const support=module.exports as A23NativeSupport;issued.add(support);return support;
  }finally{closeSync(fd);}
}
export function loadSealedA23Support(fd:number):A23NativeSupport {
  insist(digestDescriptor(fd)===A23_NATIVE_PINS.support,'A23_SEALED_SUPPORT_DIGEST');
  const module={exports:{}};process.dlopen(module,`/proc/self/fd/${fd}`);
  const support=module.exports as A23NativeSupport;
  insist(support.sealed(fd)&&digestDescriptor(fd)===A23_NATIVE_PINS.support,'A23_SEALED_SUPPORT');
  issued.add(support);return support;
}
/** Verified identities and actual kernel membership, not a caller's boolean.
 * Must run after bootstrap and BEFORE even an in-memory SQLite connection. */
export function installA23WorkerCeiling(native:A23NativeSupport,expectedGroup:string) {
  insist(issued.has(native),'A23_UNTRUSTED_NATIVE_SUPPORT');
  const image=openSync('/proc/self/exe',constants.O_RDONLY);
  try{assertA22ArtifactDigest('executable',digestDescriptor(image));}finally{closeSync(image);}
  const support=openSync(realpathSync(A22_NATIVE_PINS.supportPath),constants.O_RDONLY|constants.O_NOFOLLOW);
  try{assertA22ArtifactDigest('support',digestDescriptor(support));}finally{closeSync(support);}
  const membership=readFileSync('/proc/self/cgroup','utf8').trim();
  insist(/^\/.*\/rahal-a22-[0-9]+-[a-f0-9]+$/.test(expectedGroup)&&membership===`0::${expectedGroup}`,'A23_CGROUP_IDENTITY');
  const maps=readFileSync('/proc/self/maps');insist(maps.length<=1048576,'A23_MAPS_ENVELOPE');
  const mapsDigest=createHash('sha256').update(maps).digest('hex');
  const receipt=native.install();
  insist(receipt.headroom===BigInt(A23_HEADROOM)&&receipt.soft===receipt.hard
    &&receipt.ceiling===receipt.baseline+receipt.headroom&&receipt.after<=receipt.ceiling,'A23_AS_RECEIPT');
  return Object.freeze({mapsDigest,mapBytes:maps.length,baselineMappings:maps.toString('utf8'),
    baselineStatus:readFileSync('/proc/self/status','utf8'),membership,pid:process.pid,...receipt});
}
