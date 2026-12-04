/** Private bundled Worker readiness only. No whole-message JSON string/chunks.
 * Input graphs/strings already exist; this does not bound their construction,
 * V8 enumeration metadata, representation, allocator overhead or retention. */
import {types} from 'node:util';
export const A24_READY_BYTES=65536,A24_READY_DEPTH=32,A24_READY_VISITS=65536;
const BIGINT_LIMIT=10n**BigInt(A24_READY_BYTES-2),NEGATIVE_BIGINT_LIMIT=-BIGINT_LIMIT;
const HEX='0123456789abcdef';
const refuse=(reason:string):never=>{throw Error('A24_READY_'+reason);};
/** JSON data semantics with the retained BigInt-to-decimal-string replacer.
 * Proxy/accessor/toJSON execution is refused, not executed twice or trusted.
 * Returns a view of ONE fixed buffer; the existing caller makes a bounded copy.
 */
export function boundedReadinessEvidence24(value:unknown,maximum=A24_READY_BYTES):Buffer{
  // Derivative callers may NARROW the existing protocol ceiling before the
  // first arena allocation. No caller can raise the frozen readiness bound.
  if(!Number.isSafeInteger(maximum)||maximum<=0||maximum>A24_READY_BYTES)refuse('CAPACITY');
  const output=Buffer.alloc(maximum);
  const ancestors=new Array<object|undefined>(A24_READY_DEPTH);
  let used=0,visits=0;
  const reserve=(n:number)=>{if(n>maximum-used)refuse('BOUND');};
  const seen=()=>{if(++visits>A24_READY_VISITS)refuse('VISITS');};
  const ascii=(s:string)=>{
    reserve(s.length);for(let i=0;i<s.length;i++)output[used++]=s.charCodeAt(i);
  };
  const quoted=(s:string)=>{
    // Each UTF-16 code unit needs >= one JSON/UTF-8 byte, including pairs.
    if(s.length>maximum-used-2)refuse('BOUND');
    ascii('"');
    for(let i=0;i<s.length;i++){
      const c=s.charCodeAt(i);
      if(c===34||c===92){reserve(2);output[used++]=92;output[used++]=c;}
      else if(c===8||c===9||c===10||c===12||c===13){
        reserve(2);output[used++]=92;
        output[used++]=c===8?98:c===9?116:c===10?110:c===12?102:114;
      }else if(c<32||(c>=0xd800&&c<=0xdfff&&
        !(c<=0xdbff&&i+1<s.length&&s.charCodeAt(i+1)>=0xdc00&&s.charCodeAt(i+1)<=0xdfff))){
        reserve(6);output[used++]=92;output[used++]=117;
        for(let shift=12;shift>=0;shift-=4)output[used++]=HEX.charCodeAt((c>>shift)&15);
      }else if(c<128){reserve(1);output[used++]=c;}
      else if(c<2048){reserve(2);output[used++]=0xc0|(c>>6);output[used++]=0x80|(c&63);}
      else if(c>=0xd800&&c<=0xdbff){
        const low=s.charCodeAt(++i),point=0x10000+((c-0xd800)<<10)+(low-0xdc00);
        reserve(4);output[used++]=0xf0|(point>>18);output[used++]=0x80|((point>>12)&63);
        output[used++]=0x80|((point>>6)&63);output[used++]=0x80|(point&63);
      }else{
        reserve(3);output[used++]=0xe0|(c>>12);output[used++]=0x80|((c>>6)&63);output[used++]=0x80|(c&63);
      }
    }
    ascii('"');
  };
  const visit=(v:unknown,depth:number):void=>{
    if(v===null){ascii('null');return;}
    switch(typeof v){
      case 'string':quoted(v);return;
      case 'boolean':ascii(v?'true':'false');return;
      case 'number':ascii(Number.isFinite(v)?String(v):'null');return;
      case 'bigint':
        // Bound the decimal conversion BEFORE toString; at most 65535 UTF-16
        // units including a minus sign, never an unbounded primitive string.
        if(maximum-used<3||v>=BIGINT_LIMIT||v<=NEGATIVE_BIGINT_LIMIT)refuse('BOUND');
        if(maximum<A24_READY_BYTES){
          const ceiling=10n**BigInt(maximum-used-2);
          if(v>=ceiling||v<=-ceiling)refuse('BOUND');
        }
        quoted(v.toString());return;
      case 'object':break;
      default:refuse('TYPE');
    }
    const object=v as object;
    if(depth>=A24_READY_DEPTH)refuse('DEPTH');
    if(types.isProxy(object))refuse('PROXY');
    const array=Array.isArray(object),proto=Object.getPrototypeOf(object);
    if(array?proto!==Array.prototype:proto!==null&&proto!==Object.prototype)refuse('PROTOTYPE');
    if(ancestors.indexOf(object)!==-1)refuse('CYCLE');
    // JSON.stringify consults toJSON even if it is non-enumerable. Never invoke
    // user callbacks between validation and output; standard prototypes only.
    for(let p:object|null=object;p!==null;p=Object.getPrototypeOf(p)){
      const d=Object.getOwnPropertyDescriptor(p,'toJSON');
      if(d&&(!('value'in d)||typeof d.value==='function'))refuse('TO_JSON');
    }
    ancestors[depth]=object;
    try{
      if(array){
        const a=object as unknown[];
        if(a.length>Math.floor((maximum-used-1)/2))refuse('BOUND');
        ascii('[');
        for(let i=0;i<a.length;i++){
          seen();if(i)ascii(',');
          const key=String(i),d=Object.getOwnPropertyDescriptor(a,key);
          if(d&&!('value'in d))refuse('ACCESSOR');
          if(!d&&key in a)refuse('INHERITED_INDEX');
          if(!d||d.value===undefined)ascii('null');else visit(d.value,depth+1);
        }
        ascii(']');
      }else{
        ascii('{');let first=true;
        // No Object.keys/entries/ownKeys array and no chunk list. The visit
        // budget includes ignored undefined/inherited enumerable properties.
        // Engine-private enumeration caches are NOT a proven physical bound.
        for(const key in object){
          seen();const d=Object.getOwnPropertyDescriptor(object,key);
          if(!d)continue;
          if(!('value'in d))refuse('ACCESSOR');
          if(d.value===undefined)continue;
          if(!first)ascii(',');first=false;quoted(key);ascii(':');visit(d.value,depth+1);
        }
        ascii('}');
      }
    }finally{ancestors[depth]=undefined;}
  };
  seen();visit(value,0);
  return output.subarray(0,used);
}
