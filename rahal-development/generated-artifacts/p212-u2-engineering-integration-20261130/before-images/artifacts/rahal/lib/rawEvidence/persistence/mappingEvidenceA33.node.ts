/** Validate retained native entry -> pin -> successful exit -> VMA sequence.
 * This is a receipt validator, not a native observer or runtime closure proof.
 * Descriptor/VMA identity mismatches are retained explicitly, never waived. */
import {insist} from './model.ts';
import {RuntimeObserverBudget} from './runtimeObserverBudget.node.ts';
type Event33=Record<string,unknown>;
type DescriptorBinding35={generation:number;origin:string;cloexec:boolean|null;uncertain?:boolean};
export type MappingDescriptor35=Readonly<{actor:number;table:number|null;fd:number;
  generation:number|null;origin:string|null;uncertain:boolean}>;
type Mapping33={entry:Event33;exit?:Event33;vma?:Event33;descriptorLineage?:MappingDescriptor35};
type Segment34={id:number;mmspace:number;start:bigint;end:bigint;fileOffset:bigint;
  fdtable:number|null;epoch:number|null;inheritedFromMM?:number;requestedProtection:number|null;
  sharingMode:'private'|'shared';cowPages:'UNKNOWN';backingDev:string;backingInode:number;backingSHA256:unknown;
  descriptorLineage:MappingDescriptor35};
