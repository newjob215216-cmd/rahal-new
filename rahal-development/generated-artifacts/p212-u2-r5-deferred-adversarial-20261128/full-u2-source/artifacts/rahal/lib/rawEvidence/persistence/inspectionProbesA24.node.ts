/** Disposable tests only. Structural graphs here are cross-adapter fixtures,
 * never the receiver or an application observation/acquisition bypass. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as sqlite from 'node:sqlite';
import { BoundedV2PhysicalObservation,type BinaryCell } from './boundedObservation.node.ts';
import { compareBoundedV2,encodeA23SyntheticBaseline } from './boundedComparator.node.ts';
import { V2_COLUMNS,V2_DECLARATIONS,V2_INDEXES,V2_AUTOINDEXES,V2_RETAINED_SCHEMA_SQL,V2_METADATA,compareV2PhysicalCatalog } from './sqlite.node.ts';
import { A24_U2_ENVELOPE,A24_SQL_LIMITS,A24_U3_CONSTRAINT,a24Envelope,a24Add } from './inspectionEnvelopeA24.node.ts';
import { a24Header,A24FrameReceiver,a24ValidateHeader } from './inspectionProtocolA24.node.ts';
type Stmt={get(...values:(string|number|bigint)[]):Record<string,unknown>|undefined;run(...v:string[]):unknown;close():void};
type DB={exec(s:string):void;prepare(s:string):Stmt;close():void;loadExtension(p:string,e:string):void;enableLoadExtension(v:boolean):void};
const {Database}=sqlite as unknown as{Database:new(p:string,o:object)=>DB};
const hash=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
const value=(c:BinaryCell)=>{if(c.tag===0)return null;if(c.tag===1)return c.integer();
  const b=Buffer.alloc(c.length);for(let n=0;n<c.length;n++)b[n]=c.byte(n);return b.toString();};
const row=(o:BoundedV2PhysicalObservation,p:number,r:number,keys:readonly string[])=>Object.fromEntries(keys.map((k,c)=>[k,value(o.cell(p,r,c))]));
const rows=(o:BoundedV2PhysicalObservation,p:number,keys:readonly string[])=>Array.from({length:o.rows(p)},(_,r)=>row(o,p,r,keys));
function structural(o:BoundedV2PhysicalObservation){
  const names=Object.keys(V2_COLUMNS),indexes=[...V2_INDEXES,...V2_AUTOINDEXES];
  return {schema:rows(o,1,['type','name','tbl_name','sql']),
    tables:names.map((name,t)=>({name,
      columns:rows(o,2+t*3,['cid','name','type','notnull','dflt_value','pk','hidden']),
      foreignKeys:rows(o,3+t*3,['id','seq','table','from','to','on_update','on_delete','match']),
      indexes:rows(o,4+t*3,['seq','name','unique','origin','partial'])})),
    indexes:indexes.map((i,n)=>({name:i.name,keys:rows(o,29+n,['seqno','cid','name','desc','coll','key'])})),
    metadata:rows(o,83,V2_COLUMNS.meta),applicationId:value(o.cell(84,0,0)),userVersion:value(o.cell(85,0,0))};
}
function offset(bytes:Buffer,p:number,row:number,col:number){
  let at=32;
  for(let id=0;id<86;id++){
    const start=at,width=bytes.readUInt16BE(at+4),count=bytes.readUInt32BE(at+8);at+=12;
    if(id===p&&count===0)return {projection:start,cell:-1};
    for(let r=0;r<count;r++)for(let c=0;c<width;c++){
      if(id===p&&r===row&&c===col)return {projection:start,cell:at};
      at+=5+bytes.readUInt32BE(at+1);
    }
  }throw Error('A24_FIXTURE_CURSOR');
}
function parity(bytes:Uint8Array){
  const native=Buffer.from(bytes),o=BoundedV2PhysicalObservation.fromFixture(native,hash(native),native.length);
  assert.equal(compareBoundedV2(o,'U2_PRE_ENFORCEMENT').status,'BASELINE_MATCH');
  const graph=structural(o),old=compareV2PhysicalCatalog(graph);
  assert.deepEqual(old.differences,['COLUMN_ATTRIBUTES:invocation_evidence']);
  const matching=encodeA23SyntheticBaseline(String(graph.metadata[0].incarnation),String(graph.metadata[0].policy));
  const expectedGraph=structural(BoundedV2PhysicalObservation.fromFixture(matching.bytes,matching.digest,matching.bytes.length));
  let sqlByteDelta=0,sqlFields=0;
  for(const actual of graph.schema){
    if(actual.sql===null)continue;
    const expected=expectedGraph.schema.find(r=>r.name===actual.name)!;
    assert.equal(typeof actual.sql,'string');assert.equal(typeof expected.sql,'string');
    assert.equal(actual.sql,(expected.sql as string).slice(0,-1));assert.ok((expected.sql as string).endsWith(';'));
    sqlByteDelta+=Buffer.byteLength(expected.sql as string)-Buffer.byteLength(actual.sql as string);sqlFields++;
  }
  assert.equal(sqlFields,55);assert.equal(sqlByteDelta,55);assert.equal(native.length,matching.bytes.length-55);
  const exceptions:unknown[]=[];let fields=0;
  Object.keys(V2_COLUMNS).forEach((name,t)=>{
    const declarations=V2_DECLARATIONS[name as keyof typeof V2_DECLARATIONS];
    declarations.forEach((d,cid)=>{
      const [column,type]=d.split(' '),pk=d.includes('PRIMARY KEY')?1:0;
      const expected=[cid,column,type,d.includes('NOT NULL')||(pk===1&&type!=='INTEGER')?1:0,null,pk,d.includes('GENERATED ALWAYS')?3:0];
      expected.forEach((v,c)=>{fields++;const physical=value(o.cell(2+t*3,cid,c));
        if(physical!==v)exceptions.push({table:name,column,field:c,old:v,physical});});
    });
  });
  assert.deepEqual(exceptions,[{table:'invocation_evidence',column:'purged_discovery_marker',field:3,old:1,physical:0}]);
  const mutations=[];
  for(let p=0;p<86;p++){
    const b=Buffer.from(native);
    const col=p===83?2:p===1?0:p>=29&&p<83?2:p>=2&&p<29?(p-2)%3===0?0:(p-2)%3===1?2:1:0;
    const at=offset(b,p,0,col);
    if(at.cell<0){
      b.writeUInt16BE(b.readUInt16BE(at.projection+4)+1,at.projection+4);
      assert.throws(()=>BoundedV2PhysicalObservation.fromFixture(b,hash(b),b.length),/A23_BINARY_PROJECTION/);
      mutations.push({p,classification:'MALFORMED_REGISTRY',mask:null});continue;
    }
    if(b[at.cell]===1)b[at.cell+12]^=1;else{assert.equal(b[at.cell],2);b[at.cell+5]=88;}
    const compared=compareBoundedV2(BoundedV2PhysicalObservation.fromFixture(b,hash(b),b.length),'U2_PRE_ENFORCEMENT');
    const expected=p===0?1:p===1?2:p>=83?128:p>=29?64:(p-2)%3===0?8:(p-2)%3===1?16:32;
    const bits=Array.from({length:86},(_,n)=>parseInt(compared.differenceBitsHex.slice(n*4,n*4+4),16));
    assert.equal(compared.status,'INCOMPATIBLE');assert.equal(bits[p],expected);assert.ok(bits.every((v,n)=>n===p||v===0));
    mutations.push({p,classification:'INCOMPATIBLE',mask:expected});
  }
  return {allPhysicalCells:o.projections===86?4226:0,columnFieldsCompared:fields,exceptions,
    sqlFields,sqlByteDelta,nativeBytes:native.length,sameMetadataSyntheticBytes:matching.bytes.length,
    discrepancy:'SQLite stores the 55 table/explicit-index SQL declarations without the source trailing semicolon. With equal metadata this explains 113225 minus 113170 = 55, not a universal maximum.',
    oldDifferences:old.differences,newBaselineMask:'0000'.repeat(86),mutations,
    interpretation:'unchanged old comparator and new comparator run on native synthetic bytes; no normalization of the generated nullability exception'};
}
function paddedMaximum(){
  const f=encodeA23SyntheticBaseline(),o=BoundedV2PhysicalObservation.fromFixture(f.bytes,f.digest,f.bytes.length);
  const b=Buffer.alloc(Number(A24_U2_ENVELOPE.maximumPayload));
  f.bytes.copy(b,0,0,32);b.writeBigUInt64BE(BigInt(b.length),16);let at=32;
  let padding=b.length-f.bytes.length;
  for(let p=0;p<86;p++){
    b.writeUInt32BE(p,at);b.writeUInt16BE(o.columns(p),at+4);b.writeUInt32BE(o.rows(p),at+8);at+=12;
    for(let r=0;r<o.rows(p);r++)for(let c=0;c<o.columns(p);c++){
      const v=o.cell(p,r,c),sql=p===1&&c===3&&v.tag===2,metadata=p===83&&(c===3||c===6);
      const extra=sql?Math.min(padding,65536-v.length):0;
      padding-=extra;const n=v.length+extra;
      b[at]=v.tag;b.writeUInt32BE(n,at+1);at+=5;
      for(let i=0;i<v.length;i++)b[at+i]=v.byte(i);
      if(n>v.length)b.fill(sql?32:120,at+v.length,at+n);at+=n;
    }
  }assert.equal(padding,0);assert.equal(at,b.length);return b;
}
function protocol(){
  const f=encodeA23SyntheticBaseline(),identity={stage:'U2_PRE_ENFORCEMENT' as const,workerPid:process.pid,nonce:'a5'.repeat(32)};
  const header=a24Header(identity,BigInt(f.bytes.length),f.digest),matrix=[];
  for(const position of [0,8,12,16,24,28,32,40,56,96,104,136,191]){
    const b=Buffer.from(header);b[position]^=1;assert.throws(()=>a24ValidateHeader(b,identity));matrix.push({position,result:'REFUSED'});
  }
  const check=(parts:readonly Uint8Array[])=>{
    const receiver=new A24FrameReceiver(identity);for(const p of parts)for(let n=0;n<p.length;n+=65536)receiver.push(p.subarray(n,n+65536));
    return receiver.eof();
  };
  assert.equal(check([header,f.bytes]).byteLength,f.bytes.length);
  assert.throws(()=>check([]));assert.throws(()=>check([header.subarray(0,191)]));
  assert.throws(()=>check([header,f.bytes.subarray(0,f.bytes.length-1)]));
  assert.throws(()=>check([header,f.bytes,header,f.bytes]));assert.throws(()=>check([f.bytes,header]));
  assert.throws(()=>check([header,f.bytes,Buffer.from([0])]));
  assert.throws(()=>check([header,f.bytes.subarray(65536),f.bytes.subarray(0,65536)]));
  const wrongDigest=Buffer.from(header);wrongDigest[64]^=1;assert.throws(()=>check([wrongDigest,f.bytes]));
  const oversized=Buffer.from(header);oversized.writeBigUInt64BE(A24_U2_ENVELOPE.maximumPayload+1n,48);
  assert.throws(()=>a24ValidateHeader(oversized,identity),/A24_FRAME_LENGTH/);
  const undersized=Buffer.from(header);undersized.writeBigUInt64BE(31n,48);assert.throws(()=>a24ValidateHeader(undersized,identity));
  const ended=new A24FrameReceiver(identity);ended.push(header);
  for(let n=0;n<f.bytes.length;n+=65536)ended.push(f.bytes.subarray(n,n+65536));ended.eof();
  assert.throws(()=>ended.eof());assert.throws(()=>ended.push(Buffer.from([0])));
  assert.throws(()=>new A24FrameReceiver(identity).push(Buffer.alloc(65537)));
  assert.throws(()=>a24Add((1n<<64n)-1n,1n),/A24_SIZE_OVERFLOW/);
  assert.throws(()=>a24Envelope('U3_ENFORCED'));
  const maximum=paddedMaximum(),maxHeader=a24Header(identity,BigInt(maximum.length),hash(maximum));
  const compared=compareBoundedV2(check([maxHeader,maximum]),'U2_PRE_ENFORCEMENT');assert.equal(compared.status,'BASELINE_MATCH');
  return {matrix,exactCeiling:maximum.length,envelope:A24_U2_ENVELOPE,u3Constraint:A24_U3_CONSTRAINT,oneByteOver:'REFUSED',baselineBytes:f.bytes.length,
    negativeCases:['missing','header-truncated','payload-truncated','duplicate','reordered-frame','trailing','reordered-payload','wrong-digest','oversized','u64-overflow','unsupported-U3'],
    interpretation:'protocol maximum uses SQL padding, no metadata row-length violation; independent native cap probe separately tests SQLite attainability'};
}
function nativeCap(){
  const dir=mkdtempSync(join(tmpdir(),'rahal-a24-cap-'));
  const get=(db:DB,sql:string,...v:(string|number)[])=>{
    const q=db.prepare(sql);try{return q.get(...v.map(x=>typeof x==='number'?BigInt(x):x));}finally{q.close();}
  };
  const capture=(path:string,maximum:number,read=true)=>{
    const db=new Database(':memory:',{allowExtension:true,defensive:true});
    try{
      db.loadExtension('/proc/self/fd/6','sqlite3_catalogcapture_init');
      assert.equal(get(db,'SELECT a22_configure(64,262144,?,656,4226) AS n',maximum)?.n,64);
      for(const[id,v]of A24_SQL_LIMITS.entries())assert.equal(get(db,'SELECT a23_limit(?,?) AS n',id,v)?.n,v);
      db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA temp_store=MEMORY;PRAGMA cache_size=-32;PRAGMA mmap_size=0');
      db.enableLoadExtension(false);
      const q=db.prepare('ATTACH DATABASE ? AS scratch');try{q.run(path);}finally{q.close();}
      db.exec('BEGIN');
      const m=get(db,'SELECT a22_preflight() AS n')!.n as Uint8Array;
      const measured=Number(new DataView(m.buffer,m.byteOffset,m.byteLength).getBigUint64(0));
      if(!read)return {measured,bytes:undefined};
      const bytes=get(db,'SELECT a22_capture() AS n')!.n as Uint8Array;
      return {measured,bytes};
    }finally{db.close();}
  };
  try{
    const results=[];
    for(const target of [262144,262145]){
      const path=join(dir,`${target}.sqlite`),seed=new Database(path,{defensive:false});
      try{
        seed.exec(`${V2_RETAINED_SCHEMA_SQL}
          PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2;
          INSERT INTO meta VALUES(1,2,'${V2_METADATA.schema_identity}','seed-fixture',1,1,'{}');`);
      }finally{seed.close();}
      const initial=capture(path,262144,false).measured;
      let remaining=target-initial;assert.ok(remaining>0);
      const writer=new Database(path,{defensive:false});
      try{
        writer.exec('PRAGMA writable_schema=ON');
        for(const name of Object.keys(V2_COLUMNS)){
          if(!remaining)break;
          const sql=get(writer,"SELECT sql FROM sqlite_schema WHERE type='table' AND name=?",name)!.sql as string;
          const extra=Math.min(remaining,65536-Buffer.byteLength(sql)),at=sql.indexOf('(')+1;
          const padded=sql.slice(0,at)+' '.repeat(extra)+sql.slice(at);
          const q=writer.prepare("UPDATE sqlite_schema SET sql=? WHERE type='table' AND name=?");
          try{q.run(padded,name);}finally{q.close();}remaining-=extra;
        }
      }finally{writer.close();}
      assert.equal(remaining,0);
      assert.equal(capture(path,262145,false).measured,target);
      if(target===262144){
        const exact=capture(path,target);assert.equal(exact.bytes!.length,target);
        const compared=compareBoundedV2(BoundedV2PhysicalObservation.fromFixture(exact.bytes!,hash(exact.bytes!),target),'U2_PRE_ENFORCEMENT');
        assert.equal(compared.status,'BASELINE_MATCH');
        results.push({target,measured:exact.measured,result:'NATIVE_BASELINE_MATCH',mask:compared.differenceBitsHex});
      }else{
        // Configure native capacity ABOVE the result BLOB limit so this
        // refuses at SQLite's result LENGTH, not at our outer/native cap.
        assert.throws(()=>capture(path,target),/string or blob too big/);
        results.push({target,measured:target,nativeCapacity:target,result:'SQLITE_BLOB_LENGTH_REFUSED'});
      }
    }return {effectiveLength:262144,results,fixture:'only disposable stored SQL whitespace changed; retained source DDL and column constraints unchanged'};
  }finally{rmSync(dir,{recursive:true});}
}
function parser(){
  const dir=mkdtempSync(join(tmpdir(),'rahal-a24-parser-'));let ordinal=0;
  const attempts:{nesting:number;accepted:boolean;error:string|null}[]=[];
  const one=(depth:number)=>{
    const path=join(dir,`${ordinal++}.sqlite`),seed=new Database(path,{defensive:false});
    try{
      seed.exec('CREATE TABLE t(a INTEGER);PRAGMA writable_schema=ON');
      const q=seed.prepare("UPDATE sqlite_schema SET sql=? WHERE name='t'");
      try{q.run(`CREATE TABLE t(a INTEGER CHECK(${'('.repeat(depth)}1${')'.repeat(depth)}))`);}finally{q.close();}
    }finally{seed.close();}
    const db=new Database(':memory:',{allowExtension:true,defensive:true});let error:string|null=null;
    try{
      db.loadExtension('/proc/self/fd/6','sqlite3_catalogcapture_init');
      const get=(sql:string,...values:(number|string)[])=>{const q=db.prepare(sql);
        try{return q.get(...values.map(v=>typeof v==='number'?BigInt(v):v));}finally{q.close();}};
      for(const[id,v]of A24_SQL_LIMITS.entries()){
        assert.equal(get('SELECT a23_limit(?,?) AS n',id,v)?.n,v);
        assert.equal(get('SELECT a23_limit(?,-1) AS n',id)?.n,v);
      }
      db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA temp_store=MEMORY;PRAGMA cache_size=-32;PRAGMA mmap_size=0');
      db.enableLoadExtension(false);
      const attach=db.prepare('ATTACH DATABASE ? AS scratch');
      try{try{attach.run(path);}catch(e){error=String(e);}}finally{attach.close();}
      if(error)assert.equal(get("SELECT count(*) AS n FROM pragma_database_list WHERE name='scratch'")?.n,0);
    }finally{db.close();}
    const attempt={nesting:depth,accepted:error===null,error};attempts.push(attempt);return attempt.accepted;
  };
  try{
    assert.equal(one(0),true);assert.equal(one(2000),false);
    let low=0,high=2000;
    while(low+1<high){const middle=Math.floor((low+high)/2);if(one(middle))low=middle;else high=middle;}
    assert.equal(one(low),true);assert.equal(one(high),false);
    assert.match(attempts.find(a=>a.nesting===high)?.error??'',/malformed database schema \(t\) - Recursion limit$/);
    return {effectiveParserDepth:1000,largestAccepted:low,firstRejected:high,attempts,
      fixture:'writable_schema used only by disposable seeder; inspector is defensive, all fifteen unchanged profile limits read back before ATTACH'};
  }finally{rmSync(dir,{recursive:true});}
}
export function runA24WorkerProbes(bytes:Uint8Array){
  const stage=<T>(name:string,f:()=>T)=>{try{return f();}catch(e){throw Error(`A24_${name}_PROBE:${String(e)}`);}};
  return {protocol:stage('PROTOCOL',protocol),nativeCap:stage('NATIVE_CAP',nativeCap),
    parity:stage('PARITY',()=>parity(bytes)),parser:stage('PARSER',parser)};
}
