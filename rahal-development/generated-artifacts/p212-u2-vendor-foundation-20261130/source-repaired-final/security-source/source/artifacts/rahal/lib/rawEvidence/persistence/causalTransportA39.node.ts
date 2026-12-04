/** Bounded receipt consumer for actual native controlled-socket transfer edges.
 * This is NOT authority, a supervisor, or an all-actor runtime closure proof.
 * Historical unconditional unknowns are not silently removed by this subset.
 */
import {insist} from './model.ts';
import {RuntimeObserverBudget} from './runtimeObserverBudget.node.ts';
type E=Record<string,unknown>;
type Right={description:number;generation:number;fd:number;table:number;parentGeneration?:number};
type Transfer={sent:E;received:E|null;send:Map<number,Right>;receive:Map<number,Right>};
const integer=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const positive=(v:unknown)=>integer(v)&&Number(v)>0;
export class CausalTransportEvidence39{
  #budget:RuntimeObserverBudget;
  constructor(limits?:ConstructorParameters<typeof RuntimeObserverBudget>[0],parent?:RuntimeObserverBudget){
    this.#budget=RuntimeObserverBudget.scope(parent,limits);
    this.transfers=new Map();this.roots=[];
  }
  private transfers:Map<number,Transfer>;
  private roots:E[];
  observe(e:E){
    this.#budget.apply(e,owned=>this.#observeOwned(owned));
  }
  close(){this.#budget.close();}
  #observeOwned(e:E){
    if(e.event==='a39-inherited-fd-root'){
      insist(this.roots.length<1024&&integer(e.fd)&&positive(e.generation),'A39_ROOT_INVENTORY_BOUND');
      this.roots.push(e);
    }else if(e.event==='a39-transfer-send'){
      insist(positive(e.serial)&&positive(e.epoch)&&positive(e.operation)&&
        integer(e.rights)&&Number(e.rights)<=3&&positive(e.peer)&&
        typeof e.payloadSHA256==='string'&&/^[a-f0-9]{64}$/.test(e.payloadSHA256),
        'A39_TRANSFER_SEND_SHAPE');
      const serial=Number(e.serial);
      insist(!this.transfers.has(serial)&&this.transfers.size<100000,'A39_TRANSFER_HISTORY_BOUND_OR_REUSE');
      this.transfers.set(serial,{sent:e,received:null,send:new Map(),receive:new Map()});
    }else if(e.event==='a39-transfer-receive'){
      const t=this.transfers.get(Number(e.serial));
      insist(t&&!t.received&&positive(e.epoch)&&positive(e.operation)&&
        t.sent.rights===e.rights&&t.sent.epoch===e.matchedSendEpoch&&
        t.sent.payloadSHA256===e.payloadSHA256,'A39_UNPAIRED_NATIVE_TRANSFER');
      t.received=e;
    }else if(e.event==='a39-transfer-right'){
      const t=this.transfers.get(Number(e.serial));
      insist(t&&(e.direction==='send'||e.direction==='receive')&&integer(e.index)&&
        Number(e.index)<Number(t.sent.rights)&&positive(e.description)&&positive(e.generation)&&
        integer(e.fd)&&Number(e.fd)<1024&&positive(e.table),'A39_TRANSFER_RIGHT_SHAPE');
      const k=Number(e.index),side=e.direction==='send'?t.send:t.receive;
      insist(!side.has(k),'A39_DUPLICATE_TRANSFER_RIGHT');
      const right:Right={description:Number(e.description),generation:Number(e.generation),fd:Number(e.fd),table:Number(e.table)};
      if(e.direction==='receive'){
        const source=t.send.get(k);
        insist(t.received&&source&&e.description===source.description&&
          e.parentGeneration===source.generation&&e.generation!==source.generation,'A39_TRANSFER_GENERATION_EDGE');
        right.parentGeneration=Number(e.parentGeneration);
      }
      side.set(k,right);
    }
  }
  finish(){
    return this.#budget.snapshot(()=>this.#finishSnapshot());
  }
  #finishSnapshot(){
    const unresolved:string[]=[];
    const transfers=[...this.transfers].map(([serial,t])=>{
      const paired=!!t.received&&t.send.size===t.sent.rights&&t.receive.size===t.sent.rights;
      if(!paired)unresolved.push(`A39_INCOMPLETE_CONTROLLED_TRANSFER:${serial}`);
      return {serial,sent:t.sent,received:t.received,rights:[...t.send].map(([index,send])=>({
        index,send,receive:t.receive.get(index)??null})),paired};
    });
    return {inheritedRoots:this.roots.slice(),transfers,unresolved,observerAccounting:this.#budget.accounting(),
      graphDomain:'observed controlled SOCK_SEQPACKET A27 frames only',
      initialOFDOrigins:'UNKNOWN',allActorCoverage:false,runtimeClosureComplete:false as const};
  }
}
