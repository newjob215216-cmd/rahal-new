/** U2 only; expected-manifest arrays are static source data, never observed rows. */
import { createHash } from 'node:crypto';
import { insist } from './model.ts';
import { V2_COLUMNS,V2_DECLARATIONS,V2_TABLE_SQL,V2_INDEX_SQL,V2_INDEXES,V2_AUTOINDEXES,
  V2_FOREIGN_KEYS,V2_METADATA } from './sqlite.node.ts';
import { BoundedV2PhysicalObservation, assertBoundedObservation, type BinaryCell, A23_REGISTRY_TOTALS } from './boundedObservation.node.ts';
import { sameStreamingSql } from './boundedSqlTokens.node.ts';
type Expected=string|number|null;
const tableNames=Object.keys(V2_COLUMNS) as (keyof typeof V2_COLUMNS)[];
const allIndexes=[...V2_INDEXES,...V2_AUTOINDEXES];
/** Declarations, not a successful physical observation or guard installation. */
export const CATALOG_DECLARATIONS34=Object.freeze({
  tableOrder:Object.freeze([...tableNames]),columns:V2_COLUMNS,declarations:V2_DECLARATIONS,
  tableSql:V2_TABLE_SQL,indexSql:V2_INDEX_SQL,explicitIndexes:V2_INDEXES,
  primaryKeyAutoindexes:V2_AUTOINDEXES,foreignKeys:V2_FOREIGN_KEYS,
  counts:Object.freeze({tables:tableNames.length,explicitIndexes:V2_INDEXES.length,
    primaryKeyAutoindexes:V2_AUTOINDEXES.length,foreignKeys:V2_FOREIGN_KEYS.length}),
  acceptedLogicalImageWidths:Object.freeze([42,47,22]),schemaLimit:64,
  acceptedPhysicalStage:'U2_PRE_ENFORCEMENT',requiredGuardCountAtThisStage:0,
  operationallyAccepted:false,
  foreignKeyTimingAuthority:'Exact full CREATE TABLE token comparison; pragma_foreign_key_list does not expose deferral timing',
});
const objectManifest=[
  ...tableNames.map(name=>['table',name,name,V2_TABLE_SQL[name]] as const),
  ...V2_INDEXES.map((i,n)=>['index',i.name,i.table,V2_INDEX_SQL[n]] as const),
  ...V2_AUTOINDEXES.map(i=>['index',i.name,i.table,null] as const),
];
const textBytes=new Map<string,Buffer>(); // STATIC expected strings only; never inserted from observed data
function expectedText(s:string){let b=textBytes.get(s);if(!b){b=Buffer.from(s,'utf8');textBytes.set(s,b);}return b;}
const text=(b:Uint8Array)=>({length:b.length,byte:(i:number)=>b[i]});
const columnManifest=tableNames.map(t=>V2_DECLARATIONS[t].map((d,cid)=>{
  // IS NOT NULL predicates inside a generated CASE are not column constraints.
  // Frozen declarations place their constraints before GENERATED ALWAYS.
  // Do not inherit the structural adapter's whole-string substring error for
  // purged_discovery_marker; require its actual SQLite nullability exactly.
  const declaration=d.split(' GENERATED ALWAYS')[0];
  const [name,type]=declaration.split(' '),pk=declaration.includes('PRIMARY KEY')?1:0;
  return [cid,name,type,declaration.includes('NOT NULL')||(pk===1&&type!=='INTEGER')?1:0,null,pk,d.includes('GENERATED ALWAYS')?3:0] as Expected[];
}));
const fkManifest=tableNames.map(t=>V2_FOREIGN_KEYS.filter(f=>f.table===t).map(f=>
  f.columns.map((c,n)=>[f.parent,c,f.parentColumns[n],f.onUpdate,f.onDelete,'NONE'] as Expected[])));
const listManifest=tableNames.map(t=>allIndexes.filter(i=>i.table===t).map(i=>
  [i.name,i.unique?1:0,i.name.startsWith('sqlite_autoindex_')?'pk':'c',i.where===null?0:1] as Expected[]));
const keyManifest=allIndexes.map(i=>[
  ...i.columns.map((c,n)=>[n,(V2_COLUMNS[i.table] as readonly string[]).indexOf(c),c,0,'BINARY',1] as Expected[]),
  [i.columns.length,-1,null,0,'BINARY',0] as Expected[],
]);
for(const rows of [objectManifest,...columnManifest,...listManifest,...keyManifest,...fkManifest.flat()])
  for(const row of rows)for(const c of row)if(typeof c==='string')expectedText(c);
