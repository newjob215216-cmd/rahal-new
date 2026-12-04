/** Finite ceiling readback, not a physical reservation or maximum-live proof. */
import {openSync,readSync,closeSync,constants,lstatSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {insist} from './model.ts';
import {requireA22MemoryAdmission} from './inspectionMemory.node.ts';
/** Validation only, never a capacity reservation or an opening credential.
 * The cold launcher deliberately isolates Guardian from actor OOM deaths.
 * A24 Work subtrees use group kill; the outer recovery/Guardian hierarchy does not. */
export function validateInspectionControls29(fields:Record<string,string>,kind:'INDEPENDENT_ACTOR'|'WORK_SUBTREE'){
  for(const k of ['memory.max','pids.max'])insist(/^[1-9][0-9]*$/.test(fields[k]??''),'A29_FINITE_'+k);
  const expected=kind==='WORK_SUBTREE'?'1':'0';
  insist(fields['memory.swap.max']==='0'&&fields['memory.oom.group']===expected,'A29_SWAP_OR_OOM_POLICY');
  insist(/^(0|[1-9][0-9]*)$/.test(fields['memory.current']??'')&&
    BigInt(fields['memory.current'])<=BigInt(fields['memory.max']),'A30_ACTOR_CHARGE_REFUSAL');
  return Object.freeze({kind,oomGroup:expected,ceiling:fields['memory.max'],charged:fields['memory.current'],
    capacityStatus:'NOT_RESERVED' as const,materializationAdmitted:false as const});
}
function text(path:string,max=4096){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW),bytes=Buffer.alloc(max+1);
  try{const n=readSync(fd,bytes,0,bytes.length,0);insist(n<=max,'A29_LIMIT_READ_BOUND');return bytes.subarray(0,n).toString('utf8').trim();}
  finally{closeSync(fd);}
}
export function readInspectionAdmission29(){
  const membership=text('/proc/self/cgroup');insist(/^0::\/[^\n]*$/.test(membership),'A29_UNIFIED_CGROUP_REQUIRED');
  const parts=membership.slice(3).split('/').filter(Boolean),at=parts.findIndex(p=>p.startsWith('rahal-a27-'));
  insist(at>=0&&parts.every(p=>p!=='.'&&p!=='..'),'A29_PRIVATE_INSPECTION_CGROUP_REQUIRED');
  const root=join('/sys/fs/cgroup',...parts.slice(0,at+1)),leaf=join('/sys/fs/cgroup',...parts);
  const paths=new Set<string>();let current=leaf;
  for(let n=0;n<16;n++){paths.add(current);if(current===root)break;current=dirname(current);}
  insist(paths.has(root),'A29_CGROUP_DEPTH_BOUND');
  for(const role of ['owner','broker','guardian','probe','recovery','trace'])paths.add(join(root,role));
  const limits=[...paths].map(path=>{
    const s=lstatSync(path);insist(s.isDirectory()&&!s.isSymbolicLink(),'A29_CGROUP_IDENTITY');
    const fields=Object.fromEntries(['memory.max','memory.swap.max','pids.max','memory.oom.group','memory.current','memory.stat']
      .map(k=>[k,text(join(path,k),k==='memory.stat'?16384:128)]));
    const kind=path===root||dirname(path)===root&&['owner','broker','guardian','probe','recovery','trace'].includes(path.split('/').at(-1)!)
      ?'INDEPENDENT_ACTOR':'WORK_SUBTREE';
    const controls=validateInspectionControls29(fields,kind);
    return {path,device:s.dev,inode:s.ino,...fields,controls};
  });
  return Object.freeze({limits,wireCeiling:262144,rowArena:65536,cellCeiling:32768,
    wholeMaximumLive:'UNPROVED',capacityStatus:'NOT_RESERVED',accountingComplete:false,
    attribution:'memory.current/stat are charged-memory evidence; VAS and shared RSS are not extra reservations',
    missing:['SQLITE_INTERNAL_MAXIMUM','NATIVE_AND_JS_COEXISTENCE','SHMEM_FILE_CHARGE_OWNERSHIP','CLEANUP_AND_DIAGNOSTIC_MAXIMUM']});
}
export function requireWholeInspectionMaterialization29(memoryBudget:number):never{
  requireA22MemoryAdmission(memoryBudget);throw new Error('A29_WHOLE_ENGINE_ADMISSION_UNPROVED');
}
