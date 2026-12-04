/** Bounded post-trace evidence I/O, not a Store opener or capacity credential.
 * No fixture/default policy is accepted on behalf of the retained launcher. */
import {openSync,closeSync,fstatSync,readSync,constants} from 'node:fs';
import {types} from 'node:util';
import {createHash} from 'node:crypto';
import {validatePolicy,insist,type Policy} from './model.ts';
import {parseJson} from './jsonParser.ts';
import {publishRuntimeReceipt} from './runtimeReceiptCustody.node.ts';
import {RuntimeObserverBudget} from './runtimeObserverBudget.node.ts';
import {withInspectionCleanup} from './inspectionCleanup.node.ts';
export function requireRuntimeReceiptPolicy(policy?:Policy):Policy{
  insist(policy!==undefined,'RUNTIME_RECEIPT_APPROVED_POLICY_REQUIRED');
  validatePolicy(policy);
  return policy;
}
export function readRuntimeReceipt(path:string,policy?:Policy,parent?:RuntimeObserverBudget):unknown{
  const p=requireRuntimeReceiptPolicy(policy);
  const maximum=Math.min(p.maxInspectionBufferBytes,p.maxInspectionOutputBytes,p.parser.maxBytes);
  // No file open, unbounded readFileSync or text decoding before policy.
  // Node fs/libuv owns descriptor creation; JS has no portable O_CLOEXEC
  // constant. Actual inherited-descriptor closure is NOT attested here.
  const budget=RuntimeObserverBudget.scope(parent);
  try{
  const fd=budget.perform(0,()=>openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW));
  return withInspectionCleanup(()=>{
    const before=fstatSync(fd,{bigint:true});
    insist(before.isFile()&&before.size>=0n&&before.size<=BigInt(maximum),'RUNTIME_RECEIPT_INPUT_BOUND');
    return budget.perform(Number(before.size)+1,()=>{
    const bytes=Buffer.alloc(Number(before.size)),probe=Buffer.alloc(1);
    let at=0;
    while(at<bytes.length){
      const n=readSync(fd,bytes,at,Math.min(bytes.length-at,p.inspectionCopyChunkBytes),null);
      insist(n>0,'RUNTIME_RECEIPT_SHORT_READ');at+=n;
    }
    insist(readSync(fd,probe,0,1,null)===0,'RUNTIME_RECEIPT_INPUT_GREW');
    const after=fstatSync(fd,{bigint:true});
    insist(before.dev===after.dev&&before.ino===after.ino&&before.size===after.size&&
      before.mtimeNs===after.mtimeNs&&before.ctimeNs===after.ctimeNs,'RUNTIME_RECEIPT_INPUT_CHANGED');
    return parseJson(bytes,{...p.parser,maxBytes:maximum});});
  },()=>closeSync(fd));
  }catch(error){budget.poison();throw error;}finally{budget.close();}
}
/** Two synchronous callback-free passes. First validates/counts without file
 * effects; second streams fixed chunks, never one full-size JSON string.
 * Logical bounds do NOT prove Node/V8 enumeration/allocator physical cost. */