expectedText(V2_METADATA.schema_identity);
expectedText('trigger');
// All expected text bytes have now been built. Matching never grows the cache.
function eq(c:BinaryCell,e:Expected):boolean{
  return e===null?c.tag===0:typeof e==='number'?c.tag===1&&c.integer()===e:
    c.tag===2&&c.equals(textBytes.get(e)!);
}
function validText(c:BinaryCell){if(c.tag!==2||c.length===0)return false;for(let i=0;i<c.length;i++)if(c.byte(i)===0)return false;return true;}
function natural(c:BinaryCell,max=Number.MAX_SAFE_INTEGER){return c.tag===1&&c.integer()>=0&&c.integer()<=max;}
export const A23_DIFFERENCE=Object.freeze({
  MALFORMED:1,SCHEMA_SQL:2,UNEXPECTED_OBJECT:4,COLUMN_ATTRIBUTES:8,FOREIGN_KEY_ATTRIBUTES:16,
  INDEX_LIST:32,INDEX_XINFO:64,METADATA:128,GUARD_STAGE:256,
});
export const A23_COMPARATOR_WORKSPACE=Object.freeze({
  projectionDifferences:86*2,seenRows:64,seenGroups:64,seenSequence:64,
  binaryOffsets:87*4,
  typedPayloadBytes:86*2+64*3+87*4,
  tokenizer:'two scalar cursor objects; no observed token array',
  runtimeOverhead:'included in the separately enforced worker RLIMIT_AS, not asserted equal to typed payload bytes',
});
export function compareBoundedV2(o:BoundedV2PhysicalObservation,requested:'U2_PRE_ENFORCEMENT'){
  insist(requested==='U2_PRE_ENFORCEMENT','A23_UNSUPPORTED_GUARD_STAGE');
  const accepted=CATALOG_DECLARATIONS34.counts;
  insist(accepted.tables===9&&accepted.explicitIndexes===46&&accepted.primaryKeyAutoindexes===8&&accepted.foreignKeys===39,
    'A35_INCOMPLETE_ACCEPTED_CATALOG_MANIFEST');
  insist(tableNames.every(t=>typeof V2_TABLE_SQL[t]==='string'&&V2_TABLE_SQL[t].length>0),
    'A35_MISSING_ACCEPTED_TABLE_SQL');
  assertBoundedObservation(o);
  // Access verifies the WeakMap brand, not a caller-supplied completion flag.
  const digest=o.digest,bits=new Uint16Array(86),seen=new Uint8Array(64),groups=new Uint8Array(64),seqSeen=new Uint8Array(64);
  const flag=(p:number,k:number)=>{bits[p]|=k;};
  const rowSame=(p:number,r:number,expected:readonly Expected[],skip=0)=>
    expected.every((e,c)=>eq(o.cell(p,r,c+skip),e));
  if(!eq(o.cell(0,0,0),0))flag(0,A23_DIFFERENCE.MALFORMED);
  // Unordered schema objects: fixed manifest scan and bitmap; no row-name Map.
  seen.fill(0);
  for(let r=0;r<o.rows(1);r++){
    let found=-1;const name=o.cell(1,r,1),kind=o.cell(1,r,0),sql=o.cell(1,r,3);
    if(eq(kind,'trigger'))flag(1,A23_DIFFERENCE.GUARD_STAGE);
    for(let n=0;n<objectManifest.length;n++)if(eq(name,objectManifest[n][1])){found=n;break;}
    if(found<0){flag(1,A23_DIFFERENCE.UNEXPECTED_OBJECT);continue;}
    const e=objectManifest[found];
    if(seen[found]++)flag(1,A23_DIFFERENCE.MALFORMED);
    if(!eq(kind,e[0])||!eq(o.cell(1,r,2),e[2]))flag(1,A23_DIFFERENCE.SCHEMA_SQL);
    if(e[3]===null?sql.tag!==0:!validText(sql)||!sameStreamingSql(sql,text(textBytes.get(e[3])!)))
      flag(1,A23_DIFFERENCE.SCHEMA_SQL);
  }
  if(seen.subarray(0,objectManifest.length).some(v=>v!==1))flag(1,A23_DIFFERENCE.SCHEMA_SQL);
  for(let t=0;t<tableNames.length;t++){
    const p=2+t*3;
    for(let r=0;r<o.rows(p);r++)if(!rowSame(p,r,columnManifest[t][r]))flag(p,A23_DIFFERENCE.COLUMN_ATTRIBUTES);
    // Grouped FKs: require dense id/seq and match entire tuples/actions as a group.
    const f=p+1;groups.fill(0);seen.fill(0);let groupCount=0;
    for(let r=0;r<o.rows(f);r++){
      const id=o.cell(f,r,0),seq=o.cell(f,r,1);
      if(!natural(id,63)||!natural(seq,63)){flag(f,A23_DIFFERENCE.MALFORMED);continue;}
      if(!groups[id.integer()]){groups[id.integer()]=1;groupCount++;}
    }
    for(let id=0;id<groupCount;id++){
      if(!groups[id]){flag(f,A23_DIFFERENCE.MALFORMED);continue;}
      seqSeen.fill(0);let count=0;
      for(let r=0;r<o.rows(f);r++)if(eq(o.cell(f,r,0),id)){
        count++;const seq=o.cell(f,r,1);if(!natural(seq,63)||seqSeen[seq.integer()]++)flag(f,A23_DIFFERENCE.MALFORMED);
      }
      if(seqSeen.subarray(0,count).some(n=>n!==1))flag(f,A23_DIFFERENCE.MALFORMED);
      let matched=false;
      for(let e=0;e<fkManifest[t].length;e++){
        if(seen[e]||fkManifest[t][e].length!==count)continue;
        let same=true;
        for(let n=0;n<count;n++){
          let row=-1;for(let r=0;r<o.rows(f);r++)if(eq(o.cell(f,r,0),id)&&eq(o.cell(f,r,1),n)){row=r;break;}
          if(row<0||!rowSame(f,row,fkManifest[t][e][n],2))same=false;
        }
        if(same){seen[e]=1;matched=true;break;}
      }
      if(!matched)flag(f,A23_DIFFERENCE.FOREIGN_KEY_ATTRIBUTES);
    }
    if(groupCount!==fkManifest[t].length||seen.subarray(0,fkManifest[t].length).some(n=>n!==1))
      flag(f,A23_DIFFERENCE.FOREIGN_KEY_ATTRIBUTES);
    const l=p+2;seen.fill(0);seqSeen.fill(0);
    for(let r=0;r<o.rows(l);r++){
      const seq=o.cell(l,r,0);
      if(!natural(seq,o.rows(l)-1)||seqSeen[seq.integer()]++)flag(l,A23_DIFFERENCE.MALFORMED);
      let match=-1;for(let n=0;n<listManifest[t].length;n++)if(!seen[n]&&rowSame(l,r,listManifest[t][n],1)){match=n;break;}
      if(match<0)flag(l,A23_DIFFERENCE.INDEX_LIST);else seen[match]=1;
    }
    if(seen.subarray(0,listManifest[t].length).some(n=>n!==1))flag(l,A23_DIFFERENCE.INDEX_LIST);
  }
  for(let i=0;i<allIndexes.length;i++)
    for(let r=0;r<o.rows(29+i);r++)if(!rowSame(29+i,r,keyManifest[i][r]))flag(29+i,A23_DIFFERENCE.INDEX_XINFO);
  const m=83;
  if(!eq(o.cell(m,0,0),1)||!eq(o.cell(m,0,1),2)||!eq(o.cell(m,0,2),V2_METADATA.schema_identity)
    ||!validText(o.cell(m,0,3))||!validText(o.cell(m,0,6))
    ||!natural(o.cell(m,0,4))||o.cell(m,0,4).integer()<1||!natural(o.cell(m,0,5))||o.cell(m,0,5).integer()<1)
    flag(m,A23_DIFFERENCE.METADATA);
  if(!eq(o.cell(84,0,0),V2_METADATA.application_id))flag(84,A23_DIFFERENCE.METADATA);
  if(!eq(o.cell(85,0,0),2))flag(85,A23_DIFFERENCE.METADATA);
  // 344 hex characters exactly: 86 u16 classifications. No observed identifiers
  // or SQL text become diagnostic strings or policy decisions.
  let differenceBitsHex='';for(let p=0;p<86;p++)differenceBitsHex+=bits[p].toString(16).padStart(4,'0');
  return Object.freeze({requestedCatalogStage:requested,observationDigest:digest,
    status:bits.some(n=>n!==0)?'INCOMPATIBLE' as const:'BASELINE_MATCH' as const,
    differenceBitsHex,...A23_REGISTRY_TOTALS,operationallyAccepted:false as const});
}

