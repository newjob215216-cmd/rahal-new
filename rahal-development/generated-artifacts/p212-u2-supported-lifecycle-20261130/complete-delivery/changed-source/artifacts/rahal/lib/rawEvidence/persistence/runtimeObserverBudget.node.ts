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
  #applying=false;
  #poisoned=false;
  #attempts=0;
  #children=0;
  #parent:RuntimeObserverBudget|undefined;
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
  /** Share logical ceilings across the actual projections of ONE trace.
   * Child caches remain independent. This is not another physical issuer. */
  static family(parent?:RuntimeObserverBudget):RuntimeObserverBudget{
    if(parent===undefined)return new RuntimeObserverBudget();
    if(!parent||typeof parent!=='object'||types.isProxy(parent)||!(#parent in parent)||parent.#parent)
      throw Error('RUNTIME_OBSERVER_PARENT');
    parent.#available();return parent;
  }
  /** Pre-effect allowance for real binary buffers/stream output, without
   * manufacturing a JSON event or a second physical memory authority. */
  perform<T>(bytes:number,work:()=>T):T{
    this.#available();const root=this.#parent??this;
    if(!Number.isSafeInteger(bytes)||bytes<0)throw Error('RUNTIME_OBSERVER_BYTES');
    if(this.#attempts>=this.#limits.events||root.#attempts>=root.#limits.events)
      throw Error('RUNTIME_OBSERVER_EVENT_LIMIT');
    this.#attempts++;if(root!==this)root.#attempts++;
    if(bytes>this.#limits.bytes-this.#bytes||bytes>root.#limits.bytes-root.#bytes)
      throw Error('RUNTIME_OBSERVER_BYTE_LIMIT');
    this.#events++;this.#bytes+=bytes;this.#revision++;
    if(root!==this){root.#events++;root.#bytes+=bytes;root.#revision++;}
    this.#cached=undefined;root.#cached=undefined;this.#cachedRevision=root.#cachedRevision=-1;
    root.#applying=true;
    try{
      const value=work();
      if(this.#closed||root.#closed)throw Error('RUNTIME_OBSERVER_CLOSED_DURING_WORK');
      if(this.#poisoned||root.#poisoned)throw Error('RUNTIME_OBSERVER_PARTIAL_TRANSITION');
      return value;
    }catch(error){this.poison();throw error;}
    finally{root.#applying=false;}
  }
  poison():void{this.#poisoned=true;(this.#parent??this).#poisoned=true;}
  static scope(parent:RuntimeObserverBudget|undefined,
    limits?:ConstructorParameters<typeof RuntimeObserverBudget>[0]):RuntimeObserverBudget{
    if(parent===undefined)return new RuntimeObserverBudget(limits);
    if(!parent||typeof parent!=='object'||types.isProxy(parent)||!(#parent in parent))
      throw Error('RUNTIME_OBSERVER_PARENT');
    return parent.#fork(limits);
  }
  fork(limits=this.#limits):RuntimeObserverBudget{
    return this.#fork(limits);
  }
  #fork(limits=this.#limits):RuntimeObserverBudget{
    this.#available();
    if(this.#parent||this.#children>=this.#limits.events)throw Error('RUNTIME_OBSERVER_CHILD_LIMIT');
    this.#children++; // failed construction is not physical reclamation
    const child=new RuntimeObserverBudget(limits);child.#parent=this;return child;
  }
  #available(){
    const root=this.#parent??this;
    if(this.#closed||root.#closed)throw Error('RUNTIME_OBSERVER_CLOSED');
    if(this.#poisoned||root.#poisoned)throw Error('RUNTIME_OBSERVER_PARTIAL_TRANSITION');
    if(this.#building||root.#building||root.#applying){
      // A callback must not swallow a rejected nested transition and then
      // publish the outer graph as an uninterrupted observation.
      this.#poisoned=true;root.#poisoned=true;
      throw Error('RUNTIME_OBSERVER_REENTRANCY');
    }
  }
  /** Charge before the real consumer grows its Maps/arrays/alias history.
   * A partial mutation cannot subsequently publish a trustworthy snapshot. */
  apply(event:Record<string,unknown>,consume:(owned:Record<string,unknown>)=>void):void{
    const owned=this.capture(event),root=this.#parent??this;
    root.#applying=true;
    try{
      consume(owned);
      if(this.#closed||root.#closed)throw Error('RUNTIME_OBSERVER_CLOSED_DURING_WORK');
      if(this.#poisoned||root.#poisoned)throw Error('RUNTIME_OBSERVER_PARTIAL_TRANSITION');
    }
    catch(error){this.#poisoned=true;root.#poisoned=true;throw error;}
    finally{root.#applying=false;}
  }
  capture(event:Record<string,unknown>):Record<string,unknown>{
    this.#available();
    const root=this.#parent??this;
    if(this.#attempts>=this.#limits.events||root.#attempts>=root.#limits.events)
      throw Error('RUNTIME_OBSERVER_EVENT_LIMIT');
    this.#attempts++;if(root!==this)root.#attempts++;
    // Reuse the existing callback-free bounded encoder BEFORE retaining any
    // supplied object. Its 64KiB arena/parser/GC overhead is still UNKNOWN.
    const remaining=Math.min(this.#limits.eventBytes,this.#limits.bytes-this.#bytes,
      root.#limits.eventBytes,root.#limits.bytes-root.#bytes);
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
    this.#events++;this.#bytes+=encoded.length;this.#revision++;
    if(root!==this){root.#events++;root.#bytes+=encoded.length;root.#revision++;}
    this.#cached=undefined;this.#cachedRevision=-1;
    root.#cached=undefined;root.#cachedRevision=-1;
    try{return freezeData(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(encoded)));}
    catch(error){this.#poisoned=true;root.#poisoned=true;throw error;}
  }
  snapshot<T>(build:()=>T):T{
    this.#available();
    const root=this.#parent??this;
    if(this.#cachedRevision===this.#revision)return this.#cached as T;
    if(this.#snapshots>=this.#limits.events||root.#snapshots>=root.#limits.events)
      throw Error('RUNTIME_OBSERVER_SNAPSHOT_LIMIT');
    // Count BEFORE arrays/objects are built; repeated finish at one revision
    // reuses one immutable graph. Old escaped revisions remain charged/unknown.
    this.#snapshots++;
    if(root!==this)root.#snapshots++;
    this.#building=true;
    root.#building=true;
    try{
      const result=freezeData(build());
      if(this.#closed||root.#closed)throw Error('RUNTIME_OBSERVER_CLOSED_DURING_SNAPSHOT');
      if(this.#poisoned||root.#poisoned)throw Error('RUNTIME_OBSERVER_PARTIAL_TRANSITION');
      this.#cached=result;this.#cachedRevision=this.#revision;
      return result;
    }catch(error){this.#poisoned=true;root.#poisoned=true;throw error;}
    finally{this.#building=false;root.#building=false;}
  }
  close():void{
    // End this observer's authority to grow, not a GC/physical-release claim.
    this.#closed=true;
  }
  accounting(){
    const root=this.#parent??this;
    return Object.freeze({events:this.#events,attempts:this.#attempts,encodedBytes:this.#bytes,snapshots:this.#snapshots,
      closed:this.#closed||root.#closed,partialTransition:this.#poisoned||root.#poisoned,
      aggregateEvents:root.#events,aggregateEncodedBytes:root.#bytes,aggregateSnapshots:root.#snapshots,
      childScopes:root.#children,globalInstances:null,maximumPhysicalBytes:null,physicalReleaseProved:false});
  }
}
