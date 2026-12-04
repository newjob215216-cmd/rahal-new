/** Atomic local receipt publication with conservative quarantine.
 *
 * There is deliberately NO pathname deletion here. Node has no conditional
 * unlink-by-inode primitive: lstat followed by unlink can delete a replacement.
 * Failure retains the private staging directory and its charge for recovery.
 * Success retains its hardlink too; neither case claims physical release.
 * This mechanism is NOT Guardian storage authorization or provider capacity.
 */
import fs from 'node:fs';
import {basename,dirname,resolve} from 'node:path';
import {insist,validatePolicy,type Policy} from './model.ts';
import {RuntimeObserverBudget} from './runtimeObserverBudget.node.ts';

export type ReceiptCustody=Readonly<{
  format:'RAHAL_LOCAL_RECEIPT_CUSTODY_V1';
  destination:string;stagingDirectory:string|null;
  parent:Readonly<{dev:bigint;ino:bigint}>|null;
  staging:Readonly<{dev:bigint;ino:bigint}>|null;
  file:Readonly<{dev:bigint;ino:bigint}>|null;
  expectedBytes:number;writtenBytes:number;publication:'NOT_ATTEMPTED'|'UNCERTAIN'|'LINKED';
  payloadClosed:boolean;directoryDurable:boolean;
  disposition:'RETAINED_QUARANTINE'|'RETAINED_PUBLISHED';
  physicalReleaseProved:false;guardianAuthorized:false;
}>;
export class RuntimeReceiptCustodyError extends Error{
  readonly custody:ReceiptCustody;
  constructor(cause:unknown,custody:ReceiptCustody){
    super('RUNTIME_RECEIPT_QUARANTINED',{cause});
    this.name='RuntimeReceiptCustodyError';this.custody=custody;
  }
}
const identity=(s:fs.BigIntStats)=>Object.freeze({dev:s.dev,ino:s.ino});
const same=(a:{dev:bigint;ino:bigint},b:{dev:bigint;ino:bigint})=>a.dev===b.dev&&a.ino===b.ino;

/** Called ONLY after policy validation and callback-free serialization preflight.
 * The callback is the actual bounded encoder, not an IPC/provider capability.
 * Descriptor-relative proc paths pin directories against parent-name changes.
 * The new 0700 directory excludes other UIDs; hostile same-UID writers cannot
 * be made a security boundary by Node pathname APIs. Identity disagreement
 * quarantines, never unlinks either name and never reports a successful write.
 */
