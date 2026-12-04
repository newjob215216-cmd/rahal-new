/** Reuses the retained native trace protocol ceilings (EVENTS/LOGMAX) and
 * existing bounded evidence codec. These are LOCAL logical ceilings, never
 * whole-engine allocation limits, provider authority or actor multiplicity. */
import {boundedReadinessEvidence24} from './readinessEvidenceA24.node.ts';
import {freezeData} from '../serialization.ts';
import {types} from 'node:util';
export const TRACE_OBSERVER_LIMITS=Object.freeze({events:100000,bytes:268435456,eventBytes:65535});
export class RuntimeObserverBudget {
  #events=0;
  #bytes=0;
  #snapshots=0;
  #revision=0;
  #cachedRevision=-1;
  #cached:unknown;
  #closed=false;
  #building=false;
  #limits:Readonly<{events:number;bytes:number;eventBytes:number}>;
  constructor(limits:Readonly<{events:number;bytes:number;eventBytes:number}>=TRACE_OBSERVER_LIMITS){
    if(!limits||types.isProxy(limits)||![Object.prototype,null].includes(Object.getPrototypeOf(limits)))
      throw Error('RUNTIME_OBSERVER_LIMITS');
    const descriptors=Object.getOwnPropertyDescriptors(limits);
    const keys=['events','bytes','eventBytes'] as const;
    if(Reflect.ownKeys(descriptors).length!==keys.length)throw Error('RUNTIME_OBSERVER_LIMITS');
    for(const key of keys){
      const d=descriptors[key];
      if(!d||!('value'in d)||typeof d.value!=='number'||!Number.isSafeInteger(d.value)||d.value<=0||
        d.value>TRACE_OBSERVER_LIMITS[key])
        throw Error('RUNTIME_OBSERVER_LIMITS');
    }
    this.#limits=Object.freeze({events:Number(descriptors.events!.value),
      bytes:Number(descriptors.bytes!.value),eventBytes:Number(descriptors.eventBytes!.value)});
  }
  capture(event:Record<string,unknown>):Record<string,unknown>{
    if(this.#building)throw Error('RUNTIME_OBSERVER_REENTRANCY');
    if(this.#closed||this.#events>=this.#limits.events)throw Error('RUNTIME_OBSERVER_EVENT_LIMIT');
    // Reuse the existing callback-free bounded encoder BEFORE retaining any
    // supplied object. Its 64KiB arena/parser/GC overhead is still UNKNOWN.
    const remaining=Math.min(this.#limits.eventBytes,this.#limits.bytes-this.#bytes);
    if(remaining<=0)throw Error('RUNTIME_OBSERVER_BYTE_LIMIT');
    let encoded:Buffer;
    try{encoded=boundedReadinessEvidence24(event,remaining);}
    catch(error){
      // Preserve the observer's maintained byte-limit contract while moving
      // detection before oversized arena allocation/retention. Other codec
      // errors (proxy/accessor/type/depth) keep their exact classification.
      if(error instanceof Error&&error.message==='A24_READY_BOUND')
        throw Error('RUNTIME_OBSERVER_BYTE_LIMIT',{cause:error});
      throw error;
    }
    if(encoded.length>this.#limits.eventBytes||encoded.length>this.#limits.bytes-this.#bytes)
      throw Error('RUNTIME_OBSERVER_BYTE_LIMIT');
    const owned=freezeData(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(encoded)));
    this.#events++;this.#bytes+=encoded.length;this.#revision++;
    this.#cached=undefined;this.#cachedRevision=-1;
    return owned;
  }
  snapshot<T>(build:()=>T):T{
    if(this.#building)throw Error('RUNTIME_OBSERVER_REENTRANCY');
    if(this.#closed)throw Error('RUNTIME_OBSERVER_CLOSED');
    if(this.#cachedRevision===this.#revision)return this.#cached as T;
    if(this.#snapshots>=this.#limits.events)throw Error('RUNTIME_OBSERVER_SNAPSHOT_LIMIT');
    // Count BEFORE arrays/objects are built; repeated finish at one revision
    // reuses one immutable graph. Old escaped revisions remain charged/unknown.
    this.#snapshots++;
    this.#building=true;
    try{
      const result=freezeData(build());
      if(this.#closed)throw Error('RUNTIME_OBSERVER_CLOSED_DURING_SNAPSHOT');
      this.#cached=result;this.#cachedRevision=this.#revision;
      return result;
    }finally{this.#building=false;}
  }
  close():void{
    // End this observer's authority to grow, not a GC/physical-release claim.
    this.#closed=true;
  }
  accounting(){
    return Object.freeze({events:this.#events,encodedBytes:this.#bytes,snapshots:this.#snapshots,
      closed:this.#closed,globalInstances:null,maximumPhysicalBytes:null,physicalReleaseProved:false});
  }
}