const uint=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
const positive=(n:unknown)=>uint(n)&&Number(n)>0;
export class MappingEvidence33{
  #budget:RuntimeObserverBudget;
  constructor(limits?:ConstructorParameters<typeof RuntimeObserverBudget>[0],parent?:RuntimeObserverBudget){
    this.#budget=RuntimeObserverBudget.scope(parent,limits);
    this.pins=new Map();this.mappings=new Map();this.unresolved=new Set();
    this.segments=[];this.lifetimeEvents=[];this.active35=new Map();
    this.actorMM=new Map();this.invalidations35=[];
  }
  private pins:Map<number,Event33>;
  private mappings:Map<number,Mapping33>;
  private unresolved:Set<string>;
  private segments:Segment34[];
  private lifetimeEvents:Event33[];
  private lastExit34:number|null=null;
  private active35:Map<number,number>;
  private actorMM:Map<number,number>;
  private invalidations35:Event33[];
  private retainedSegments35=0;
  private segmentLimit35(){return 100000-this.retainedSegments35;}
  private slice35(s:Segment34,start:bigint,end:bigint):Segment34{
    return {...s,start,end,fileOffset:s.fileOffset+start-s.start};
  }
  private normalize35(){
    this.segments.sort((a,b)=>a.mmspace-b.mmspace||(a.start<b.start?-1:a.start>b.start?1:0));
    const out:Segment34[]=[];
    for(const s of this.segments){
      const p=out.at(-1);
      insist(!p||p.mmspace!==s.mmspace||p.end<=s.start,'A35_OVERLAPPING_TRUSTED_VMA');
      if(p&&p.id===s.id&&p.mmspace===s.mmspace&&p.end===s.start&&p.fdtable===s.fdtable&&
        p.epoch===s.epoch&&p.inheritedFromMM===s.inheritedFromMM&&p.requestedProtection===s.requestedProtection&&p.fileOffset+p.end-p.start===s.fileOffset)p.end=s.end;
       else {insist(out.length<this.segmentLimit35(),'A34_LIVE_MAPPING_SEGMENT_BOUND');out.push({...s});}
    }
    insist(out.length<=100000,'A34_LIVE_MAPPING_SEGMENT_BOUND');this.segments=out;
  }
  private invalidate35(mm:unknown,reason:string){
    this.unresolved.add(reason);
    if(!positive(mm))return;
     // Move exact ownership into the EXISTING invalidation history. Dropping
     // trusted status must not erase inherited origins/backing/FD generations.
     const retained=this.segments.filter(s=>s.mmspace===mm);
     insist(retained.length<=100000-this.retainedSegments35,'A34_RETAINED_MAPPING_SEGMENT_BOUND');
     this.invalidations35.push({mmspace:mm,reason,retainedSegments:retained,
       removedFromTrustedLedgerNotPhysicallyReleased:true});
     this.retainedSegments35+=retained.length;
    this.segments=this.segments.filter(s=>s.mmspace!==mm);
  }
  private remap35(entry:Event33,result:number,id:number){
    const a=entry.args as number[],mm=Number(entry.mmspace),flags=a[3];
    if(!positive(a[2])){
      this.invalidate35(mm,`MREMAP_RESULT_AND_SOURCE_LIFETIME_UNPROVED:${id}`);return;
    }
    if(!uint(flags)||flags>7||!positive(a[1])||(flags&4)){
      this.invalidate35(mm,`MREMAP_DUPLICATE_OR_DONTUNMAP_UNPROVED:${id}`);return;
    }
    const old=this.range34(a[0],a[1]),dest=this.range34(result,a[2]);
    insist((flags&1)!==0||dest.start===old.start,'A35_MREMAP_MOVE_WITHOUT_MAYMOVE');
    if(flags&2)insist((flags&1)!==0&&uint(a[4])&&BigInt(a[4])===dest.start,'A35_MREMAP_FIXED_DESTINATION');
    insist(dest.start===old.start||dest.end<=old.start||dest.start>=old.end,'A35_MREMAP_OVERLAP');
    const pieces=this.segments.filter(s=>s.mmspace===mm&&s.start<old.end&&s.end>old.start)
      .map(s=>this.slice35(s,s.start<old.start?old.start:s.start,s.end>old.end?old.end:s.end));
    if(!pieces.length||pieces[0].start!==old.start||pieces.at(-1)!.end!==old.end||
      pieces.some((s,i)=>s.id!==pieces[0].id||s.requestedProtection!==pieces[0].requestedProtection||
        (i>0&&(pieces[i-1].end!==s.start||pieces[i-1].fileOffset+pieces[i-1].end-pieces[i-1].start!==s.fileOffset)))){
      this.invalidate35(mm,`MREMAP_SOURCE_COVERAGE_UNPROVED:${id}`);return;
    }
    const moved:Segment34[]=[];
    for(const s of pieces){
      const start=dest.start+s.start-old.start;if(start>=dest.end)break;
      const end=dest.start+s.end-old.start;
      moved.push({...s,start,end:end>dest.end?dest.end:end});
    }
    if(dest.end-dest.start>old.end-old.start){
      const tail=pieces.at(-1)!,start=dest.start+old.end-old.start;
      insist(moved.length<100000,'A34_LIVE_MAPPING_SEGMENT_BOUND');
      moved.push({...tail,start,end:dest.end,fileOffset:tail.fileOffset+tail.end-tail.start});
    }
    this.affect34(mm,old.start,old.end,true,null,id);
    if(flags&2)this.affect34(mm,dest.start,dest.end,true,null,id);
    else if(this.segments.some(s=>s.mmspace===mm&&s.start<dest.end&&s.end>dest.start)){
      this.invalidate35(mm,`MREMAP_DESTINATION_EVENT_LOSS:${id}`);return;
    }
    insist(moved.length<=this.segmentLimit35()-this.segments.length,'A34_LIVE_MAPPING_SEGMENT_BOUND');
    this.segments.push(...moved);this.normalize35();
    this.lifetimeEvents.push({id,operation:'mremap-move-resize',oldStart:old.start.toString(),oldEnd:old.end.toString(),
      newStart:dest.start.toString(),newEnd:dest.end.toString(),sourceIds:pieces.map(s=>s.id),
      physicalBackingReleased:false,postVmaRevalidated:false});
    this.unresolved.add(`POST_MREMAP_VMA_REVALIDATION:${id}`);
  }
  private range34(start:unknown,length:unknown){
    insist(uint(start)&&positive(length),'A34_MAPPING_RANGE');
    const a=BigInt(start as number),bytes=(BigInt(length as number)+4095n)&~4095n;
    insist(a%4096n===0n&&a+bytes<=0xffffffffffffffffn,'A34_MAPPING_ALIGNMENT_OR_OVERFLOW');
    return {start:a,end:a+bytes};
  }
  private affect34(mmspace:number,start:bigint,end:bigint,remove:boolean,protection:number|null,id:number){
    const next:Segment34[]=[];
    for(const segment of this.segments){
      if(segment.mmspace!==mmspace||segment.end<=start||segment.start>=end){
        insist(next.length<this.segmentLimit35(),'A34_LIVE_MAPPING_SEGMENT_BOUND');next.push(segment);continue;
      }
      const pieces=(segment.start<start?1:0)+(!remove?1:0)+(segment.end>end?1:0);
      insist(pieces<=this.segmentLimit35()-next.length,'A34_LIVE_MAPPING_SEGMENT_BOUND');
      if(segment.start<start)next.push(this.slice35(segment,segment.start,start));
      if(!remove)next.push({...this.slice35(segment,segment.start>start?segment.start:start,
        segment.end<end?segment.end:end),requestedProtection:protection});
      if(segment.end>end)next.push(this.slice35(segment,end,segment.end));
    }
    insist(next.length<=100000,'A34_LIVE_MAPPING_SEGMENT_BOUND');
    this.segments=next;
    this.normalize35();
    this.lifetimeEvents.push({id,mmspace,start:start.toString(),end:end.toString(),
      operation:remove?'successful-unmap-or-fixed-replacement':'successful-protection-request',
      actualPermissionsRevalidated:false});
  }
  observe(e:Event33,descriptor?:MappingDescriptor35){
    // Charge/clone the descriptor through the SAME callback-free budget
    // before reading or retaining it. Do not nest apply() transitions.
    const captured=descriptor===undefined?undefined:
      this.#budget.capture(descriptor) as MappingDescriptor35;
    this.#budget.apply(e,owned=>this.#observeOwned(owned,captured));
  }
  close(){this.#budget.close();}
  #observeOwned(e:Event33,descriptor?:MappingDescriptor35){
     if((e.event==='initial-resource-lineage'||e.event==='exec-resource-lineage')&&
       positive(e.tid)&&positive(e.mmspace)){
       const actor=Number(e.tid),old=this.actorMM.get(actor),next=Number(e.mmspace);
       this.actorMM.set(actor,next);
       if(e.event==='exec-resource-lineage'&&old!==undefined&&old!==next){
         this.lifetimeEvents.push({operation:'exec-address-space-replaced',actor,
           parentMM:old,mmspace:next,physicalBackingReleased:false});
         let shared=false;for(const mm of this.actorMM.values())if(mm===old)shared=true;
         if(!shared)this.invalidate35(old,`EXEC_OLD_MM_RECLAMATION_UNPROVED:${actor}:${old}`);
       }
     }
    if(e.event==='exec-tid-transition'){
      const mm=this.actorMM.get(Number(e.formerTid));
      this.lifetimeEvents.push({operation:'exec-actor-identity-transition',
        actor:e.formerTid,nextActor:e.tid,mmspace:mm??null,physicalBackingReleased:false});
      const pending=this.active35.get(Number(e.formerTid));
      if(pending!==undefined&&!this.mappings.get(pending)?.exit)
        this.invalidate35(mm,`EXEC_IDENTITY_WITH_MAPPING_OPERATION:${pending}`);
      this.actorMM.delete(Number(e.formerTid));if(mm)this.actorMM.set(Number(e.tid),mm);
    }
    if(e.event==='task-exit'||e.event==='exec-leader-identity-retired'){
      const tid=Number(e.tid),pending=this.active35.get(tid);
      this.lifetimeEvents.push({operation:'actor-exit-custody-retained',actor:tid,
        mmspace:this.actorMM.get(tid)??null,pending:pending??null,physicalBackingReleased:false});
      if(pending!==undefined&&!this.mappings.get(pending)?.exit)
        this.invalidate35(this.mappings.get(pending)?.entry.mmspace,`ACTOR_EXIT_WITH_MAPPING_OPERATION:${pending}`);
      this.active35.delete(tid);this.actorMM.delete(tid);
      // Task exit alone cannot release shared mm users or private COW backing.
    }
    if(e.event==='mmspace-lineage'){
      insist(positive(e.mmspace)&&positive(e.parentMM)&&uint(e.flags),'A35_MM_LINEAGE');
      const child=Number(e.mmspace),parent=Number(e.parentMM);
      if(Number(e.flags)&0x100)insist(child===parent,'A35_SHARED_MM_IDENTITY');
      else{
         let reused=false;
         for(const mm of this.actorMM.values())if(mm===child)reused=true;
         for(const old of this.mappings.values())if(old.entry.mmspace===child)reused=true;
         insist(child!==parent&&!reused&&!this.segments.some(s=>s.mmspace===child)&&
           !this.invalidations35.some(s=>s.mmspace===child),'A35_COPIED_MM_IDENTITY');
        let inherited=0;for(const s of this.segments)if(s.mmspace===parent)inherited++;
        insist(inherited<=this.segmentLimit35()-this.segments.length,'A34_LIVE_MAPPING_SEGMENT_BOUND');
        this.segments.push(...this.segments.filter(s=>s.mmspace===parent)
          .map(s=>({...s,mmspace:child,inheritedFromMM:parent})));
        // Untrusted retained parent ranges are inherited too. Their absence
        // from the trusted VMA projection cannot turn a child MM into empty
        // or release its COW/backing ownership.
        let uncertainCount=0;
        for(const e of this.invalidations35)if(e.mmspace===parent)
          uncertainCount+=(e.retainedSegments as Segment34[]).length;
        if(uncertainCount){
          insist(uncertainCount<=this.segmentLimit35()-this.segments.length,'A34_RETAINED_MAPPING_SEGMENT_BOUND');
          const inheritedUnknown=this.invalidations35.filter(e=>e.mmspace===parent)
            .flatMap(e=>(e.retainedSegments as Segment34[]).map(s=>({...s,mmspace:child,inheritedFromMM:parent})));
          this.invalidations35.push({mmspace:child,reason:`FORK_INHERITS_UNCERTAIN_MM:${parent}`,
            retainedSegments:inheritedUnknown,removedFromTrustedLedgerNotPhysicallyReleased:true});
          this.retainedSegments35+=inheritedUnknown.length;
          this.unresolved.add(`FORK_INHERITS_UNCERTAIN_MM:${parent}:${child}`);
        }
        this.normalize35();
      }
       if(positive(e.child))this.actorMM.set(Number(e.child),child);
    }
    const id=Number(e.id);
    if(e.event==='mapping-abandoned'){
      this.invalidate35(this.mappings.get(id)?.entry.mmspace,`MAPPING_ABANDONED:${id}`);
    }
     if(e.event==='kernel-pin'){
       insist(positive(e.id),'A33_KERNEL_PIN_ID');
       if(this.pins.has(id)){
         // Never rewrite an established mapping's backing through a later
         // pin with the same operation ID. Keep BOTH observations.
         this.lifetimeEvents.push({operation:'conflicting-kernel-pin-retained',id,
           conflictingPin:e,physicalBackingReleased:false});
         this.invalidate35(this.mappings.get(id)?.entry.mmspace,`DUPLICATE_KERNEL_PIN:${id}`);
       }else this.pins.set(id,e);
     }
    if(e.event==='memory-entry'){
      this.lastExit34=null;
      const prior=this.active35.get(Number(e.tid));
      if(prior!==undefined&&!this.mappings.get(prior)?.exit)
        this.invalidate35(this.mappings.get(prior)?.entry.mmspace,`MAPPING_ENTRY_WITHOUT_EXIT:${prior}`);
      insist(positive(e.id)&&positive(e.tid)&&positive(e.tgid)&&positive(e.scope)&&
        positive(e.syscall)&&Array.isArray(e.args)&&e.args.length===6,'A33_MAPPING_ENTRY');
      insist(!this.mappings.has(id),'A33_DUPLICATE_MAPPING_ENTRY');
      const args=e.args as unknown[];
      if(e.syscall===9){
         // Entry is observation, not successful mapping admission. A zero
         // length, bad FD/offset or absent pin can be a real FAILED syscall;
         // retain its exact entry/exit instead of losing it before outcome.
         insist(args.every(a=>typeof a==='number'&&Number.isSafeInteger(a)),'A33_MMAP_ARGUMENTS');
      }
      let lineage:MappingDescriptor35|undefined;
      if(e.syscall===9&&(BigInt(Number(args[3]))&32n)===0n){
        if(descriptor&&descriptor.actor===e.tid&&descriptor.table===e.fdtable&&
          descriptor.fd===args[4]&&positive(descriptor.generation)&&
          typeof descriptor.origin==='string'&&descriptor.origin.length>0&&
          descriptor.uncertain===false){
          lineage=Object.freeze(descriptor);
        }else this.unresolved.add(`MAPPING_OWNED_DESCRIPTOR_GENERATION_UNPROVED:${id}`);
      }
      this.mappings.set(id,{entry:e,descriptorLineage:lineage});
      this.active35.set(Number(e.tid),id);
    }
    if(e.event==='memory-exit'){
      const mapping=this.mappings.get(id);
      insist(mapping&&!mapping.exit&&mapping.entry.tid===e.tid&&typeof e.failed==='boolean'&&
        typeof e.result==='number'&&Number.isSafeInteger(e.result),'A33_MAPPING_EXIT');
      insist(e.failed===true||Number(e.result)>=0,'A33_SUCCESSFUL_MAPPING_RESULT');
      mapping.exit=e;
      this.lastExit34=id;
      if(e.failed===true&&(mapping.entry.syscall===11||mapping.entry.syscall===25)){
        this.lifetimeEvents.push({id,mmspace:mapping.entry.mmspace,
          operation:'failed-unmap-or-remap-retained',result:e.result,physicalBackingReleased:false});
        this.unresolved.add(`MAPPING_FAILED_RETIREMENT_RETAINED:${id}`);
      }
      if(e.failed===false){
        const args=mapping.entry.args as number[],mm=mapping.entry.mmspace,nr=mapping.entry.syscall;
        if(!positive(mm))this.unresolved.add(`MAPPING_MMSPACE_UNBOUND:${id}`);
        else if(nr===11||nr===10||nr===329){
          const range=this.range34(args[0],args[1]);
          if(nr!==11)insist(uint(args[2]),'A34_PROTECTION_ARGUMENT');
          this.affect34(Number(mm),range.start,range.end,nr===11,nr===11?null:args[2],id);
          if(nr!==11)this.unresolved.add(`POST_PROTECTION_VMA_REVALIDATION:${id}`);
        }else if(nr===9&&(BigInt(args[3])&32n)!==0n){
          if((BigInt(args[3])&16n)!==0n){
            const range=this.range34(e.result,args[1]);
            this.affect34(Number(mm),range.start,range.end,true,null,id);
          }
          this.unresolved.add(`ANONYMOUS_MAPPING_ALLOCATION_LIFETIME_UNPROVED:${id}`);
        }else if(nr===28||nr===26){
          // Successful madvise/msync does not establish COW, persistence or
          // physical release. Retire trusted associations until post-images
          // and descriptor/mount identity have been revalidated.
          this.invalidate35(mm,`MAPPING_ADVICE_OR_SYNC_POST_STATE_UNPROVED:${id}`);
        }else if(nr===25){
          // mremap DONTUNMAP, shared mappings and kernel VMA splitting require
          // exact post-event images. Never manufacture a release from result.
          this.remap35(mapping.entry,Number(e.result),id);
        }
      }
    }
    if(e.event==='causal-vma'){
      const mapping=this.mappings.get(id),pin=this.pins.get(id);
      insist(mapping&&pin&&mapping.exit?.failed===false&&!mapping.vma&&mapping.entry.syscall===9&&this.lastExit34===id,
        'A33_VMA_WITHOUT_SUCCESSFUL_MAPPING');
      const args=mapping.entry.args as number[];
       insist(positive(args[1])&&uint(args[2])&&uint(args[3])&&uint(args[4])&&uint(args[5])&&
         pin.tid===mapping.entry.tid&&pin.tgid===mapping.entry.tgid&&
         pin.scope===mapping.entry.scope&&pin.fd===args[4],'A33_MAPPING_DESCRIPTOR_BINDING');
      insist(uint(e.address)&&positive(e.start)&&positive(e.end)&&uint(e.offset)&&
        e.address===mapping.exit.result&&Number(e.start)<=Number(e.address)&&
        typeof e.permissions==='string'&&/^[r-][w-][x-][ps]$/.test(e.permissions)&&
        typeof e.dev==='string'&&/^[a-f0-9]+:[a-f0-9]+$/i.test(e.dev)&&positive(e.inode),
        'A33_VMA_IDENTITY');
      const address=BigInt(e.address as number),start=BigInt(e.start as number),end=BigInt(e.end as number);
      const length=BigInt(args[1]),rounded=(length+4095n)&~4095n;
      insist(end>=address+rounded&&BigInt(e.offset as number)+address-start===BigInt(args[5]),
        'A33_VMA_RANGE_OR_OFFSET');
      // Permissions cannot be replaced by a pathname or equal-byte digest.
      // PROT_NONE means no rwx; Linux may add READ to WRITE on this architecture,
      // so an exact permissions relationship remains an explicit open proof.
      mapping.vma=e;
      const mm=mapping.entry.mmspace;
      if(pin.dev!==e.dev||pin.inode!==e.inode){
        this.invalidate35(mm,`DESCRIPTOR_VMA_IDENTITY_TRANSLATION_UNPROVED:${id}:${String(pin.dev)}:${String(pin.inode)}:${e.dev}:${String(e.inode)}`);
        return; // keep evidence, never copy mismatched backing into trusted MM lineage
      }
      if(!mapping.descriptorLineage){
        this.invalidate35(mm,`MAPPING_OWNED_DESCRIPTOR_GENERATION_UNPROVED:${id}`);
        return; /* Kernel backing agreement alone cannot manufacture FD lineage. */
      }
      if((BigInt(args[3])&0x40100n)!==0n){
        this.unresolved.add(`GROWSDOWN_OR_HUGEPAGE_LIFETIME_UNPROVED:${id}`);
      }else if(positive(mm)){
        const mapped=this.range34(e.address,args[1]);
        if((BigInt(args[3])&16n)!==0n)this.affect34(Number(mm),mapped.start,mapped.end,true,null,id);
        insist(this.segments.length<this.segmentLimit35(),'A34_LIVE_MAPPING_SEGMENT_BOUND');
        this.segments.push({id,mmspace:Number(mm),...mapped,fileOffset:BigInt(args[5]),
          fdtable:positive(mapping.entry.fdtable)?Number(mapping.entry.fdtable):null,
          epoch:uint(mapping.entry.epoch)?Number(mapping.entry.epoch):null,requestedProtection:args[2],
          sharingMode:(args[3]&2)?'private':'shared',cowPages:'UNKNOWN',backingDev:String(pin.dev),
          backingInode:Number(pin.inode),backingSHA256:pin.sha256,
          descriptorLineage:mapping.descriptorLineage});
        this.normalize35();
        insist(this.segments.length<=100000,'A34_LIVE_MAPPING_SEGMENT_BOUND');
      }else this.unresolved.add(`MAPPING_MMSPACE_UNBOUND:${id}`);
      this.unresolved.add(`VMA_PROTECTION_COW_AND_LIFETIME_UNPROVED:${id}`);
    }
  }
  finish(){
    return this.#budget.snapshot(()=>this.#finishSnapshot());
  }
  #finishSnapshot(){
    for(const [id,mapping]of this.mappings){
      if(!mapping.exit)this.unresolved.add(`MAPPING_WITHOUT_EXIT:${id}`);
      const args=mapping.entry.args as number[];
      if(mapping.entry.syscall===9&&(BigInt(args[3])&32n)===0n&&mapping.exit?.failed===false&&!mapping.vma)
        this.unresolved.add(`SUCCESSFUL_FILE_MAPPING_WITHOUT_VMA:${id}`);
    }
    return {relationships:[...this.mappings].map(([id,m])=>({id,entry:m.entry,exit:m.exit??null,vma:m.vma??null,
      descriptorLineage:m.descriptorLineage??null,
      descriptor:this.pins.get(id)??null})),unresolved:[...this.unresolved],
      mappingLifetimes:{trackedDomain:'file-backed mappings with causal snapshots, not all anonymous allocations',
        live:this.segments.map(s=>({...s,start:s.start.toString(),end:s.end.toString(),fileOffset:s.fileOffset.toString()})),
        actorOwnership:[...this.actorMM].map(([actor,mmspace])=>({actor,mmspace})),
        actorExitProvesPhysicalRelease:false,
        events:this.lifetimeEvents.slice(),invalidations:this.invalidations35.map(e=>({...e,
          retainedSegments:(e.retainedSegments as Segment34[]).map(s=>({...s,
            start:s.start.toString(),end:s.end.toString(),fileOffset:s.fileOffset.toString()}))})),
        retainedUncertainSegments:this.retainedSegments35,complete:false},
      observerAccounting:this.#budget.accounting(),runtimeClosureComplete:false as const};
  }
}

