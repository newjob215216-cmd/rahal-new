/** Supplemental native evidence only. No child claim, module-hook event, or
 * file pin can silently close the all-actor/kernel-mapping admission gate. */
import {insist} from './model.ts';
import {RuntimeObserverBudget} from './runtimeObserverBudget.node.ts';
type Row40=Record<string,unknown>;
const positive=(n:unknown)=>Number.isSafeInteger(n)&&Number(n)>0;
const decimal=(s:unknown)=>typeof s==='string'&&/^[0-9]+$/.test(s);
export class RuntimeEvidence40{
  #budget:RuntimeObserverBudget;
  constructor(limits?:ConstructorParameters<typeof RuntimeObserverBudget>[0],parent?:RuntimeObserverBudget){
    this.#budget=RuntimeObserverBudget.scope(parent,limits);
    this.roots=new Map();this.cloneEntries=new Map();this.cloneOutputs=[];
    this.interpreterFiles=[];this.transferPins=[];this.refusals402=[];this.kernelMappings402=[];
  }
  private roots:Map<number,Row40[]>;
  private cloneEntries:Map<string,Row40>;
  private cloneOutputs:Row40[];
  private interpreterFiles:Row40[];
  private transferPins:Row40[];
  private refusals402:Row40[];
  private kernelMappings402:Row40[];
  observe(e:Row40):void{
    this.#budget.apply(e,owned=>this.#observeOwned(owned));
  }
  close(){this.#budget.close();}
  #observeOwned(e:Row40):void{
    if(e.event==='a402-profile-refusal'||e.event==='a402-path-exec-refused'||e.event==='a402-exec-profile-refused'){
      insist(e.version===1&&positive(e.tid)&&e.beforeKernelEffect===true,'A402_PRE_EFFECT_REFUSAL');
      insist(this.refusals402.length<100000,'A402_REFUSAL_BOUND');this.refusals402.push(e);
    }
    if(e.event==='a402-kernel-vma-query'){
      insist(e.version===1&&positive(e.tid)&&positive(e.epoch)&&
        Number.isSafeInteger(e.queryErrno)&&Number(e.queryErrno)>=0&&
        typeof e.metadataValid==='boolean'&&typeof e.inodeDeviceMatched==='boolean'&&
        e.kernelMountJoin===false&&e.exactBackingBound===false&&e.applicationAdmission==='CLOSED'&&
        decimal(e.fileInode)&&decimal(e.vmaInode)&&decimal(e.fileMount),'A402_KERNEL_VMA_QUERY');
      insist(this.kernelMappings402.length<100000,'A402_KERNEL_VMA_BOUND');this.kernelMappings402.push(e);
    }
    if(e.event==='a40-transfer-kernel-pin'){
      insist(e.version===1&&positive(e.serial)&&Number.isInteger(e.index)&&Number(e.index)>=0&&Number(e.index)<3&&
        positive(e.receiverTid)&&Number.isInteger(e.receiverFd)&&Number(e.receiverFd)>=0&&Number(e.receiverFd)<1024&&
        positive(e.donorGeneration)&&decimal(e.dev)&&decimal(e.inode)&&decimal(e.mount)&&
        e.senderAndReceiverPidfdPinned===true&&e.sameOFDByKcmp===false,'A40_KERNEL_RIGHT_PIN');
      insist(this.transferPins.length<100000,'A40_KERNEL_RIGHT_PIN_BOUND');this.transferPins.push(e);
    }
    if(e.event==='a40-bootstrap-fd'){
      insist(e.version===1&&positive(e.tid)&&Number.isInteger(e.slot)&&Number(e.slot)>=0&&Number(e.slot)<5&&
        positive(e.sourceGeneration)&&positive(e.generation)&&positive(e.description)&&
        decimal(e.dev)&&decimal(e.inode)&&decimal(e.mount)&&e.childCredentialsVerified===true&&
        e.origin==='supervisor-created-or-sealed'&&e.aliasClass==='distinct-causal-creation','A40_BOOTSTRAP_EVENT');
      insist(this.roots.size<256||this.roots.has(Number(e.tid)),'A40_ROOT_BOUND');
      const rows=this.roots.get(Number(e.tid))??[];
      insist(rows.length<5&&!rows.some(r=>r.slot===e.slot||r.sourceGeneration===e.sourceGeneration||
        r.generation===e.generation||r.description===e.description),'A40_BOOTSTRAP_DUPLICATE');
      rows.push(e);this.roots.set(Number(e.tid),rows);
    }
    if(e.event==='clone3-arguments'&&e.version===2){
      insist(positive(e.tid)&&positive(e.epoch)&&positive(e.operation)&&[64,80,88].includes(Number(e.bytes))&&
        e.kernelConsumptionIsolated===true,'A40_CLONE_ARGUMENT_EVENT');
      const key=`${e.tid}:${e.epoch}:${e.operation}`;
      insist(!this.cloneEntries.has(key)&&this.cloneEntries.size<100000,'A40_CLONE_ENTRY_BOUND');
      this.cloneEntries.set(key,e);
    }
    if(e.event==='a40-clone3-output'){
      const entry=this.cloneEntries.get(`${e.tid}:${e.epoch}:${e.operation}`);
      insist(entry&&e.version===1&&positive(e.child)&&
        (!e.parentTidRead||e.parentTid===e.child),'A40_CLONE_OUTPUT_WITHOUT_ENTRY');
      insist(this.cloneOutputs.length<100000,'A40_CLONE_OUTPUT_BOUND');
      this.cloneEntries.delete(`${e.tid}:${e.epoch}:${e.operation}`);this.cloneOutputs.push(e);
    }
    if(e.event==='a40-interpreter-file-pin'){
      insist(e.version===1&&positive(e.id)&&positive(e.parent)&&typeof e.sha256==='string'&&
        /^[0-9a-f]{64}$/.test(e.sha256)&&e.filePinBound===true&&e.mappingBound===false,'A40_INTERPRETER_PIN_EVENT');
      insist(this.interpreterFiles.length<100000,'A40_INTERPRETER_BOUND');this.interpreterFiles.push(e);
    }
  }
  finish(){
    return this.#budget.snapshot(()=>this.#finishSnapshot());
  }
  #finishSnapshot(){
    for(const rows of this.roots.values())insist(rows.length===5,'A40_PARTIAL_BOOTSTRAP');
    return Object.freeze({
      restrictedProfileRefusals:this.refusals402.slice(),
      kernelVmaQueries:this.kernelMappings402.slice(),
      restrictedProfileAdmission:'REFUSED_FOR_UNOBSERVABLE_PATHS',
      controlledRoots:[...this.roots].map(([tid,rows])=>({tid,rows:rows.slice()})),
      inheritedRoots:this.roots.size?'CONTROLLED_FIVE_SLOT_SUBSET':'UNKNOWN',
      cloneArgumentEntriesWithoutSuccessfulOutput:[...this.cloneEntries.values()],
      cloneOutputs:this.cloneOutputs.slice(),interpreterFilePins:this.interpreterFiles.slice(),
      controlledTransferKernelPins:this.transferPins.slice(),observerAccounting:this.#budget.accounting(),
      interpreterKernelMapping:'UNKNOWN',anonymousForkCOW:'UNKNOWN',
      moduleManifestAuthority:'UNBOUND',loaderTamperResistance:'UNPROVED',
      allActorCoverage:false,runtimeClosureComplete:false,
    });
  }
}
