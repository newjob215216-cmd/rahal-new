/** Private binary ownership. No structural catalog graph or raw-byte getter. */
import { createHash } from 'node:crypto';
import { readSync } from 'node:fs';
import { insist } from './model.ts';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';
import { V2_CATALOG_SQL_PLAN, V2_CATALOG_QUERY_SHAPES } from './sqlite.node.ts';
const expectedRows=(p:number)=>V2_CATALOG_SQL_PLAN[p].expectedRows??V2_CATALOG_QUERY_SHAPES.schema.knownRows;
export const A23_REGISTRY_TOTALS=Object.freeze({
  projections:86,rows:V2_CATALOG_SQL_PLAN.reduce((n,_,p)=>n+expectedRows(p),0),
  cells:V2_CATALOG_SQL_PLAN.reduce((n,q,p)=>n+expectedRows(p)*q.columns,0),
});
type State={bytes:Buffer;view:DataView;offsets:Uint32Array;digest:string};
const owned=new WeakMap<BoundedV2PhysicalObservation,State>();
export class BinaryCell {
  readonly length:number;readonly tag:number;
  #bytes:Buffer;#start:number;
  constructor(bytes:Buffer,start:number,length:number,tag:number){
    this.#bytes=bytes;this.#start=start;this.length=length;this.tag=tag;Object.freeze(this);
  }
  byte(i:number){insist(Number.isInteger(i)&&i>=0&&i<this.length,'A23_CELL_CURSOR');return this.#bytes[this.#start+i];}
  integer(){insist(this.tag===1,'A23_CELL_INTEGER');return Number(this.#bytes.readBigInt64BE(this.#start));}
  equals(bytes:Uint8Array){
    if(this.tag!==2||bytes.length!==this.length)return false;
    for(let n=0;n<bytes.length;n++)if(bytes[n]!==this.byte(n))return false;return true;
  }
}
function utf8(b:Buffer,start:number,length:number){
  for(let i=start;i<start+length;){
    const a=b[i++];if(a<128)continue;
    const more=a>=0xc2&&a<=0xdf?1:a>=0xe0&&a<=0xef?2:a>=0xf0&&a<=0xf4?3:-1;
    insist(more>0&&i+more<=start+length,'A23_UTF8');
    const second=b[i];insist(!(a===0xe0&&second<0xa0)&&!(a===0xed&&second>=0xa0)
      &&!(a===0xf0&&second<0x90)&&!(a===0xf4&&second>=0x90),'A23_UTF8');
    for(let n=0;n<more;n++)insist((b[i++]&0xc0)===0x80,'A23_UTF8');
  }
}
function storage(p:number,c:number,tag:number){
  if(p===0||p>=84)return tag===1;
  if(p===1)return tag===2||(c===3&&tag===0);
  if(p===83)return [0,1,4,5].includes(c)?tag===1:tag===2;
  if(p>=29)return c===2||c===4?tag===2||tag===0:tag===1;
  const part=(p-2)%3;
  if(part===0)return c===1||c===2?tag===2:c===4?tag===0||tag===2:tag===1;
  if(part===1)return c<2?tag===1:tag===2;
  return c===1||c===3?tag===2:tag===1;
}
/** A nominal immutable root; ownership is recorded only after full validation. */
export class BoundedV2PhysicalObservation {
  private constructor(){}
  get digest(){return state(this).digest;}
  get byteLength(){return state(this).bytes.length;}
  get projections(){state(this);return 86 as const;}
  rows(p:number){checkProjection(p);state(this);return expectedRows(p);}
  columns(p:number){checkProjection(p);state(this);return V2_CATALOG_SQL_PLAN[p].columns;}
  cell(p:number,row:number,column:number):BinaryCell {
    checkProjection(p);const s=state(this),width=this.columns(p);
    insist(Number.isInteger(row)&&row>=0&&row<this.rows(p)&&Number.isInteger(column)&&column>=0&&column<width,'A23_CURSOR_RANGE');
    let at=s.offsets[p]+12;
    for(let n=0;n<row*width+column;n++)at+=5+s.view.getUint32(at+1);
    return new BinaryCell(s.bytes,at+5,s.view.getUint32(at+1),s.bytes[at]);
  }
  /** Pure synthetic fixtures only: copy once so the caller cannot mutate owner data. */
  static fromFixture(bytes:Uint8Array,digest:string,maximum:number){
    insist(!(bytes.buffer instanceof SharedArrayBuffer)&&Number.isSafeInteger(maximum)&&maximum>=32
      &&bytes.length<=maximum&&bytes.length<=CATALOG_BOUNDS28.bodyBytes+32,'A23_BINARY_BUDGET');
    /* A non-owning view permits complete raw-byte validation before allocating
     * the retained fixture copy. Shared backing was refused above. */
    const input=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const offsets=this.#scan(input,digest,maximum);
    const copy=Buffer.from(input);
    insist(createHash('sha256').update(copy).digest('hex')===digest,'A35_FIXTURE_CHANGED_DURING_COPY');
    return this.#own(copy,digest,offsets);
  }
  /** Native IPC: receive directly into the single private exact-size Buffer. */
  static receive(fd:number,length:number,digest:string,maximum:number){
    insist(Number.isSafeInteger(length)&&length>=32&&length<=maximum&&Number.isSafeInteger(maximum)
      &&length<=CATALOG_BOUNDS28.bodyBytes+32&&typeof digest==='string'
      &&/^[a-f0-9]{64}$/.test(digest),'A23_BINARY_BUDGET');
    const bytes=Buffer.allocUnsafeSlow(length),hash=createHash('sha256');
    for(let at=0;at<length;){
      const n=readSync(fd,bytes,at,Math.min(65536,length-at),null);insist(n>0,'A23_IPC_TRUNCATED');
      hash.update(bytes.subarray(at,at+n));at+=n;
    }
    insist(hash.digest('hex')===digest,'A23_BINARY_DIGEST');
    return this.#finish(bytes,digest,maximum);
  }
  /** Incremental private ownership for an already validated native frame header.
   * The sink never exposes its Buffer; EOF/child provenance belongs to the supervisor. */
  static receiver(length:number,digest:string,maximum:number){
    insist(Number.isSafeInteger(length)&&length>=32&&Number.isSafeInteger(maximum)
      &&length<=maximum&&length<=CATALOG_BOUNDS28.bodyBytes+32&&typeof digest==='string'
      &&/^[a-f0-9]{64}$/.test(digest),'A24_RECEIVER_BUDGET');
    const bytes=Buffer.allocUnsafeSlow(length),hash=createHash('sha256');
    let at=0,ended=false;
    return Object.freeze({
      write(chunk:Uint8Array){
        insist(!ended&&chunk.length<=length-at,'A24_RECEIVER_OVERRUN');
        bytes.set(chunk,at);hash.update(chunk);at+=chunk.length;
      },
      end(){
        insist(!ended&&at===length,'A24_RECEIVER_TRUNCATED');ended=true;
        insist(hash.digest('hex')===digest,'A24_RECEIVER_DIGEST');
        return BoundedV2PhysicalObservation.#finish(bytes,digest,maximum);
      },
    });
  }
  static #finish(bytes:Buffer,digest:string,maximum:number){
    return this.#own(bytes,digest,this.#scan(bytes,digest,maximum));
  }
  static #scan(bytes:Buffer,digest:string,maximum:number){
    insist(bytes.length>=32&&bytes.length<=maximum&&bytes.length<=CATALOG_BOUNDS28.bodyBytes+32
      &&typeof digest==='string'&&/^[a-f0-9]{64}$/.test(digest)
      &&createHash('sha256').update(bytes).digest('hex')===digest,'A23_BINARY_DIGEST');
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    insist(bytes.subarray(0,8).equals(Buffer.from('RAHAL22\0'))&&view.getUint32(8)===1&&view.getUint32(12)===86
      &&view.getBigUint64(16)===BigInt(bytes.length)&&view.getBigUint64(24)===BigInt(A23_REGISTRY_TOTALS.rows)
      &&A23_REGISTRY_TOTALS.rows<=CATALOG_BOUNDS28.rows,'A23_BINARY_HEADER');
    const offsets=new Uint32Array(87);
    let at=32,cells=0,logical=0;
    for(let p=0;p<86;p++){
      insist(at<=bytes.length-12,'A23_BINARY_TRUNCATED');offsets[p]=at;
      const rows=expectedRows(p),cols=V2_CATALOG_SQL_PLAN[p].columns;
      insist(view.getUint32(at)===p&&view.getUint16(at+4)===cols&&view.getUint16(at+6)===0
        &&view.getUint32(at+8)===rows,'A23_BINARY_PROJECTION');at+=12;
      let rowStart=at;
      for(let n=0;n<rows*cols;n++){
        if(n%cols===0)rowStart=at;
        insist(at<=bytes.length-5,'A23_BINARY_TRUNCATED');
        const tag=bytes[at],length=view.getUint32(at+1);at+=5;
        insist(length<=bytes.length-at&&((tag===0&&length===0)||(tag===1&&length===8)||tag===2),'A23_BINARY_CELL');
        insist(length<=CATALOG_BOUNDS28.cellBytes,'A34_BINARY_CELL_LIMIT');
        insist(at+length-rowStart<=CATALOG_BOUNDS28.rowBytes,'A34_BINARY_ROW_LIMIT');
        insist(storage(p,n%cols,tag),'A23_BINARY_STORAGE_CLASS');
        if(tag===1){const v=view.getBigInt64(at);insist(v>=-9007199254740991n&&v<=9007199254740991n,'A23_UNSAFE_INTEGER');}
        if(tag===2)utf8(bytes,at,length);
        at+=length;logical+=length;cells++;
      }
    }
    offsets[86]=at;
    insist(at===bytes.length&&cells===A23_REGISTRY_TOTALS.cells
      &&32+86*12+cells*5+logical===bytes.length,'A23_BINARY_TRAILING');
    return offsets;
  }
  static #own(bytes:Buffer,digest:string,offsets:Uint32Array){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const result=new BoundedV2PhysicalObservation();owned.set(result,{bytes,view,offsets,digest});return Object.freeze(result);
  }
}
function state(o:BoundedV2PhysicalObservation):State {const s=owned.get(o);insist(s,'A23_UNBRANDED_OBSERVATION');return s;}
function checkProjection(p:number){insist(Number.isInteger(p)&&p>=0&&p<86,'A23_PROJECTION_CURSOR');}
export function assertBoundedObservation(o:unknown):asserts o is BoundedV2PhysicalObservation {
  insist(typeof o==='object'&&o!==null&&owned.has(o as BoundedV2PhysicalObservation),'A23_UNBRANDED_OBSERVATION');
}
Object.freeze(BinaryCell.prototype);
Object.freeze(BoundedV2PhysicalObservation.prototype);
Object.freeze(BoundedV2PhysicalObservation);