/** Synthetic fixture encoder only; not an application acquisition function. */
export function encodeA23SyntheticBaseline(incarnation='seed-fixture',policy='{}'){
  const projections:Expected[][][]=[[ [0] ],objectManifest.map(r=>[...r])];
  for(let t=0;t<tableNames.length;t++){
    projections.push(columnManifest[t],fkManifest[t].flatMap((group,id)=>group.map((r,seq)=>[id,seq,...r])),
      listManifest[t].map((r,seq)=>[seq,...r]));
  }
  projections.push(...keyManifest,[[1,2,V2_METADATA.schema_identity,incarnation,1,1,policy]],[[V2_METADATA.application_id]],[[2]]);
  let bytes=32+86*12;
  for(const rows of projections)for(const row of rows)for(const c of row)bytes+=5+(c===null?0:typeof c==='number'?8:Buffer.byteLength(c));
  const out=Buffer.alloc(bytes);out.write('RAHAL22\0');out.writeUInt32BE(1,8);out.writeUInt32BE(86,12);
  out.writeBigUInt64BE(BigInt(bytes),16);out.writeBigUInt64BE(BigInt(A23_REGISTRY_TOTALS.rows),24);
  let at=32;
  projections.forEach((rows,p)=>{
    out.writeUInt32BE(p,at);out.writeUInt16BE(p<2?[1,4][p]:p<29?[7,8,5][(p-2)%3]:p<83?6:p===83?7:1,at+4);
    out.writeUInt32BE(rows.length,at+8);at+=12;
    for(const row of rows)for(const c of row){
      const length=c===null?0:typeof c==='number'?8:Buffer.byteLength(c);
      out[at]=c===null?0:typeof c==='number'?1:2;out.writeUInt32BE(length,at+1);at+=5;
      if(typeof c==='number')out.writeBigInt64BE(BigInt(c),at);else if(typeof c==='string')out.write(c,at,'utf8');at+=length;
    }
  });
  return {bytes:out,digest:createHash('sha256').update(out).digest('hex')};
}
