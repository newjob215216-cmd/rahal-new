import { TextDecoder } from 'node:util';
import { createHash } from 'node:crypto';
import { constants as bufferConstants } from 'node:buffer';
import { insist } from './model.ts';
import { V2_CATALOG_SQL_PLAN, V2_CATALOG_QUERY_SHAPES, type V2PhysicalObservation } from './sqlite.node.ts';
import { requireA22MemoryAdmission } from './inspectionMemory.node.ts';

export const A22_BINARY_ABI = 'RAHAL22/V1';
export function a22OuterFrameBound(maximumBytes:number):number {
  insist(Number.isSafeInteger(maximumBytes)&&maximumBytes>=32,'A22_FRAME_BUDGET');
  const n=BigInt(maximumBytes)+128n;
  insist(n<=BigInt(Number.MAX_SAFE_INTEGER)&&n<=BigInt(bufferConstants.MAX_LENGTH),'A22_FRAME_OVERFLOW');
  return Number(n);
}
const scalarKeys = [
  ['trusted_schema'], ['type','name','tbl_name','sql'],
];
const tableKeys = [
  ['cid','name','type','notnull','dflt_value','pk','hidden'],
  ['id','seq','table','from','to','on_update','on_delete','match'],
  ['seq','name','unique','origin','partial'],
];
const indexKeys=['seqno','cid','name','desc','coll','key'];
const metadataKeys=['id','version','schema_identity','incarnation','next_namespace','next_publication','policy'];
const expectedRows=(n:number) => V2_CATALOG_SQL_PLAN[n].expectedRows ?? V2_CATALOG_QUERY_SHAPES.schema.knownRows;
function natural(n: bigint): number {
  insist(n >= 0n && n <= BigInt(Number.MAX_SAFE_INTEGER), 'A22_UNSAFE_WIRE_INTEGER');return Number(n);
}
/** Fixed-header inspection does not create any catalog row or full observation. */
export function inspectA22BinaryHeader(binary: Uint8Array, maximumBytes: number) {
  insist(Number.isSafeInteger(maximumBytes) && maximumBytes > 0 && binary.byteLength <= maximumBytes
    && binary.byteLength >= 32 && !(binary.buffer instanceof SharedArrayBuffer), 'A22_FRAME_LENGTH');
  const view=new DataView(binary.buffer,binary.byteOffset,binary.byteLength);
  const magic=[82,65,72,65,76,50,50,0];
  insist(magic.every((v,n)=>binary[n]===v) && view.getUint32(8)===1
    && view.getUint32(12)===86 && natural(view.getBigUint64(16))===binary.byteLength, 'A22_FRAME_HEADER');
  return { bytes: binary.byteLength, rows: natural(view.getBigUint64(24)), projections: 86 as const };
}
/** A complete observation cannot currently be materialized: the source-derived
 * process/JS/comparator peak is incomplete. No exported bypass or test token. */
export function constructA22Observation(binary: Uint8Array, maximumBytes: number, memoryBudget: number): V2PhysicalObservation {
  requireA22MemoryAdmission(memoryBudget);
  return decodeAdmitted(binary,maximumBytes);
}
/** One construction graph, no parsed full graph followed by a normalized clone.
 * Private until preventive admission is proved; strict comparator remains an
 * additional validator and its current second snapshot is explicitly budgeted
 * as UNPROVED, not silently bypassed. */
function decodeAdmitted(binary: Uint8Array, maximumBytes: number): V2PhysicalObservation {
  const header=inspectA22BinaryHeader(binary,maximumBytes);
  const view=new DataView(binary.buffer,binary.byteOffset,binary.byteLength);
  const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
  let offset=32,totalRows=0;
  const tables=V2_CATALOG_QUERY_SHAPES.tables.map(t=>({
    name:t.name, columns:[] as Record<string,string|number|null>[],
    foreignKeys:[] as Record<string,string|number|null>[], indexes:[] as Record<string,string|number|null>[],
  }));
  const indexes=V2_CATALOG_QUERY_SHAPES.indexes.map(i=>({ name:i.name,keys:[] as Record<string,string|number|null>[] }));
  const observation: V2PhysicalObservation={schema:[],tables,indexes,metadata:[],applicationId:null,userVersion:null};
  const need=(bytes:number)=>insist(bytes>=0 && offset<=binary.byteLength-bytes,'A22_TRUNCATED_BINARY');
  for(let id=0;id<86;id++) {
    need(12);
    const width=view.getUint16(offset+4),rows=view.getUint32(offset+8);
    insist(view.getUint32(offset)===id && view.getUint16(offset+6)===0
      && width===V2_CATALOG_SQL_PLAN[id].columns && rows===expectedRows(id),'A22_PROJECTION_SHAPE');
    offset+=12;totalRows+=rows;
    const keys=id<2?scalarKeys[id]:id<29?tableKeys[(id-2)%3]:id<83?indexKeys:
      id===83?metadataKeys:[id===84?'application_id':'user_version'];
    const target=id===1?observation.schema:id<29&&id>=2?
      [tables[Math.floor((id-2)/3)].columns,tables[Math.floor((id-2)/3)].foreignKeys,tables[Math.floor((id-2)/3)].indexes][(id-2)%3]:
      id>=29&&id<83?indexes[id-29].keys:id===83?observation.metadata:null;
    for(let row=0;row<rows;row++) {
      const value: Record<string,string|number|null>={};
      for(let col=0;col<width;col++) {
        need(5);const tag=view.getUint8(offset),length=view.getUint32(offset+1);offset+=5;need(length);
        let cell:string|number|null;
        if(tag===0) { insist(length===0,'A22_NULL_LENGTH');cell=null; }
        else if(tag===1) {
          insist(length===8,'A22_INTEGER_LENGTH');const n=view.getBigInt64(offset);
          insist(n>=-BigInt(Number.MAX_SAFE_INTEGER)&&n<=BigInt(Number.MAX_SAFE_INTEGER),'A22_UNSAFE_WIRE_INTEGER');cell=Number(n);
        } else { insist(tag===2,'A22_STORAGE_CLASS');cell=decoder.decode(binary.subarray(offset,offset+length)); }
        value[keys[col]]=cell;offset+=length;
      }
      Object.freeze(value);
      if(target) (target as Record<string,string|number|null>[]).push(value);
      else if(id===0) insist(value.trusted_schema===0,'A22_TRUSTED_SCHEMA');
      else if(id===84) observation.applicationId=value.application_id;
      else if(id===85) observation.userVersion=value.user_version;
    }
    if(target)Object.freeze(target);
  }
  insist(offset===binary.byteLength && totalRows===header.rows,'A22_BINARY_TOTAL_MISMATCH');
  for(const table of tables)Object.freeze(table);
  for(const index of indexes)Object.freeze(index);
  Object.freeze(tables);Object.freeze(indexes);
  return Object.freeze(observation);
}
export function verifyA22Digest(binary: Uint8Array, expected: string): void {
  insist(/^[a-f0-9]{64}$/.test(expected) && createHash('sha256').update(binary).digest('hex')===expected,
    'A22_FRAME_DIGEST');
}
