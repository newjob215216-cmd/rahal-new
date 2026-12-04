/**
 * Diagnostic-only IPC. This cannot attest to close, actor death, custody or
 * release. Limits bound this new envelope, not Node/IPC/whole-engine memory.
 * Incomplete diagnostics explicitly refuse; they never become a clean denial.
 */
export type InspectionFailureNode =
  | {kind:'error';name:string;message:string;code?:string;cause?:number;errors?:number[]}
  | {kind:'value';type:'undefined'|'null'|'string'|'number'|'boolean'|'bigint';value?:string}
  | {kind:'unavailable';reason:string};
export type InspectionFailureEnvelope = Readonly<{
  format:'RAHAL_INSPECTION_FAILURE_1';complete:boolean;root:number;nodes:InspectionFailureNode[];
}>;
// Engineering diagnostic ceilings, NOT source-derived allocation admission.
const MAX_NODES=64,MAX_TEXT_BYTES=16384;
export function inspectionFailureEnvelope(failure:unknown):InspectionFailureEnvelope {
  const nodes:InspectionFailureNode[]=[],seen=new Map<object,number>();
  let complete=true,textBytes=0;
  const unavailable=(reason:string)=>{
    complete=false;
    const at=nodes.length;
    nodes.push({kind:'unavailable',reason});
    return at;
  };
  const text=(value:unknown):string=>{
    if(typeof value!=='string')throw new Error('NON_DATA_ERROR_TEXT');
    if(Buffer.byteLength(value,'utf8')>MAX_TEXT_BYTES-textBytes)throw new Error('TEXT_BOUND');
    textBytes+=Buffer.byteLength(value,'utf8');return value;
  };
  const data=(value:object,key:string)=>{
    const descriptor=Object.getOwnPropertyDescriptor(value,key);
    if(descriptor&&!Object.hasOwn(descriptor,'value'))throw new Error('ACCESSOR_REFUSED');
    return descriptor;
  };
  const inheritedData=(value:object,key:string)=>{
    let at:object|null=value;
    for(let n=0;at!==null&&n<MAX_NODES;n++,at=Object.getPrototypeOf(at)){
      const descriptor=data(at,key);if(descriptor)return descriptor;
    }
    if(at!==null)throw new Error('PROTOTYPE_BOUND');
    return undefined;
  };
  const visit=(value:unknown):number=>{
    if(value!==null&&typeof value==='object'){
      const prior=seen.get(value);if(prior!==undefined)return prior;
    }
    // Reserve one last node for an explicit overflow refusal.
    if(nodes.length>=MAX_NODES-1){
      if(nodes.length===MAX_NODES-1)return unavailable('NODE_BOUND');
      complete=false;return MAX_NODES-1;
    }
    if(value instanceof Error){
      const at=nodes.length;seen.set(value,at);
      nodes.push({kind:'unavailable',reason:'INCOMPLETE_ERROR'});
      try{
        const message=inheritedData(value,'message'),name=inheritedData(value,'name'),code=inheritedData(value,'code');
        const node:InspectionFailureNode={kind:'error',
          name:text(name?name.value:'Error'),message:text(message?message.value:'')};
        nodes[at]=node;
        if(code)node.code=text(code.value);
        const cause=data(value,'cause');if(cause)node.cause=visit(cause.value);
        if(value instanceof AggregateError){
          const errors=data(value,'errors')?.value;
          if(!Array.isArray(errors)||errors.length>MAX_NODES-nodes.length)
            throw new Error('CHILD_BOUND');
          node.errors=[];
          for(let i=0;i<errors.length;i++){
            const child=data(errors,String(i));
            if(!child)throw new Error('SPARSE_CHILDREN');
            node.errors.push(visit(child.value));
          }
        }
      }catch{
        complete=false;nodes[at]={kind:'unavailable',reason:'ERROR_DATA_OR_BOUND'};
      }
      return at;
    }
    let node:InspectionFailureNode;
    if(value===null)node={kind:'value',type:'null'};
    else if(value===undefined)node={kind:'value',type:'undefined'};
    else if(typeof value==='string'||typeof value==='boolean'||typeof value==='number'||typeof value==='bigint'){
      // SQLite integer domains are finite. Refuse a larger thrown BigInt
      // BEFORE decimal conversion could allocate an unbounded string.
      if(typeof value==='bigint'&&(value<-(1n<<63n)||value>(1n<<64n)-1n))
        return unavailable('BIGINT_DOMAIN');
      try{node={kind:'value',type:typeof value as 'string'|'boolean'|'number'|'bigint',value:text(String(value))};}
      catch{return unavailable('VALUE_BOUND');}
    }else return unavailable('UNSUPPORTED_THROWN_VALUE');
    const at=nodes.length;nodes.push(node);return at;
  };
  let root:number;
  try{root=visit(failure);}catch{root=unavailable('UNREADABLE_FAILURE');}
  return {format:'RAHAL_INSPECTION_FAILURE_1',complete,root,nodes};
}

