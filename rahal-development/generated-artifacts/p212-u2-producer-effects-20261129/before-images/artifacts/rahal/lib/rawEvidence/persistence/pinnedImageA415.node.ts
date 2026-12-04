/** Bounded FD-backed image acquisition, not database/Writer authority.
 * Pins survive load attempts, including failure, until process teardown:
 * neither dlopen failure nor connection close proves DSO/backing release. */
import {constants,openSync,closeSync,fstatSync,readSync,realpathSync} from 'node:fs';
import type {BigIntStats} from 'node:fs';
import {isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';

export const IMAGE_MAX415=16*1024*1024;
// Host, Reader, Owner-support and the actual preloaded lease occupy four process-lifetime
// slots. Increasing this arena does NOT make its R3 costs accepted.
const BLOCK415=65536,MAX_PINS415=4;
export type PinnedImage415=Readonly<{
  source:string;digest:string;fd:number;loaderPath:string;bytes:number;
  device:string;inode:string;
}>;
type Pin={image:PinnedImage415;identity:BigIntStats};
const pins=new Map<string,Pin>();
let occupied=0;
const same=(a:BigIntStats,b:BigIntStats)=>(
  ['dev','ino','size','mode','nlink','uid','gid','mtimeNs','ctimeNs'] as const
).every(key=>a[key]===b[key]);
export function pinImage415(path:string,digest:string):PinnedImage415{
  if(!isAbsolute(path)||path.includes('\0')||!/^([a-f0-9]{64})$/.test(digest))
    throw new Error('A415_IMAGE_ARGUMENTS');
  const key=path+'\0'+digest,old=pins.get(key);
  if(old){
    if(!same(old.identity,fstatSync(old.image.fd,{bigint:true})))
      throw new Error('A415_PIN_CHANGED_QUARANTINED');
    return old.image;
  }
  if(occupied>=MAX_PINS415)throw new Error('A415_PIN_ARENA_EXHAUSTED');
  occupied++;
  let fd=-1,retained=false;
  try{
    const inherited=/^\/proc\/self\/fd\/(21|22|23|24)$/.exec(path);
    if(inherited)fd=Number(inherited[1]); // already pinned by native parent
    else{
      if(realpathSync(path)!==path)throw new Error('A415_IMAGE_CANONICAL_PATH_REQUIRED');
      // libuv's fs-open path owns close-on-exec; O_CLOEXEC is not an exposed
      // node:fs constant. The native parent separately maps inherited 21..24.
      fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
    }
    const a=fstatSync(fd,{bigint:true});
    if(!a.isFile()||a.size<64n||a.size>BigInt(IMAGE_MAX415)||
      a.nlink!==(inherited?0n:1n)||
      a.uid!==BigInt(process.getuid!()))throw new Error('A415_IMAGE_TYPE_SIZE_OWNER');
    const block=Buffer.allocUnsafeSlow(Math.min(BLOCK415,Number(a.size)));
    const hash=createHash('sha256');
    let at=0;
    while(at<Number(a.size)){
      const n=readSync(fd,block,0,Math.min(block.length,Number(a.size)-at),at);
      if(n<=0)throw new Error('A415_IMAGE_SHORT_READ');
      if(at===0&&(n<64||block.readUInt32LE(0)!==0x464c457f||
        block[4]!==2||block[5]!==1||block.readUInt16LE(16)!==3||
        block.readUInt16LE(18)!==62))throw new Error('A415_IMAGE_ELF_X64_DSO');
      hash.update(block.subarray(0,n));at+=n;
    }
    if(hash.digest('hex')!==digest||!same(a,fstatSync(fd,{bigint:true})))
      throw new Error('A415_IMAGE_DIGEST_OR_METADATA_CHANGED');
    const image=Object.freeze({source:path,digest,fd,loaderPath:`/proc/self/fd/${fd}`,
      bytes:Number(a.size),device:a.dev.toString(),inode:a.ino.toString()});
    pins.set(key,{image,identity:a});retained=true;return image;
  }finally{
    if(!retained){
      if(fd<0||/^\/proc\/self\/fd\/(21|22|23|24)$/.test(path))occupied--;
      else{
        // A failed close is uncertain; keep its slot charged. Never retry.
        closeSync(fd);occupied--;
      }
    }
  }
}
export function verifyPin415(image:PinnedImage415):void{
  const pin=pins.get(image.source+'\0'+image.digest);
  if(pin?.image!==image||!same(pin.identity,fstatSync(image.fd,{bigint:true})))
    throw new Error('A415_PIN_CONTINUITY_QUARANTINED');
}
/* Loading the original pathname after sealed-FD LD_PRELOAD would create a
 * second DSO with independent static lease/channel state. Bind N-API to the
 * SAME inherited image instead. The label is only a module lookup key; hash,
 * FD identity, native channel authentication and admission remain distinct.
 * No cache entry, load failure or close grants release authority. */
let inheritedLease415:Readonly<{label:string;digest:string;image:PinnedImage415;
  module:NodeJS.Module;state:'loading'|'ready'|'quarantined'}>|undefined;
export function bindInheritedLease415(label:string,digest:string):void{
  if(!isAbsolute(label)||label.includes('\0')||realpathSync(label)!==label)
    throw new Error('A419_LEASE_LABEL_CANONICAL');
  if(inheritedLease415){
    if(inheritedLease415.state==='ready'&&inheritedLease415.label===label&&
      inheritedLease415.digest===digest){verifyPin415(inheritedLease415.image);return;}
    throw new Error('A419_LEASE_IMAGE_REPLACEMENT_OR_QUARANTINE');
  }
  const image=pinImage415('/proc/self/fd/24',digest);
  const module={exports:{}} as NodeJS.Module;
  inheritedLease415=Object.freeze({label,digest,image,module,state:'loading'});
  try{
    process.dlopen(module,image.loaderPath);
    verifyPin415(image);
    const api=module.exports as Record<string,unknown>;
    for(const name of ['acquire','verify','release'])
      if(typeof api[name]!=='function')throw new Error('A419_LEASE_NATIVE_API');
    inheritedLease415=Object.freeze({label,digest,image,module,state:'ready'});
  }catch(error){
    inheritedLease415=Object.freeze({label,digest,image,module,state:'quarantined'});
    throw error;
  }
}
export function inheritedLeaseModule415(label:string):unknown|undefined{
  if(!inheritedLease415){
    // This check narrows an inherited launch profile; it is NOT authority.
    // Never fall back to a pathname DSO in a Guardian-preloaded process.
    if(process.env.LD_PRELOAD==='/proc/self/fd/24')
      throw new Error('A419_PRELOADED_LEASE_MUST_BE_BOUND');
    return undefined;
  }
  if(inheritedLease415.state!=='ready'||inheritedLease415.label!==label)
    throw new Error('A419_LEASE_MODULE_LABEL_OR_QUARANTINE');
  verifyPin415(inheritedLease415.image);
  return inheritedLease415.module.exports;
}

/** Production consumes only the already pinned inherited image. Unlike the
 * maintained fixture loader, there is no pathname/require fallback or host
 * argument. This image check alone is NOT an authenticated source lease. */
export function inheritedProductionLease415():Readonly<{
  productionAcquireR4(root:string,wait:number):unknown;
  productionVerifyR4(handle:unknown):void;
  productionRootR4(handle:unknown):string;
  productionPreflightR4(handle:unknown):void;
  productionScratchR4(handle:unknown):unknown;
  productionCleanupR4(handle:unknown):unknown;
  productionLocalSourceClosedR4(handle:unknown):void;
  productionFinalizeR4(handle:unknown):void;
}>{
  if(!inheritedLease415||inheritedLease415.state!=='ready')
    throw new Error('R4_INHERITED_PRODUCTION_LEASE_IMAGE_REQUIRED');
  verifyPin415(inheritedLease415.image);
  const api=inheritedLease415.module.exports as Record<string,unknown>;
  for(const name of ['productionAcquireR4','productionVerifyR4','productionRootR4','productionPreflightR4',
    'productionScratchR4','productionCleanupR4','productionLocalSourceClosedR4','productionFinalizeR4']){
    const descriptor=Object.getOwnPropertyDescriptor(api,name);
    if(!descriptor||typeof descriptor.value!=='function'||descriptor.writable||descriptor.configurable)
      throw new Error('R4_PINNED_PRODUCTION_LEASE_API_REQUIRED');
  }
  return api as ReturnType<typeof inheritedProductionLease415>;
}
