/** Maintained R5 fixture preservation only. This is NOT a production lease,
 * frozen runtime verifier, mapping identity proof or inspection admission. */
import {openSync,closeSync,readSync,fstatSync,lstatSync,realpathSync,constants} from 'node:fs';
import type {BigIntStats} from 'node:fs';
import {dirname,resolve,basename} from 'node:path';
import {createHash} from 'node:crypto';
import {withInspectionCleanup} from './inspectionCleanup.node.ts';
const requireFact=(ok:unknown,code:string):void=>{if(!ok)throw Error('R5_FIXTURE_'+code);};
const fields=(s:BigIntStats)=>({
  device:s.dev.toString(),inode:s.ino.toString(),mode:s.mode.toString(),
  uid:s.uid.toString(),gid:s.gid.toString(),links:s.nlink.toString(),
  bytes:s.size.toString(),mtimeNs:s.mtimeNs.toString(),ctimeNs:s.ctimeNs.toString(),
});
export function physicalFixtureIdentity(path:string){
  requireFact(path===resolve(path)&&basename(path)==='original.sqlite','OWNED_ORIGINAL_PATH');
  const parent=dirname(path),directory=lstatSync(parent,{bigint:true});
  requireFact(directory.isDirectory()&&!directory.isSymbolicLink()&&
    realpathSync(parent)===parent&&(directory.mode&0o777n)===0o700n&&
    directory.uid===BigInt(process.getuid!()),'PRIVATE_DIRECTORY');
  const listed=lstatSync(path,{bigint:true});
  requireFact(listed.isFile()&&!listed.isSymbolicLink()&&listed.nlink===1n,'REGULAR_SINGLE_LINK');
  // NONBLOCK avoids blocking if the listed regular file is raced with a FIFO.
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  return withInspectionCleanup(()=>{
    const before=fstatSync(fd,{bigint:true});
    requireFact(before.isFile()&&before.nlink===1n&&before.size>0n&&before.size<=67108864n,
      'FILE_TYPE_OR_SIZE');
    requireFact(JSON.stringify(fields(before))===JSON.stringify(fields(listed)),'OPEN_IDENTITY_CHANGED');
    const digest=createHash('sha256'),buffer=Buffer.alloc(8192);
    let at=0;
    while(at<Number(before.size)){
      const n=readSync(fd,buffer,0,Math.min(buffer.length,Number(before.size)-at),at);
      requireFact(n>0,'SHORT_READ');digest.update(buffer.subarray(0,n));at+=n;
    }
    const after=fstatSync(fd,{bigint:true}),current=lstatSync(path,{bigint:true});
    requireFact(JSON.stringify(fields(before))===JSON.stringify(fields(after))&&
      JSON.stringify(fields(before))===JSON.stringify(fields(current)),'READ_IDENTITY_CHANGED');
    const parentAfter=lstatSync(parent,{bigint:true});
    requireFact(parentAfter.isDirectory()&&parentAfter.dev===directory.dev&&parentAfter.ino===directory.ino&&
      parentAfter.uid===directory.uid&&parentAfter.mode===directory.mode&&realpathSync(parent)===parent,
      'DIRECTORY_CHANGED');
    return Object.freeze({path,parentDevice:directory.dev.toString(),parentInode:directory.ino.toString(),
      ...fields(before),sha256:digest.digest('hex'),scope:'OWNED_PHYSICAL_FIXTURE_ONLY' as const});
  },()=>closeSync(fd));
}
export type PhysicalFixtureIdentity=ReturnType<typeof physicalFixtureIdentity>;
export function assertPhysicalFixturePreserved(before:PhysicalFixtureIdentity){
  const after=physicalFixtureIdentity(before.path);
  requireFact(JSON.stringify(after)===JSON.stringify(before),'ORIGINAL_IDENTITY_OR_BYTES_CHANGED');
  return after;
}
