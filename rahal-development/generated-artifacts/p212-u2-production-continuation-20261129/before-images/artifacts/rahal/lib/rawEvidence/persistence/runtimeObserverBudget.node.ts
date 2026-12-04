/** Reuses the retained native trace protocol ceilings (EVENTS/LOGMAX) and
 * existing bounded evidence codec. These are LOCAL logical ceilings, never
 * whole-engine allocation limits, provider authority or actor multiplicity. */
import {boundedReadinessEvidence24} from './readinessEvidenceA24.node.ts';
import {freezeData} from '../serialization.ts';
export const TRACE_OBSERVER_LIMITS=Object.freeze({events:100000,bytes:268435456,eventBytes:65535});
export class RuntimeObserverBudget {
  private events=0;
  private bytes=0;
  private snapshots=0;
  private revision=0;
  private cachedRevision=-1;
  private cached:unknown;
  private closed=false;
  private limits:typeof TRACE_OBSERVER_LIMITS;
  constructor(limits:Readonly<{events:number;bytes:number;eventBytes:number}>=TRACE_OBSERVER_LIMITS){
    for(const key of ['events','bytes','eventBytes'] as const)
      if(!Number.isSafeInteger(limits[key])||limits[key]<=0||limits[key]>TRACE_OBSERVER_LIMITS[key])
        throw Error('RUNTIME_OBSERVER_LIMITS');
    this.limits=Object.freeze({...limits}) as typeof TRACE_OBSERVER_LIMITS;
  }
  capture(event:Record<string,unknown>):Record<string,unknown>{
    if(this.closed||this.events>=this.limits.events)throw Error('RUNTIME_OBSERVER_EVENT_LIMIT');
    // Reuse the existing callback-free bounded encoder BEFORE retaining any
    // supplied object. Its 64KiB arena/parser/GC overhead is still UNKNOWN.
    const encoded=boundedReadinessEvidence24(event);
    if(encoded.length>this.limits.eventBytes||encoded.length>this.limits.bytes-this.bytes)
      throw Error('RUNTIME_OBSERVER_BYTE_LIMIT');
    const owned=freezeData(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(encoded)));
    this.events++;this.bytes+=encoded.length;this.revision++;
    this.cached=undefined;this.cachedRevision=-1;
    return owned;
  }
  snapshot<T>(build:()=>T):T{
    if(this.closed)throw Error('RUNTIME_OBSERVER_CLOSED');
    if(this.cachedRevision===this.revision)return this.cached as T;
    if(this.snapshots>=this.limits.events)throw Error('RUNTIME_OBSERVER_SNAPSHOT_LIMIT');
    // Count BEFORE arrays/objects are built; repeated finish at one revision
    // reuses one immutable graph. Old escaped revisions remain charged/unknown.
    this.snapshots++;
    const result=freezeData(build());this.cached=result;this.cachedRevision=this.revision;
    return result;
  }
  close():void{
    // End this observer's authority to grow, not a GC/physical-release claim.
    this.closed=true;
  }
  accounting(){
    return Object.freeze({events:this.events,encodedBytes:this.bytes,snapshots:this.snapshots,
      closed:this.closed,globalInstances:null,maximumPhysicalBytes:null,physicalReleaseProved:false});
  }
}