/** Consumes actual native syscall receipts, not a replacement syscall tracer.
 * Initial/inherited descriptors, SCM sender/OFD and unknown lineage stay open. */
export class DescriptorEvidence35{
  #budget:RuntimeObserverBudget;
  constructor(limits?:ConstructorParameters<typeof RuntimeObserverBudget>[0],parent?:RuntimeObserverBudget){
    this.#budget=RuntimeObserverBudget.scope(parent,limits);
    this.pending=new Map();this.tables=new Map();this.generations=new Map();
    this.actorTables=new Map();this.splitEffects=new Map();this.#mappingBindings=new Map();
    this.uncertainOperations=[];
    this.unresolved=new Set(['INITIAL_INHERITED_FD_INVENTORY_UNPROVED','SCM_RIGHTS_OFD_TRANSFER_UNPROVED']);
  }
  private pending:Map<number,Event33>;
  private tables:Map<number,Map<number,DescriptorBinding35>>;
  private generations:Map<string,number>;
  private actorTables:Map<number,number>;
  private splitEffects:Map<number,{first:number;last:number;cloexec:boolean}>;
  // Already captured/budgeted event objects, allocated after scope admission.
  // Preserve superseded actor/table/operation identity, not a second registry.
  private uncertainOperations:Event33[];
  #mappingBindings:Map<number,MappingDescriptor35>;
  /** Immutable syscall-entry ownership from the existing descriptor table.
   * Borrowed observation only; no OFD/kernel/all-holder capability. */
  mappingBinding(id:number):MappingDescriptor35|undefined{
    return this.#mappingBindings.get(id);
  }
  private unresolved:Set<string>;
  private table(id:number){let t=this.tables.get(id);if(!t){t=new Map();this.tables.set(id,t);}return t;}
  private put(table:number,fd:number,origin:string,cloexec:boolean|null,uncertain=false){
    insist(uint(fd),'A35_DESCRIPTOR_RESULT');
    const key=`${table}:${fd}`,generation=(this.generations.get(key)??0)+1;
    // This is a logical receipt-history cap, NOT a kernel/allocator budget.
    // Refuse a new key before creating its table, binding or generation entry.
    insist(this.generations.has(key)||this.generations.size<100000,'A35_DESCRIPTOR_LEDGER_BOUND');
    insist(Number.isSafeInteger(generation),'A35_DESCRIPTOR_GENERATION_BOUND');
    this.generations.set(key,generation);this.table(table).set(fd,{generation,origin,cloexec,uncertain});
  }
  observe(e:Event33){
    this.#budget.apply(e,owned=>this.#observeOwned(owned));
  }
  close(){this.#budget.close();}
  #observeOwned(e:Event33){
    if(e.event==='memory-entry'&&e.syscall===9&&Array.isArray(e.args)&&
      uint(e.args[4])&&uint(e.args[3])&&!(Number(e.args[3])&32)){
      insist(positive(e.id)&&positive(e.tid)&&!this.#mappingBindings.has(Number(e.id)),
        'A35_MAPPING_DESCRIPTOR_SEQUENCE');
      const table=this.actorTables.get(Number(e.tid)),fd=Number(e.args[4]);
      const binding=table===undefined?undefined:this.tables.get(table)?.get(fd);
      const uncertain=!binding||binding.uncertain===true||e.fdtable!==table;
      if(uncertain)this.unresolved.add(`MAPPING_DESCRIPTOR_LINEAGE_UNPROVED:${e.id}`);
      this.#mappingBindings.set(Number(e.id),Object.freeze({actor:Number(e.tid),
        table:table??null,fd,generation:binding?.generation??null,
        origin:binding?.origin??null,uncertain}));
    }
    if(e.event==='initial-resource-lineage'){
      if(positive(e.tid)&&positive(e.fdtable))this.actorTables.set(Number(e.tid),Number(e.fdtable));
    }else if(e.event==='mmspace-lineage'||e.event==='fd-table-split'){
      if(e.event==='mmspace-lineage'&&!uint(e.flags)){this.unresolved.add('FD_CLONE_FLAGS_UNBOUND');return;}
      const child=e.event==='mmspace-lineage'?Number(e.fdtable):Number(e.table);
      const parent=e.event==='mmspace-lineage'?Number(e.parentTable):this.actorTables.get(Number(e.tid));
      if(!positive(child)||typeof parent!=='number'||!positive(parent)){this.unresolved.add('FD_TABLE_LINEAGE_UNBOUND');return;}
      const shared=e.event==='mmspace-lineage'&&uint(e.flags)&&!!(Number(e.flags)&0x400);
      if(shared)insist(child===parent,'A35_SHARED_FD_TABLE_IDENTITY');
      else{
        insist(child!==parent,'A35_COPIED_FD_TABLE_IDENTITY');
        insist(!this.tables.has(child),'A35_REUSED_FD_TABLE_IDENTITY');
        insist(this.generations.size+this.table(parent).size<=100000,'A35_DESCRIPTOR_LEDGER_BOUND');
        const copy=new Map([...this.table(parent)].map(([fd,binding])=>[fd,{...binding}] as const));
        this.tables.set(child,copy);
        for(const [fd,binding]of copy)this.generations.set(`${child}:${fd}`,binding.generation);
        const effect=this.splitEffects.get(Number(e.tid));
        if(effect){
          for(const fd of copy.keys())if(fd>=effect.first&&fd<=effect.last){
            if(effect.cloexec)copy.set(fd,{...copy.get(fd)!,cloexec:true});else copy.delete(fd);
          }
          this.splitEffects.delete(Number(e.tid));
        }
      }
      this.actorTables.set(Number(e.event==='mmspace-lineage'?e.child:e.tid),child);
    }else if(e.event==='exec-tid-transition'){
      insist(positive(e.formerTid)&&positive(e.tid),'A35_EXEC_ACTOR_IDENTITY');
      const table=this.actorTables.get(Number(e.formerTid));
      this.actorTables.delete(Number(e.formerTid));
      if(table)this.actorTables.set(Number(e.tid),table);
      if(this.pending.has(Number(e.formerTid)))
        this.unresolved.add(`EXEC_WITH_PENDING_DESCRIPTOR_OPERATION:${e.formerTid}`);
    }else if(e.event==='task-exit'||e.event==='exec-leader-identity-retired'){
      this.uncertainOperations.push({...e,retiredDescriptorTable:this.actorTables.get(Number(e.tid))??null,
        physicalDescriptorReleaseProved:false});
      this.actorTables.delete(Number(e.tid));
      if(this.pending.has(Number(e.tid)))this.unresolved.add(`ACTOR_EXIT_WITH_DESCRIPTOR_OPERATION:${e.tid}`);
    }
    if(e.event==='syscall-entry'){
      if(!positive(e.tid)||!positive(e.fdtable)||!uint(e.epoch)||!positive(e.operation35))return;
      const tid=Number(e.tid),old=this.pending.get(tid);
      if(old){
        this.unresolved.add(`FD_MISSING_EXIT:${old.operation35}`);
        this.uncertainOperations.push(old);
        const retained=this.tables.get(Number(old.fdtable));
        if(retained)for(const [fd,binding]of retained)
          retained.set(fd,{...binding,uncertain:true});
      }
      this.pending.set(tid,e);
      this.actorTables.set(tid,Number(e.fdtable));
    }else if(e.event==='syscall-exit'){
      const tid=Number(e.tid),entry=this.pending.get(tid);
      if(!entry||entry.operation35!==e.operation35||entry.nr!==e.nr||entry.epoch!==e.epoch){
        this.unresolved.add(`FD_UNCORRELATED_EXIT:${String(e.operation35)}`);return;
      }
      this.pending.delete(tid);
      insist(typeof e.result==='number'&&Number.isSafeInteger(e.result),'A35_FD_RESULT');
      if(e.result<0){
        // Linux close errors can consume the FD. Retain its obligation but
        // never use that binding as an authoritative donor after uncertainty.
        if(entry.nr===3||entry.nr===436){
          const args=entry.args as number[],table=this.tables.get(Number(entry.fdtable));
          if(table)for(const [fd,b]of table)if(entry.nr===3?fd===args[0]:fd>=args[0]&&fd<=args[1])
            table.set(fd,{...b,uncertain:true});
          this.unresolved.add(`DESCRIPTOR_CLOSE_EFFECT_UNCERTAIN:${entry.operation35}`);
        }
        return;
      }
      const nr=Number(entry.nr),a=entry.args as number[],result=e.result,table=Number(entry.fdtable),t=this.table(table);
      if(nr===3)t.delete(a[0]);
      else if(nr===436){
        if(a[2]&2){
          this.splitEffects.set(tid,{first:a[0],last:a[1],cloexec:!!(a[2]&4)});return;
        }
        for(const fd of t.keys())if(fd>=a[0]&&fd<=a[1]){
          if(a[2]&4)t.set(fd,{...t.get(fd)!,cloexec:true});else t.delete(fd);
        }
      }else if(nr===32||nr===33||nr===292||nr===72&&(a[1]===0||a[1]===1030)){
        if(nr===33&&a[0]===result)return;
        const donor=t.get(a[0]);
        if(!donor)this.unresolved.add(`DUP_DONOR_IDENTITY_UNPROVED:${table}:${a[0]}`);
        this.put(table,result,donor?.origin??'UNKNOWN_DUP_DONOR',
          nr===292?!!(a[2]&0x80000):nr===72&&a[1]===1030,!donor||donor.uncertain===true);
      }else if(nr===72&&a[1]===2){
        const item=t.get(a[0]);if(item)t.set(a[0],{...item,cloexec:!!(a[2]&1)});
        else this.unresolved.add('F_SETFD_UNKNOWN_DESCRIPTOR');
      }else if([2,85,257,437,41,43,288,319,434,438,283,284,290,291,294,323].includes(nr)){
        const flags=nr===2?a[1]:nr===257?a[2]:nr===85?0:nr===319?(a[1]&1?0x80000:0):null;
        this.put(table,result,`syscall:${nr}:epoch:${entry.epoch}:operation:${entry.operation35}`,
          flags===null?null:!!(flags&0x80000));
        if(nr===437||nr===438)this.unresolved.add(`FD_POINTER_OR_PIDFD_PROVENANCE_UNPROVED:${entry.operation35}`);
      }
    }else if(e.event==='exec-resource-lineage'){
      insist(positive(e.fdtable)&&positive(e.oldTable)&&positive(e.tid)&&
        !this.tables.has(Number(e.fdtable)),'A35_EXEC_FD_TABLE_IDENTITY');
      const old=this.tables.get(Number(e.oldTable));
      let retained=0;if(old)for(const binding of old.values())if(binding.cloexec===false)retained++;
      insist(retained<=100000-this.generations.size,'A35_DESCRIPTOR_LEDGER_BOUND');
      const next=new Map<number,DescriptorBinding35>();
      if(old)for(const [fd,binding]of old){
        if(binding.cloexec===false)next.set(fd,{...binding});
        else if(binding.cloexec===null)this.unresolved.add(`EXEC_CLOEXEC_UNKNOWN:${e.oldTable}:${fd}`);
      }
      this.tables.set(Number(e.fdtable),next);
      for(const [fd,binding]of next)this.generations.set(`${e.fdtable}:${fd}`,binding.generation);
      this.actorTables.set(Number(e.tid),Number(e.fdtable));
      const pending=this.pending.get(Number(e.tid));
      if(pending){
        this.uncertainOperations.push(pending);
        this.unresolved.add(`EXEC_WITH_PENDING_DESCRIPTOR_OPERATION:${pending.operation35}`);
        this.pending.delete(Number(e.tid));
      }
    }else if(e.event==='scm-rights-observed'){
      if(positive(e.fdtable)&&uint(e.fd))this.put(Number(e.fdtable),Number(e.fd),'SCM_RIGHTS_UNBOUND_SENDER',null,true);
      this.unresolved.add('SCM_RIGHTS_REQUIRES_FRESH_OFD_PIN');
    }
  }
  finish(){
    return this.#budget.snapshot(()=>this.#finishSnapshot());
  }
  #finishSnapshot(){
    for(const e of this.pending.values())this.unresolved.add(`FD_PENDING_OPERATION:${e.operation35}`);
    for(const tid of this.splitEffects.keys())this.unresolved.add(`FD_SPLIT_EFFECT_PENDING:${tid}`);
    const aliases=new Map<string,{origin:string;uncertain:boolean;bindings:{table:number;fd:number;generation:number}[]}>();
    for(const [table,fds]of this.tables)for(const [fd,binding]of fds){
      const key=binding.uncertain?`${table}:${fd}:${binding.generation}`:binding.origin;
      let group=aliases.get(key);
      if(!group){group={origin:binding.origin,uncertain:!!binding.uncertain,bindings:[]};aliases.set(key,group);}
      group.bindings.push({table,fd,generation:binding.generation});
    }
    return {tables:[...this.tables].map(([id,fds])=>({id,bindings:[...fds].map(([fd,binding])=>({fd,...binding}))})),
      actorOwnership:[...this.actorTables].map(([actor,table])=>({actor,table})),
      mappingDescriptorBindings:[...this.#mappingBindings].map(([mapping,binding])=>({mapping,...binding})),
      uncertainOperations:this.uncertainOperations.slice(),
      receiptDerivedAliases:[...aliases.values()],kernelOFDIdentityProved:false,
      unresolved:[...this.unresolved],observerAccounting:this.#budget.accounting(),
      descriptorClosureComplete:false,physicalResourcesReleased:false};
  }
}