/** Backward-compatible fixture message, derived only from bounded data. */
export function inspectionFailureSummary(e:InspectionFailureEnvelope):string{
  const root=e.nodes[e.root];
  if(root?.kind==='error')return root.message;
  if(root?.kind==='value')return root.value??root.type;
  return 'V2_INSPECTOR_FAILURE_EVIDENCE_INCOMPLETE';
}

/** Retain the graph as diagnostic data, never reinterpret it as native proof.
 * AggregateError makes existing uncertainty checks retain the lease on a
 * remote failure, even if the child claimed that a close succeeded. */
export class InspectionWorkerFailure extends AggregateError {
  readonly evidence:InspectionFailureEnvelope|undefined;
  constructor(evidence:InspectionFailureEnvelope|undefined) {
    super([],evidence?.complete?'V2_INSPECTOR_WORKER_FAILURE':'V2_INSPECTOR_FAILURE_EVIDENCE_INCOMPLETE');
    this.evidence=evidence;
  }
}
export function inspectionWorkerFailure(value:unknown):InspectionWorkerFailure {
  // The only producer is the inherited, source-bound worker. Nonetheless
  // reject malformed/oversized envelopes instead of trusting caller objects.
  try{
    if(!value||typeof value!=='object')throw new Error();
    const e=value as InspectionFailureEnvelope;
    if(e.format!=='RAHAL_INSPECTION_FAILURE_1'||typeof e.complete!=='boolean'||
      !Array.isArray(e.nodes)||!e.nodes.length||e.nodes.length>MAX_NODES||
      !Number.isSafeInteger(e.root)||e.root<0||e.root>=e.nodes.length)throw new Error();
    let bytes=0;
    const index=(n:unknown)=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<e.nodes.length;
    for(const n of e.nodes){
      if(!n||typeof n!=='object')throw new Error();
      if(n.kind==='error'){
        for(const s of [n.name,n.message,...(n.code===undefined?[]:[n.code])]){
          if(typeof s!=='string')throw new Error();bytes+=Buffer.byteLength(s);
        }
        if(n.cause!==undefined&&!index(n.cause))throw new Error();
        if(n.errors!==undefined&&(!Array.isArray(n.errors)||n.errors.length>MAX_NODES||
          !n.errors.every(index)))throw new Error();
      }else if(n.kind==='value'){
        if(!['undefined','null','string','number','boolean','bigint'].includes(n.type)||
          (n.value!==undefined&&typeof n.value!=='string'))throw new Error();
        if(n.value!==undefined)bytes+=Buffer.byteLength(n.value);
      }else if(n.kind!=='unavailable'||typeof n.reason!=='string'||e.complete)throw new Error();
      else bytes+=Buffer.byteLength(n.reason);
      if(bytes>MAX_TEXT_BYTES+MAX_NODES*64)throw new Error();
    }
    return new InspectionWorkerFailure(e);
  }catch{return new InspectionWorkerFailure(undefined);}
}