export function publishRuntimeReceipt(destination:string,expectedBytes:number,
  encode:(sink:(chunk:Uint8Array)=>void)=>number,policy?:Policy,parentBudget?:RuntimeObserverBudget):number{
  insist(policy!==undefined,'RUNTIME_RECEIPT_APPROVED_POLICY_REQUIRED');validatePolicy(policy);
  insist(Number.isSafeInteger(expectedBytes)&&expectedBytes>0&&
    expectedBytes<=policy.maxInspectionOutputBytes,'RUNTIME_RECEIPT_OUTPUT_BOUND');
  const target=resolve(destination),leaf=basename(target);
  insist(leaf!=='.'&&leaf!=='..'&&leaf.length>0,'RUNTIME_RECEIPT_DESTINATION');
  // Same trace family before FD/directory acquisition. Zero is no explicit
  // byte buffer, NOT zero Node/kernel/metadata physical cost. Sink bytes are
  // already charged by the encoder; do not double-charge or nest its scope.
  const budget=RuntimeObserverBudget.scope(parentBudget);
  let parent=-1,dir=-1,payload=-1,stagingDirectory:string|null=null;
  let parentIdentity:ReceiptCustody['parent']=null,staging:ReceiptCustody['staging']=null;
  let file:ReceiptCustody['file']=null,writtenBytes=0,payloadClosed=false,directoryDurable=false;
  let publication:ReceiptCustody['publication']='NOT_ATTEMPTED',failure:unknown,failed=false;
  // A descriptor is consumed BEFORE close, even if close throws. Never retry
  // an ambiguous numeric FD that may already belong to another object.
  const closePayload=()=>{
    const held=payload;payload=-1;
    if(held>=0){fs.closeSync(held);payloadClosed=true;}
  };
  const custody=(ok:boolean):ReceiptCustody=>Object.freeze({
    format:'RAHAL_LOCAL_RECEIPT_CUSTODY_V1',destination:target,stagingDirectory,
    parent:parentIdentity,staging,file,expectedBytes,writtenBytes,publication,
    payloadClosed,directoryDurable,disposition:ok?'RETAINED_PUBLISHED':'RETAINED_QUARANTINE',
    physicalReleaseProved:false,guardianAuthorized:false,
  });
  try{
    parent=budget.perform(0,()=>fs.openSync(dirname(target),fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW));
    const ps=fs.fstatSync(parent,{bigint:true});
    insist(ps.isDirectory()&&ps.uid===BigInt(process.geteuid!()),'RUNTIME_RECEIPT_PARENT_IDENTITY');
    parentIdentity=identity(ps);
    const parentPath='/proc/self/fd/'+parent;
    // EEXIST refuses without touching the existing destination, even a symlink.
    try{fs.lstatSync(parentPath+'/'+leaf);throw new Error('EEXIST: receipt destination');}
    catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
    const created=budget.perform(0,()=>fs.mkdtempSync(parentPath+'/.rahal-receipt-quarantine-'));
    const stagingLeaf=basename(created);
    stagingDirectory=dirname(target)+'/'+stagingLeaf;
    dir=budget.perform(0,()=>fs.openSync(created,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW));
    const ds=fs.fstatSync(dir,{bigint:true});
    insist(ds.isDirectory()&&ds.uid===ps.uid&&(ds.mode&0o777n)===0o700n,'RUNTIME_RECEIPT_STAGING_IDENTITY');
    staging=identity(ds);
    const pinned='/proc/self/fd/'+dir+'/payload';
    payload=budget.perform(0,()=>fs.openSync(pinned,fs.constants.O_WRONLY|fs.constants.O_CREAT|fs.constants.O_EXCL|
      fs.constants.O_NOFOLLOW,0o600));
    const initial=fs.fstatSync(payload,{bigint:true});
    insist(initial.isFile()&&initial.nlink===1n&&initial.size===0n&&
      initial.uid===ps.uid&&(initial.mode&0o777n)===0o600n,'RUNTIME_RECEIPT_CREATED_IDENTITY');
    file=identity(initial);
    // Retain the quarantine directory durably before the first payload write.
    budget.perform(0,()=>fs.fsyncSync(dir));budget.perform(0,()=>fs.fsyncSync(parent));
    const actual=encode(chunk=>{
      insist(chunk.byteLength<=expectedBytes-writtenBytes,'RUNTIME_RECEIPT_OUTPUT_CHANGED');
      let at=0;
      while(at<chunk.length){
        const n=fs.writeSync(payload,chunk,at,chunk.length-at);
        insist(Number.isInteger(n)&&n>0&&n<=chunk.length-at,'RUNTIME_RECEIPT_SHORT_WRITE');
        at+=n;writtenBytes+=n;
      }
    });
    insist(actual===expectedBytes&&writtenBytes===expectedBytes,'RUNTIME_RECEIPT_OUTPUT_CHANGED');
    const complete=fs.fstatSync(payload,{bigint:true});
    insist(same(file,complete)&&complete.size===BigInt(expectedBytes)&&complete.nlink===1n,
      'RUNTIME_RECEIPT_WRITTEN_IDENTITY');
    budget.perform(0,()=>fs.fsyncSync(payload));
    closePayload(); // A close failure never exposes the payload at destination.
    const named=fs.lstatSync(pinned,{bigint:true});
    insist(named.isFile()&&same(file,named)&&named.size===BigInt(expectedBytes)&&named.nlink===1n,
      'RUNTIME_RECEIPT_STAGING_CHANGED');
    publication='UNCERTAIN';
    // Atomic exclusive publication: unlike rename, link never overwrites an
    // existing destination. Both source and destination parents are pinned.
    budget.perform(0,()=>fs.linkSync(pinned,parentPath+'/'+leaf));
    const published=fs.lstatSync(parentPath+'/'+leaf,{bigint:true});
    insist(published.isFile()&&same(file,published)&&published.size===BigInt(expectedBytes)&&
      published.nlink===2n,'RUNTIME_RECEIPT_PUBLISHED_IDENTITY');
    publication='LINKED';
    budget.perform(0,()=>fs.fsyncSync(dir));budget.perform(0,()=>fs.fsyncSync(parent));directoryDurable=true;
  }catch(error){budget.poison();failed=true;failure=error;}
  finally{
    try{closePayload();}catch(error){if(!failed){failed=true;failure=error;}}
    for(const fd of [dir,parent])if(fd>=0){
      try{fs.closeSync(fd);}catch(error){if(!failed){failed=true;failure=error;}}
    }
    if(failed)budget.poison();budget.close();
  }
  if(failed){
    if(stagingDirectory===null)throw failure; // No owned payload or quarantine was created.
    throw new RuntimeReceiptCustodyError(failure,custody(false));
  }
  return expectedBytes;
}

