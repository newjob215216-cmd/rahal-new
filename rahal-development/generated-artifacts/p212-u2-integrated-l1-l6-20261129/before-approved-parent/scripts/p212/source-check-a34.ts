/* Focused source/transition checks only; no SQLite, actor lifecycle or suite. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {MappingEvidence33,DescriptorEvidence35} from '../../artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts';
import {CATALOG_DECLARATIONS34,compareBoundedV2,encodeA23SyntheticBaseline} from '../../artifacts/rahal/lib/rawEvidence/persistence/boundedComparator.node.ts';
import {BoundedV2PhysicalObservation} from '../../artifacts/rahal/lib/rawEvidence/persistence/boundedObservation.node.ts';
import {resourceProof34,phaseResourceMatrix35,diskObligationMatrix35,requireDiskReservation35} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {collectCurrentRuntime28} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeClosureA28.node.ts';
const check=(condition:unknown)=>assert(condition);
let checks=0;
function mapping(o:MappingEvidence33,id:number,mmspace:number,address=4096,bytes=12288,flags=2){
  o.observe({event:'kernel-pin',id,scope:id,tid:1,tgid:1,fd:8,dev:'00:84',inode:1});
  o.observe({event:'memory-entry',id,scope:id,tid:1,tgid:1,mmspace,syscall:9,args:[address,bytes,1,flags,8,0]});
  o.observe({event:'memory-exit',id,tid:1,result:address,failed:false});
  o.observe({event:'causal-vma',id,address,start:address,end:address+bytes,offset:0,permissions:'r--p',dev:'00:81',inode:1});
}
function syscall(o:MappingEvidence33,id:number,mmspace:number,nr:number,address:number,bytes:number,protection=0,failed=false){
  o.observe({event:'memory-entry',id,scope:id,tid:1,tgid:1,mmspace,syscall:nr,args:[address,bytes,protection,0,0,0]});
  o.observe({event:'memory-exit',id,tid:1,result:failed?-1:0,failed});
}
if(!process.argv.includes('--a35-only')){
{
  const o=new MappingEvidence33();mapping(o,1,1);mapping(o,2,2);
  syscall(o,3,1,11,8192,4096);
  const r=o.finish();
  assert.deepEqual(r.mappingLifetimes.live.filter(s=>s.mmspace===1).map(s=>[s.start,s.end]),[['4096','8192'],['12288','16384']]);
  assert.equal(r.mappingLifetimes.live.filter(s=>s.mmspace===2).length,1);
  check(r.unresolved.some(s=>s.startsWith('DESCRIPTOR_VMA_IDENTITY_TRANSLATION_UNPROVED')));
  check(!r.runtimeClosureComplete);checks++;
}
{
  const o=new MappingEvidence33();mapping(o,1,1);syscall(o,2,1,10,8192,4096,0);
  const r=o.finish();assert.equal(r.mappingLifetimes.live.length,3);
  check(r.unresolved.includes('POST_PROTECTION_VMA_REVALIDATION:2'));checks++;
}
{
  const o=new MappingEvidence33();mapping(o,1,1);syscall(o,2,1,11,4096,12288,0,true);
  assert.equal(o.finish().mappingLifetimes.live.length,1);checks++;
}
{
  const o=new MappingEvidence33();mapping(o,1,1);syscall(o,2,1,25,4096,12288);
  check(o.finish().unresolved.includes('MREMAP_RESULT_AND_SOURCE_LIFETIME_UNPROVED:2'));checks++;
}
{
  const o=new MappingEvidence33();mapping(o,1,1);mapping(o,2,1,8192,4096,18);
  const r=o.finish();assert.equal(r.mappingLifetimes.live.filter(s=>s.id===1).length,2);
  assert.equal(r.mappingLifetimes.live.filter(s=>s.id===2).length,1);checks++;
}
{
  const o=new MappingEvidence33();mapping(o,1,1);syscall(o,2,1,11,4096,12288);
  assert.throws(()=>o.observe({event:'causal-vma',id:1,address:4096,start:4096,end:16384,offset:0,permissions:'r--p',dev:'00:81',inode:1}));
  assert.equal(o.finish().mappingLifetimes.live.length,0);checks++;
}
{
  const o=new MappingEvidence33();mapping(o,1,1);
  o.observe({event:'memory-entry',id:2,scope:2,tid:1,tgid:1,mmspace:1,syscall:9,args:[4096,12288,1,50,0,0]});
  o.observe({event:'memory-exit',id:2,tid:1,result:4096,failed:false});
  const r=o.finish();assert.equal(r.mappingLifetimes.live.length,0);
  check(r.unresolved.includes('ANONYMOUS_MAPPING_ALLOCATION_LIFETIME_UNPROVED:2'));checks++;
}
{
  assert.deepEqual(CATALOG_DECLARATIONS34.counts,{tables:9,explicitIndexes:46,primaryKeyAutoindexes:8,foreignKeys:39});
  assert.deepEqual(CATALOG_DECLARATIONS34.acceptedLogicalImageWidths,[42,47,22]);
  assert.equal(CATALOG_DECLARATIONS34.schemaLimit,64);
  check(!CATALOG_DECLARATIONS34.operationallyAccepted);
  check(CATALOG_DECLARATIONS34.foreignKeys.every(k=>k.onUpdate==='NO ACTION'&&k.onDelete==='NO ACTION'&&typeof k.timing==='string'));
  const fixture=encodeA23SyntheticBaseline();
  const receiver=BoundedV2PhysicalObservation.receiver(fixture.bytes.length,fixture.digest,262144);
  receiver.write(fixture.bytes);const observed=receiver.end();
  const compared=compareBoundedV2(observed,'U2_PRE_ENFORCEMENT');
  assert.equal(compared.status,'BASELINE_MATCH');check(!compared.operationallyAccepted);checks++;
}
{
  const fixture=encodeA23SyntheticBaseline(),bytes=Buffer.from(fixture.bytes);
  bytes.writeUInt32BE(2,40); // first projection allows exactly one physical row
  const digest=createHash('sha256').update(bytes).digest('hex');
  assert.throws(()=>BoundedV2PhysicalObservation.fromFixture(bytes,digest,262144));
  assert.throws(()=>BoundedV2PhysicalObservation.receiver(262145,fixture.digest,262144));
  // First schema inventory cell begins after first projection and its integer.
  const at=69,old=fixture.bytes.readUInt32BE(at+1);
  assert.equal(fixture.bytes[at],2);
  const larger=Buffer.concat([fixture.bytes.subarray(0,at+5),Buffer.alloc(32769,120),fixture.bytes.subarray(at+5+old)]);
  larger.writeUInt32BE(32769,at+1);larger.writeBigUInt64BE(BigInt(larger.length),16);
  const largerDigest=createHash('sha256').update(larger).digest('hex');
  assert.throws(()=>BoundedV2PhysicalObservation.fromFixture(larger,largerDigest,262144),/A34_BINARY_CELL_LIMIT/);
  let cursor=at;const rowCells:Buffer[]=[];
  for(let c=0;c<4;c++){
    const length=fixture.bytes.readUInt32BE(cursor+1);
    const payload=c<2?Buffer.alloc(32768,120):fixture.bytes.subarray(cursor+5,cursor+5+length);
    const header=Buffer.alloc(5);header[0]=fixture.bytes[cursor];header.writeUInt32BE(payload.length,1);
    rowCells.push(header,payload);cursor+=5+length;
  }
  const oversizedRow=Buffer.concat([fixture.bytes.subarray(0,at),...rowCells,fixture.bytes.subarray(cursor)]);
  oversizedRow.writeBigUInt64BE(BigInt(oversizedRow.length),16);
  const rowDigest=createHash('sha256').update(oversizedRow).digest('hex');
  assert.throws(()=>BoundedV2PhysicalObservation.fromFixture(oversizedRow,rowDigest,262144),/A34_BINARY_ROW_LIMIT/);checks++;
}
{
  const r=resourceProof34();assert.equal(r.disk.terms.length,10);
  check(!r.accountingComplete&&!r.preventiveReservationComplete);
  assert.equal(r.memory.maximumBytes,null);assert.equal(r.disk.maximumBytes,null);
  assert.equal(r.derivations.simultaneousWirePayloadBytes,524288);
  assert.equal(r.derivations.maximumFrames,8278);checks++;
}
}
if(process.argv.includes('--a35-only')){
  for(const [needle,replacement]of [['NOT DEFERRABLE INITIALLY IMMEDIATE','DEFERRABLE INITIALLY DEFERRED'],
    ['DEFERRABLE INITIALLY DEFERRED','NOT DEFERRABLE INITIALLY IMMEDIATE']]){
    const source=Buffer.from(encodeA23SyntheticBaseline().bytes);let at=32,mutated:Buffer|undefined;
    for(let projection=0;projection<86&&!mutated;projection++){
      const columns=source.readUInt16BE(at+4),rows=source.readUInt32BE(at+8);at+=12;
      for(let cell=0;cell<rows*columns;cell++){
        const header=at,tag=source[at],length=source.readUInt32BE(at+1);at+=5;
        if(tag===2&&source.subarray(at,at+length).toString('utf8').includes(needle)){
          const text=Buffer.from(source.subarray(at,at+length).toString('utf8').replace(needle,replacement));
          const frame=Buffer.alloc(5);frame[0]=2;frame.writeUInt32BE(text.length,1);
          mutated=Buffer.concat([source.subarray(0,header),frame,text,source.subarray(at+length)]);
          mutated.writeBigUInt64BE(BigInt(mutated.length),16);break;
        }at+=length;
      }
    }
    check(mutated);const digest=createHash('sha256').update(mutated!).digest('hex');
    const observed=BoundedV2PhysicalObservation.fromFixture(mutated!,digest,262144);
    assert.notEqual(compareBoundedV2(observed,'U2_PRE_ENFORCEMENT').status,'BASELINE_MATCH');checks++;
  }
  for(const [size,flags,destination]of [[16384,1,65536],[4096,0,4096],[8192,3,65536]]){
    const o=new MappingEvidence33();mapping(o,1,7);
    if(flags===3)mapping(o,2,7,65536,12288);
    o.observe({event:'memory-entry',id:3,scope:3,tid:1,tgid:1,mmspace:7,syscall:25,args:[4096,12288,size,flags,destination,0]});
    o.observe({event:'memory-exit',id:3,tid:1,result:destination,failed:false});
    const live=o.finish().mappingLifetimes.live.filter(s=>s.id===1);
    assert.equal(live.length,1);assert.equal(live[0].start,String(destination));
    assert.equal(live[0].end,String(destination+size));assert.equal(live[0].fileOffset,'0');checks++;
  }
  {
    const o=new MappingEvidence33();mapping(o,1,7);
    syscall(o,2,7,10,8192,4096,3);syscall(o,3,7,10,8192,4096,1);
    assert.equal(o.finish().mappingLifetimes.live.length,1);
    o.observe({event:'mmspace-lineage',parentMM:7,mmspace:8,flags:0});
    syscall(o,4,8,11,8192,4096);
    assert.equal(o.finish().mappingLifetimes.live.filter(s=>s.mmspace===7).length,1);
    assert.equal(o.finish().mappingLifetimes.live.filter(s=>s.mmspace===8).length,2);checks++;
  }
  {
    const o=new MappingEvidence33();mapping(o,1,7);
    o.observe({event:'memory-entry',id:2,scope:2,tid:1,tgid:1,mmspace:7,syscall:25,args:[4096,12288,12288,5,0,0]});
    o.observe({event:'memory-exit',id:2,tid:1,result:65536,failed:false});
    const p=o.finish();assert.equal(p.mappingLifetimes.live.length,0);
    check(p.mappingLifetimes.invalidations[0].removedFromTrustedLedgerNotPhysicallyReleased===true);checks++;
  }
  function fdCall(o:DescriptorEvidence35,operation35:number,nr:number,args:number[],result:number,table=1,tid=1){
    o.observe({event:'syscall-entry',tid,epoch:1,operation35,fdtable:table,mmspace:7,nr,args});
    o.observe({event:'syscall-exit',tid,epoch:1,operation35,fdtable:table,mmspace:7,nr,result});
  }
  {
    const o=new DescriptorEvidence35();
    fdCall(o,1,257,[0,0,0x80000,0,0,0],9);
    fdCall(o,2,3,[9,0,0,0,0,0],-4);
    assert.equal(o.finish().tables[0].bindings.length,1);
    fdCall(o,3,32,[9,0,0,0,0,0],10);
    o.observe({event:'exec-resource-lineage',tid:1,oldTable:1,fdtable:2});
    assert.deepEqual(o.finish().tables.find(t=>t.id===2)!.bindings.map(b=>b.fd),[10]);checks++;
  }
  {
    const o=new DescriptorEvidence35();o.observe({event:'initial-resource-lineage',tid:1,fdtable:1});
    fdCall(o,1,257,[0,0,0,0,0,0],9);
    o.observe({event:'mmspace-lineage',parent:1,child:2,parentTable:1,fdtable:1,flags:0x400});
    fdCall(o,2,3,[9,0,0,0,0,0],0,1,2);
    assert.equal(o.finish().tables.find(t=>t.id===1)!.bindings.length,0);
    fdCall(o,3,257,[0,0,0,0,0,0],9);
    o.observe({event:'mmspace-lineage',parent:1,child:3,parentTable:1,fdtable:3,flags:0});
    fdCall(o,4,3,[9,0,0,0,0,0],0,3,3);
    assert.equal(o.finish().tables.find(t=>t.id===1)!.bindings.length,1);checks++;
    fdCall(o,5,436,[9,9,2,0,0,0],0);
    o.observe({event:'fd-table-split',tid:1,table:4});
    assert.equal(o.finish().tables.find(t=>t.id===1)!.bindings.length,1);
    assert.equal(o.finish().tables.find(t=>t.id===4)!.bindings.length,0);checks++;
  }
  {
    const matrix=phaseResourceMatrix35();assert.equal(matrix.length,23*8);
    assert.equal(diskObligationMatrix35().length,10);
    check(matrix.every(r=>r.sourceLocation.includes('#')&&r.maximumTotalBytes===null));
    assert.throws(()=>requireDiskReservation35(),/A35_DISK_RESERVATION_UNPROVED/);checks++;
  }
  {
    const directory=mkdtempSync('/tmp/rahal-p212-a35-wire-'),file=directory+'/trace.jsonl';
    try{
      const record='{\"event\":\"supplementary\",\"data\":\"'+'é'.repeat(32768)+'\"}\n';
      writeFileSync(file,record);
      assert.throws(()=>collectCurrentRuntime28(file),/A28_TRACE_LINE_BOUND/);checks++;
      const prefix='{\"event\":\"supplementary\",\"data\":\"',suffix='\"}\n';
      const exact=prefix+'a'.repeat(65535-Buffer.byteLength(prefix+suffix)+1)+suffix;
      assert.equal(Buffer.byteLength(exact)-1,65535);
      writeFileSync(file,exact+'{\"event\":\"trace-ended\",\"rootExit\":0}\n');
      check(!collectCurrentRuntime28(file).runtimeClosureComplete);checks++;
    }finally{unlinkSync(file);rmdirSync(directory);}
  }
}
console.log(JSON.stringify({focusedCases:checks,classification:'BUILD_SOURCE_CHECKS_ONLY',
  fullIntegratedQualification:'DEFERRED',applicationAdmission:'CLOSED',U2:'OPEN'}));
