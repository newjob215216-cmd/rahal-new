import { openSync,readSync,closeSync,constants } from 'node:fs';
import { createHash } from 'node:crypto';
import { insist } from './model.ts';
import { MappingEvidence33,DescriptorEvidence35 } from './mappingEvidenceA33.node.ts';
import { CausalTransportEvidence39 } from './causalTransportA39.node.ts';
import { RuntimeEvidence40 } from './runtimeEvidenceA40.node.ts';
import { RuntimeObserverBudget } from './runtimeObserverBudget.node.ts';
export const APPROVED_RUNTIME28=Object.freeze({
  node:'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b',
  support:'39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621',
  sqliteVersion:'3.54.0',sqliteSource:'2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3',
});
type Event=Record<string,unknown>;
/** Current execution ONLY. Never folds historical mmap rows into this run. */
export function collectCurrentRuntime28(path:string,parent?:RuntimeObserverBudget){
  const observerBudget=RuntimeObserverBudget.family(parent);
  try{
  const collectorBudget=RuntimeObserverBudget.scope(observerBudget);
  const buffer=collectorBudget.perform(65536,()=>Buffer.allocUnsafeSlow(65536)),hash=createHash('sha256');
  const pins=new Map<number,Event>(),mapped=new Set<number>(),loads:Event[]=[],unresolved:string[]=[];
  const mappingEvidence=new MappingEvidence33(undefined,observerBudget);
  const descriptorEvidence=new DescriptorEvidence35(undefined,observerBudget);
  const causalTransport=new CausalTransportEvidence39(undefined,observerBudget);
  const runtime40=new RuntimeEvidence40(undefined,observerBudget);
  const nodeExecPending=new Set<number>(),nodeTgids=new Set<number>(),threadPairs=new Set<string>();
  type Lineage={mm:number;table:number};
  type Scope={caller:number;mm:number;table:number;members:Map<number,Event>;unrelated:Set<number>;unknown:boolean};
  const lineage=new Map<number,Lineage>(),scopes=new Map<number,Scope>(),callerScopes=new Map<number,number>();
  const rememberLineage=(tid:number,value:Lineage)=>{
    insist(lineage.has(tid)||lineage.size<256,'A30_SCOPE_LINEAGE_BOUND');
    lineage.set(tid,value);
  };
  let scopedPinCount=0,lastScope=0;
  const identity=(value:unknown)=>{
    insist(Number.isSafeInteger(value)&&Number(value)>0,'A30_INVALID_LINEAGE');
    return Number(value);
  };
  const retire=(id:number)=>{
    const scope=scopes.get(id);
    if(scope&&callerScopes.get(scope.caller)===id)callerScopes.delete(scope.caller);
    scopes.delete(id);
  };
  // A membership snapshot cannot survive a topology change, even when a
  // creation+exit or split+exec later restores the same numeric resource IDs.
  // A begin with no captured rows may still drain creation/exit events before
  // the native tracer emits its first stable snapshot.
  const retireSnapshots=()=>{
    for(const [id,scope]of scopes)if(scope.members.size||scope.unrelated.size)retire(id);
  };
  const eventArena=collectorBudget.perform(65535,()=>Buffer.allocUnsafeSlow(65535)),decoder=new TextDecoder('utf-8',{fatal:true});
  let pendingBytes=0,total=0,count=0,ended=false;
  // Finish fallible JS/native setup before acquiring custody of the trace FD.
  // Once open succeeds, every read/parse/observer failure crosses this finally.
  try{
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try{
    for(;;){
      const n=readSync(fd,buffer,0,buffer.length,null);if(!n)break;
      total+=n;insist(total<=268435456,'A28_TRACE_BYTE_BOUND');hash.update(buffer.subarray(0,n));
      const input=buffer.subarray(0,n);
      for(let offset=0;offset<n;){
        const newline=input.indexOf(10,offset),end=newline<0?n:newline,length=end-offset;
        insist(length<=eventArena.length-pendingBytes,'A28_TRACE_LINE_BOUND');
        input.copy(eventArena,pendingBytes,offset,end);pendingBytes+=length;offset=end+1;
        if(newline<0)break;
        insist(++count<=100000,'A28_TRACE_EVENT_BOUND');
        const e=collectorBudget.perform(pendingBytes,()=>{
          const line=decoder.decode(eventArena.subarray(0,pendingBytes));
          return JSON.parse(line) as Event;
        });pendingBytes=0;insist(e&&typeof e.event==='string','A28_TRACE_EVENT');
        insist(!ended,'A30_EVENT_AFTER_END');
        descriptorEvidence.observe(e);
        mappingEvidence.observe(e,descriptorEvidence.mappingBinding(Number(e.id)));
        causalTransport.observe(e);
        runtime40.observe(e);
        collectorBudget.apply(e,e=>{
        if(['initial-resource-lineage','exec-resource-lineage','mmspace-lineage','fd-table-split',
          'task-exit','exec-leader-identity-retired','exec-tid-transition'].includes(e.event as string))retireSnapshots();
        if(e.event==='initial-resource-lineage'||e.event==='exec-resource-lineage')
          rememberLineage(identity(e.tid),{mm:identity(e.mmspace),table:identity(e.fdtable)});
        if(e.event==='mmspace-lineage')rememberLineage(identity(e.child),{mm:identity(e.mmspace),table:identity(e.fdtable)});
        if(e.event==='fd-table-split'){
          const current=lineage.get(identity(e.tid));insist(current,'A30_SPLIT_LINEAGE_UNKNOWN');
          current.table=identity(e.table);
        }
        if(e.event==='task-exit'||e.event==='exec-leader-identity-retired')lineage.delete(Number(e.tid));
        if(e.event==='exec-tid-transition'){
          const old=lineage.get(Number(e.formerTid));lineage.delete(Number(e.formerTid));
          if(old)rememberLineage(Number(e.tid),old);
        }
        if(e.event==='freeze-scope'){
          const id=identity(e.scope);
          if(e.stage==='begin'){
            insist(id>lastScope,'A30_SCOPE_SEQUENCE');lastScope=id;
            const caller=identity(e.caller),old=callerScopes.get(caller);if(old!==undefined)retire(old);
            insist(scopes.size<256&&(callerScopes.has(caller)||callerScopes.size<256),'A30_SCOPE_LINEAGE_BOUND');
            callerScopes.set(caller,id);scopes.set(id,{caller,mm:identity(e.mmspace),table:identity(e.fdtable),
              members:new Map(),unrelated:new Set(),unknown:false});
          }else if(e.stage==='resume'){
            // A pin may rely on the freeze only before its first task resumes.
            // Later member rows must not revive a retired stop-evidence scope.
            retire(id);
            // A task may have been stopped by an earlier/nested scope. Native
            // resume labels name that first stop, not every later snapshot.
            for(const [active,scope]of scopes)if(scope.members.has(identity(e.tid)))retire(active);
          }else{
            insist(['unknown-lineage','stable-members','unrelated-members'].includes(String(e.stage)),'A30_UNKNOWN_SCOPE_STAGE');
            const scope=scopes.get(id);
            if(scope&&e.stage==='unknown-lineage')scope.unknown=true;
            if(scope&&(e.stage==='stable-members'||e.stage==='unrelated-members')){
              insist(Array.isArray(e.members)&&e.members.length<=24,'A30_SCOPE_MEMBER_BOUND');
              for(const member of e.members as Event[]){
                const tid=identity(member.tid),current=lineage.get(tid);
                insist(current&&member.mmspace===current.mm&&member.fdtable===current.table,'A30_SCOPE_MEMBER_IDENTITY');
                insist(!scope.members.has(tid)&&!scope.unrelated.has(tid),'A30_DUPLICATE_SCOPE_MEMBER');
                if(e.stage==='stable-members')scope.members.set(tid,member);
                else {insist(member.stopRequested===false,'A30_UNRELATED_TASK_STOPPED');scope.unrelated.add(tid);}
              }
            }
          }
          insist(scopes.size<=256&&lineage.size<=256,'A30_SCOPE_LINEAGE_BOUND');
        }
        insist(lineage.size<=256,'A30_SCOPE_LINEAGE_BOUND');
        if(e.event==='trace-refused')unresolved.push(`TRACE_REFUSED:${String(e.reason)}`);
        if(e.event==='kernel-pin'){
          {
            const scope=scopes.get(identity(e.scope)),caller=lineage.get(identity(e.tid));identity(e.tgid);
            insist(e.allTrackedTasksStopped===false&&e.scopedResourceSetStopped===true&&scope&&caller&&!scope.unknown&&scope.caller===Number(e.tid)
              &&scope.mm===caller.mm&&scope.table===caller.table,'A30_PIN_SCOPE_UNKNOWN');
            for(const [tid,current]of lineage){
              const sameMM=current.mm===caller.mm,sameTable=current.table===caller.table;
              if(sameMM||sameTable){
                const member=scope.members.get(tid);
                insist(member&&Number(member.mmspace)===current.mm&&Number(member.fdtable)===current.table
                  &&Number.isInteger(member.status)&&(Number(member.status)&255)===127
                  &&member.reason===(sameMM&&sameTable?'both':sameMM?'same-memory-space':'same-descriptor-table')
                  &&typeof member.stopRequested==='boolean'
                  &&(!member.stopRequested||member.stopResult===0||member.stopErrno===3||member.stopErrno===5),
                  'A30_INCOMPLETE_PIN_FREEZE');
              }else insist(scope.unrelated.has(tid),'A30_UNRELATED_MEMBERSHIP_MISSING');
            }
            scopedPinCount++;
          }
          insist(Number.isSafeInteger(e.id)&&typeof e.sha256==='string'&&/^[a-f0-9]{64}$/.test(e.sha256)
            &&e.scopedResourceSetStopped===true&&e.method==='pidfd_getfd','A28_UNBOUND_PIN');
          insist(!pins.has(Number(e.id)),'A28_DUPLICATE_PIN');pins.set(Number(e.id),e);
        }
        if(e.event==='exec-fd-entry'&&pins.get(Number(e.id))?.sha256===APPROVED_RUNTIME28.node)
          nodeExecPending.add(Number(e.tid));
        if(e.event==='exec-observed'&&nodeExecPending.has(Number(e.tid))){
          nodeTgids.add(Number(e.tid));nodeExecPending.delete(Number(e.tid));
        }
        if(e.event==='syscall-entry'&&Number.isSafeInteger(e.tgid)&&Number.isSafeInteger(e.tid))
          threadPairs.add(`${e.tgid}:${e.tid}`);
        if(e.event==='mapping-abandoned')unresolved.push('MAPPING_ACTOR_EXITED_WITHOUT_SYSCALL_AND_VMA_COMPLETION');
        if(e.event==='causal-vma'){insist(pins.has(Number(e.id)),'A28_MAPPING_WITHOUT_PIN');mapped.add(Number(e.id));loads.push(e);}
        if(e.event==='PT_INTERP'&&e.backingBound!==true)unresolved.push(`INTERPRETER_BACKING:${String(e.id)}`);
        if(e.event==='exec-observed'&&e.interpreterBackingBound!==true)unresolved.push(`EXEC_INTERNAL:${String(e.tid)}`);
        if(e.event==='path-exec-unresolved'||e.event==='scm-rights-unresolved')
          unresolved.push(`${String(e.event)}:${String(e.tid)}`);
        if(e.event==='mapping-descriptor-lineage'&&e.lineageComplete!==true)
          unresolved.push(`DESCRIPTOR_LINEAGE:${String(e.table)}:${String(e.generation)}`);
        if(e.event==='trace-ended'){ended=true;if(e.rootExit!==0)unresolved.push(`ROOT_EXIT:${String(e.rootExit)}`);}
        });
      }
    }
  }finally{closeSync(fd);}
  insist(pendingBytes===0&&ended,'A28_INCOMPLETE_CURRENT_TRACE');
  const mappingProof=mappingEvidence.finish();unresolved.push(...mappingProof.unresolved);
  const descriptorProof=descriptorEvidence.finish();unresolved.push(...descriptorProof.unresolved);
  const transportProof=causalTransport.finish();unresolved.push(...transportProof.unresolved);
  // Exact mapping causality does not imply immutable backing or COW closure.
  for(const [id,pin]of pins)unresolved.push(`IMMUTABLE_BACKING_AND_PRIVATE_COW:${id}:${String(pin.sha256)}`);
  unresolved.push('SOURCE_JS_TS_LOAD_BINDING','TRUSTED_INTERPRETER_AND_EXEC_LOAD_BIAS','EXACT_PRIVATE_RELOCATION_ALLOWLIST',
    'SCM_RIGHTS_PAYLOAD_SUPPLEMENTAL_NOT_KERNEL_TRANSFER_PROOF','EXACT_CLONE3_ARGUMENT_AND_FD_LINEAGE_RECONSTRUCTION');
  const nativeProof=runtime40.finish();
  return collectorBudget.snapshot(()=>Object.freeze({traceSHA256:hash.digest('hex'),currentPins:[...pins.values()],mappedIds:[...mapped],loads,unresolved,
    mappingRelationships:mappingProof.relationships,
    mappingLifetimes:mappingProof.mappingLifetimes,
    descriptorLifetimes:descriptorProof,
    controlledTransport:transportProof,
    nativeSupplemental40:nativeProof,collectorAccounting:collectorBudget.accounting(),
    scopedPinCount,
    approvedNodeTgids:[...nodeTgids],
    actualNodeThreads:[...threadPairs].filter(pair=>nodeTgids.has(Number(pair.split(':')[0]))).length,
    actualNodeMappings:loads.filter(e=>nodeTgids.has(Number(pins.get(Number(e.id))?.tgid))).length,
    runtimeClosureComplete:false as const,accountingComplete:false as const,R4:'REFUSED' as const}));
  }finally{
    mappingEvidence.close();descriptorEvidence.close();causalTransport.close();runtime40.close();
    collectorBudget.close();
  }
  }catch(error){observerBudget.poison();throw error;}
  finally{if(!parent)observerBudget.close();}
}