export function encodeRuntimeReceipt(value:unknown,policy:Policy,
  sink?:(chunk:Uint8Array)=>void,parent?:RuntimeObserverBudget):number{
  const p=requireRuntimeReceiptPolicy(policy),maximum=p.maxInspectionOutputBytes;
  const budget=RuntimeObserverBudget.scope(parent);
  try{
  const size=Math.min(p.maxInspectionBufferBytes,p.inspectionCopyChunkBytes,maximum);
  const chunk=budget.perform(size,()=>Buffer.alloc(size));
  const parents:object[]=[];let used=0,total=0,visits=0;
  const emit=(s:string)=>{
    const n=Buffer.byteLength(s);
    insist(n<=maximum-total,'RUNTIME_RECEIPT_OUTPUT_BOUND');total+=n;
    budget.perform(n,()=>{for(const byte of Buffer.from(s)){
      if(used===chunk.length){sink?.(chunk);used=0;}
      chunk[used++]=byte;
    }});
  };
  const hex='0123456789abcdef';
  const quoted=(s:string)=>{
    insist(s.length<=p.parser.maxStringCodeUnits&&s.length<=maximum-total,'RUNTIME_RECEIPT_STRING_BOUND');
    emit('"');
    for(let i=0;i<s.length;i++){
      const c=s.charCodeAt(i);
      if(c===34||c===92)emit('\\'+s[i]);
      else if(c===8||c===9||c===10||c===12||c===13)
        emit(c===8?'\\b':c===9?'\\t':c===10?'\\n':c===12?'\\f':'\\r');
      else if(c<32||c>=0xd800&&c<=0xdfff){
        if(c>=0xd800&&c<=0xdbff&&i+1<s.length&&s.charCodeAt(i+1)>=0xdc00&&s.charCodeAt(i+1)<=0xdfff){
          emit(s.slice(i,i+2));i++;
        }else emit('\\u'+hex[(c>>12)&15]+hex[(c>>8)&15]+hex[(c>>4)&15]+hex[c&15]);
      }else emit(s[i]);
    }
    emit('"');
  };
  const visit=(v:unknown,depth:number):void=>{
    insist(++visits<=p.parser.maxTokens&&depth<=p.parser.maxDepth,'RUNTIME_RECEIPT_STRUCTURE_BOUND');
    if(v===null){emit('null');return;}
    if(typeof v==='string'){quoted(v);return;}
    if(typeof v==='boolean'){emit(v?'true':'false');return;}
    if(typeof v==='number'){emit(Number.isFinite(v)?String(v):'null');return;}
    if(typeof v==='bigint'){
      const digits=Math.min(p.parser.maxStringCodeUnits,maximum-total-2);
      insist(digits>0,'RUNTIME_RECEIPT_OUTPUT_BOUND');
      const ceiling=10n**BigInt(digits);
      insist(v<ceiling&&v>-ceiling,'RUNTIME_RECEIPT_STRING_BOUND');
      quoted(v.toString());return;
    }
    insist(typeof v==='object'&&v!==null&&!types.isProxy(v),'RUNTIME_RECEIPT_VALUE');
    const object=v as object,array=Array.isArray(object),proto=Object.getPrototypeOf(object);
    insist(array?proto===Array.prototype:proto===Object.prototype||proto===null,'RUNTIME_RECEIPT_PROTOTYPE');
    insist(!parents.includes(object),'RUNTIME_RECEIPT_CYCLE');
    for(let parent:object|null=object;parent;parent=Object.getPrototypeOf(parent)){
      const d=Object.getOwnPropertyDescriptor(parent,'toJSON');
      insist(!d||'value'in d&&typeof d.value!=='function','RUNTIME_RECEIPT_TO_JSON');
    }
    parents.push(object);
    try{
      if(array){
        const values=object as unknown[];
        insist(values.length<=p.parser.maxContainerEntries&&values.length<=maximum-total,'RUNTIME_RECEIPT_STRUCTURE_BOUND');
        emit('[');
        for(let i=0;i<values.length;i++){
          if(i)emit(',');
          const d=Object.getOwnPropertyDescriptor(values,String(i));
          insist(!d||'value'in d,'RUNTIME_RECEIPT_ACCESSOR');
          insist(d||!(String(i)in values),'RUNTIME_RECEIPT_INHERITED_INDEX');
          visit(!d||d.value===undefined?null:d.value,depth+1);
        }
        emit(']');
      }else{
        emit('{');let count=0,first=true;
        // No Object.keys/entries array proportional to the supplied object.
        for(const key in object){
          insist(++count<=p.parser.maxContainerEntries,'RUNTIME_RECEIPT_STRUCTURE_BOUND');
          const d=Object.getOwnPropertyDescriptor(object,key);if(!d)continue;
          insist('value'in d,'RUNTIME_RECEIPT_ACCESSOR');if(d.value===undefined)continue;
          if(!first)emit(',');first=false;quoted(key);emit(':');visit(d.value,depth+1);
        }
        emit('}');
      }
    }finally{parents.pop();}
  };
  visit(value,0);emit('\n');if(used)budget.perform(0,()=>sink?.(chunk.subarray(0,used)));
  return total;
  }catch(error){budget.poison();throw error;}finally{budget.close();}
}
export function writeRuntimeReceipt(path:string,value:unknown,policy?:Policy,parent?:RuntimeObserverBudget):number{
  const p=requireRuntimeReceiptPolicy(policy),before=createHash('sha256');
  const family=RuntimeObserverBudget.family(parent);
  try{
  const expected=encodeRuntimeReceipt(value,p,chunk=>{before.update(chunk);},family),digest=before.digest('hex');
  return publishRuntimeReceipt(path,expected,sink=>{
    const after=createHash('sha256');
    const actual=encodeRuntimeReceipt(value,p,chunk=>{after.update(chunk);sink(chunk);},family);
    insist(after.digest('hex')===digest,'RUNTIME_RECEIPT_OUTPUT_CHANGED');
    return actual;
  },p,family);
  }catch(error){family.poison();throw error;}finally{if(!parent)family.close();}
}