/** Read-only recovery classification. It is NOT completion, reuse, retry-close,
 * deletion or a forged capability. A mismatch retains both objects unchanged.
 * Callers must retain the original error/receipt and actual filesystem evidence.
 */
export function inspectRuntimeReceiptQuarantine(c:ReceiptCustody,policy?:Policy,parentBudget?:RuntimeObserverBudget){
  insist(policy!==undefined,'RUNTIME_RECEIPT_APPROVED_POLICY_REQUIRED');validatePolicy(policy);
  const unknown={state:'UNVERIFIED_QUARANTINE',canDelete:false,canRelease:false,canOverwrite:false} as const;
  if(!c.stagingDirectory||!c.parent||!c.staging||!c.file)return Object.freeze(unknown);
  // Recovery observes real descriptors too. Use the SAME existing family;
  // it is not a new physical issuer or permission to delete the quarantine.
  const budget=RuntimeObserverBudget.scope(parentBudget);
  const parentIdentity=c.parent,stagingIdentity=c.staging,fileIdentity=c.file,
    stagingDirectory=c.stagingDirectory;
  let parent=-1,dir=-1;
  const observe=()=>{
    parent=budget.perform(0,()=>fs.openSync(dirname(c.destination),fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW));
    if(!same(parentIdentity,fs.fstatSync(parent,{bigint:true})))return Object.freeze(unknown);
    dir=budget.perform(0,()=>fs.openSync('/proc/self/fd/'+parent+'/'+basename(stagingDirectory),
      fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW));
    if(!same(stagingIdentity,fs.fstatSync(dir,{bigint:true})))return Object.freeze(unknown);
    const stage=fs.lstatSync('/proc/self/fd/'+dir+'/payload',{bigint:true});
    if(!stage.isFile()||!same(fileIdentity,stage))return Object.freeze(unknown);
    let destinationIdentity='ABSENT';
    try{
      const current=fs.lstatSync('/proc/self/fd/'+parent+'/'+basename(c.destination),{bigint:true});
      destinationIdentity=current.isFile()&&same(fileIdentity,current)?'SAME_OBJECT':'DIFFERENT_OBJECT';
    }catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
    return Object.freeze({...unknown,state:'IDENTIFIED_RETAINED_QUARANTINE',
      destinationIdentity,bytes:stage.size,closeProven:c.payloadClosed});
  };
  let result:ReturnType<typeof observe>;
  try{result=observe();}catch{budget.poison();result=Object.freeze(unknown);}
  // Consume both numbers BEFORE either close may throw. A failed first
  // close must not strand the parent or escape as an identified recovery.
  const owned=[dir,parent];dir=parent=-1;
  let closeUncertain=false;
  for(const fd of owned)if(fd>=0){
    try{fs.closeSync(fd);}catch{closeUncertain=true;}
  }
  if(closeUncertain)budget.poison();
  budget.close();
  return closeUncertain?Object.freeze({...unknown,closeUncertain:true}):result;
}
