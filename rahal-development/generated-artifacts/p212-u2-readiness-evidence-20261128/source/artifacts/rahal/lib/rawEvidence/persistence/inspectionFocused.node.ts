/** A23 ONLY. Explicit selected disposable probes, not the U2 test package. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { childEnvironment } from './childEnvironment.node.ts';
import { createHash } from 'node:crypto';
import { constants,openSync,closeSync,fstatSync,readFileSync,readlinkSync,writeFileSync,mkdtempSync,
  rmSync,ftruncateSync,writeSync,realpathSync,statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sqlite from 'node:sqlite';
import { A22_NATIVE_PINS } from './inspectionPins.node.ts';
import { A23_NATIVE_PINS } from './inspectionA23Pins.node.ts';
import { loadPrivateA23Support,loadSealedA23Support,installA23WorkerCeiling,digestDescriptor,A23_CGROUP_BYTES } from './inspectionAddressSpace.node.ts';
import { BoundedV2PhysicalObservation,A23_REGISTRY_TOTALS } from './boundedObservation.node.ts';
import { compareBoundedV2,encodeA23SyntheticBaseline,A23_COMPARATOR_WORKSPACE } from './boundedComparator.node.ts';
import { sameStreamingSql } from './boundedSqlTokens.node.ts';
import { V2_RETAINED_SCHEMA_SQL,V2_TABLE_SQL,V2_METADATA } from './sqlite.node.ts';
import { a23ResourceLedger } from './inspectionBudget.node.ts';
import type { Policy } from './model.ts';
const root=dirname(fileURLToPath(import.meta.url));
const artifacts=join(root,'native-artifacts/a23');
const runtime='/tmp/rahal-a22-build/node-v26.13.0-linux-x64/bin/node';
const cgroupParent='/sys/fs/cgroup/user.slice/shell.slice';
const stringify=(o:unknown)=>JSON.stringify(o,(_,v)=>typeof v==='bigint'?v.toString():v);
const hash=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
type Statement={get(...v:(string|number|bigint)[]):Record<string,unknown>|undefined;run(...v:(string|number)[]):unknown;close():void};
type DB={prepare(sql:string):Statement;exec(sql:string):void;close():void;loadExtension(path:string,entry?:string):void;enableLoadExtension(b:boolean):void};
const {Database}=sqlite as unknown as {Database:new(path:string,options:object)=>DB};
const get=(db:DB,sql:string,...args:(string|number)[])=>{
  const s=db.prepare(sql);try{return s.get(...args.map(v=>typeof v==='number'?BigInt(v):v));}
  catch(error){throw new Error(stringify({query:sql,args,error:String(error),code:(error as {errcode?:number}).errcode}));}
  finally{s.close();}
};
const run=(db:DB,sql:string,...args:(string|number)[])=>{const s=db.prepare(sql);try{return s.run(...args);}finally{s.close();}};
const caps=[262144,65536,48,1000,500,250000000,1000,1,50000,32766,1000,0,1000,64,1000];
function connection(cap=268435456,override:Readonly<Record<number,number>>={}){
  const db=new Database(':memory:',{allowExtension:true,defensive:true});
  try {
    db.loadExtension('/proc/self/fd/7','sqlite3_catalogcapture_init');
    assert.equal(get(db,'SELECT a22_configure(64,?,?,?,?) AS n',262144,cap,A23_REGISTRY_TOTALS.rows,A23_REGISTRY_TOTALS.cells)?.n,64);
    const readbacks=caps.map((v,id)=>{
      const desired=override[id]??v;
      assert.equal(get(db,'SELECT a23_limit(?,?) AS n',id,desired)?.n,desired);
      assert.equal(get(db,'SELECT a23_limit(?,-1) AS n',id)?.n,desired);return desired;
    });
    db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA temp_store=MEMORY;PRAGMA cache_size=-32;PRAGMA mmap_size=0;');
    assert.equal(get(db,'PRAGMA trusted_schema')?.trusted_schema,0);
    assert.equal(get(db,'PRAGMA cache_size')?.cache_size,-32);
    db.enableLoadExtension(false);return {db,readbacks};
  }catch(e){db.close();throw e;}
}
function attach(db:DB,path:string){run(db,'ATTACH DATABASE ? AS scratch',path);}
async function worker(kind:string){
  assert.equal(process.version,'v26.13.0');
  const support=loadSealedA23Support(6);
  const group=readlinkSync('/proc/self/fd/8').replace(/^\/sys\/fs\/cgroup/,'');
  const actual=statSync(`/sys/fs/cgroup${group}`,{bigint:true}),fd=fstatSync(8,{bigint:true});
  assert.equal(actual.dev,fd.dev);assert.equal(actual.ino,fd.ino);
  for(const [name,value]of Object.entries({'memory.max':'536870912','memory.swap.max':'0','memory.oom.group':'1','pids.max':'16'}))
    assert.equal(readFileSync(`/proc/self/fd/8/${name}`,'utf8').trim(),value);
  if(kind==='oom')support.prepareOomFixture();
  const address=installA23WorkerCeiling(support,group);
  const result:Record<string,unknown>={case:kind,address};
  if(kind==='address')result.boundary=support.probe();
  else if(kind==='binary'){
    const fixture=encodeA23SyntheticBaseline(),o=BoundedV2PhysicalObservation.fromFixture(fixture.bytes,fixture.digest,fixture.bytes.length);
    const positive=compareBoundedV2(o,'U2_PRE_ENFORCEMENT');assert.equal(positive.status,'BASELINE_MATCH');
    assert.equal('finish' in BoundedV2PhysicalObservation,false);
    const wrongStorage=Buffer.from(fixture.bytes);wrongStorage[44]=2;
    assert.throws(()=>BoundedV2PhysicalObservation.fromFixture(wrongStorage,hash(wrongStorage),wrongStorage.length),/STORAGE_CLASS/);
    fixture.bytes[0]^=1;assert.equal(o.digest,fixture.digest);assert.equal(compareBoundedV2(o,'U2_PRE_ENFORCEMENT').status,'BASELINE_MATCH');
    assert.throws(()=>BoundedV2PhysicalObservation.fromFixture(fixture.bytes,hash(fixture.bytes),fixture.bytes.length));
    const negative=encodeA23SyntheticBaseline();
    const at=negative.bytes.indexOf(Buffer.from('NOT NULL'));assert.ok(at>0);
    negative.bytes.write('NOT FULL',at);
    const no=BoundedV2PhysicalObservation.fromFixture(negative.bytes,hash(negative.bytes),negative.bytes.length);
    assert.equal(compareBoundedV2(no,'U2_PRE_ENFORCEMENT').status,'INCOMPATIBLE');
    const t=(s:string)=>{const b=Buffer.from(s);return {length:b.length,byte:(i:number)=>b[i]};};
    assert.ok(sameStreamingSql(t(" SELECT 'a''b' /*comment*/ ;"),t("SELECT 'a''b'")));
    assert.ok(!sameStreamingSql(t("SELECT 'a b'"),t("SELECT 'ab'")));
    assert.throws(()=>sameStreamingSql(t("SELECT 'unclosed"),t('SELECT 1')));
    assert.throws(()=>BoundedV2PhysicalObservation.fromFixture(negative.bytes,hash(negative.bytes),negative.bytes.length-1));
    assert.throws(()=>compareBoundedV2({digest:fixture.digest} as BoundedV2PhysicalObservation,'U2_PRE_ENFORCEMENT'),/UNBRANDED/);
    const guard=encodeA23SyntheticBaseline().bytes;
    assert.equal(guard.subarray(74,79).toString(),'table');
    const replaced=Buffer.concat([guard.subarray(0,74),Buffer.from('trigger'),guard.subarray(79)]);
    replaced.writeUInt32BE(7,70);replaced.writeBigUInt64BE(BigInt(replaced.length),16);
    const guarded=compareBoundedV2(BoundedV2PhysicalObservation.fromFixture(replaced,hash(replaced),replaced.length),'U2_PRE_ENFORCEMENT');
    assert.equal(guarded.status,'INCOMPATIBLE');assert.equal(parseInt(guarded.differenceBitsHex.slice(4,8),16)&256,256);
    result.binary={bytes:o.byteLength,counts:A23_REGISTRY_TOTALS,positive,negative:compareBoundedV2(no,'U2_PRE_ENFORCEMENT'),workspace:A23_COMPARATOR_WORKSPACE};
    result.ledger=a23ResourceLedger(address,o.byteLength);
  }else if(kind==='native'||kind==='parser'){
    const dir=mkdtempSync(join(tmpdir(),'rahal-a23-disposable-'));
    try{
      if(kind==='native'){
        const path=join(dir,'synthetic.sqlite'),seed=new Database(path,{allowExtension:false,defensive:true});
        try{seed.exec(`PRAGMA page_size=4096;${V2_RETAINED_SCHEMA_SQL}
          PRAGMA application_id=${V2_METADATA.application_id};PRAGMA user_version=2;
          INSERT INTO meta VALUES(1,2,'RAHAL_RAW_EVIDENCE_SQLITE_V2','seed-fixture',1,1,'{}');`);}finally{seed.close();}
        const before=hash(readFileSync(path)),{db,readbacks}=connection();
        let bytes=0;
        try{
          attach(db,path);db.exec('PRAGMA scratch.mmap_size=0');
          assert.equal(get(db,'PRAGMA scratch.mmap_size')?.mmap_size,0);db.exec('BEGIN');
          const receipt=get(db,'SELECT a22_preflight() AS n')!.n as Uint8Array;
          const v=new DataView(receipt.buffer,receipt.byteOffset,48);
          const totals=[0,8,16,24,32,40].map(n=>Number(v.getBigUint64(n)));bytes=totals[0];
          const captured=get(db,'SELECT a22_capture() AS n')!.n as Uint8Array;assert.equal(captured.length,bytes);
          writeFileSync(join(artifacts,'synthetic-native-baseline.bin'),captured,{mode:0o600});
          const observation=BoundedV2PhysicalObservation.fromFixture(captured,hash(captured),bytes);
          const comparison=compareBoundedV2(observation,'U2_PRE_ENFORCEMENT');assert.equal(comparison.status,'BASELINE_MATCH',stringify(comparison));
          result.native={totals,readbacks,comparison,largestApprovedDDL:Math.max(...Object.values(V2_TABLE_SQL).map(s=>Buffer.byteLength(s)))};
          db.exec('ROLLBACK');
        }finally{db.close();}
        const exact=connection(bytes).db;
        try{
          attach(exact,path);exact.exec('BEGIN');
          const preflight=get(exact,'SELECT a22_preflight() AS n')!.n as Uint8Array;
          assert.equal(Number(new DataView(preflight.buffer,preflight.byteOffset,48).getBigUint64(0)),bytes);
          assert.equal((get(exact,'SELECT a22_capture() AS n')!.n as Uint8Array).byteLength,bytes);
        }finally{exact.close();}
        const refused=connection(bytes-1).db;
        try{attach(refused,path);refused.exec('BEGIN');assert.throws(()=>get(refused,'SELECT a22_preflight()'),/A22_NATIVE_CAPTURE_REFUSED/);}
        finally{refused.close();}
        assert.equal(hash(readFileSync(path)),before);result.sourceUnchanged=true;result.exactNativeCap=bytes;result.oneByteUnderCap='REFUSED';
      }else{
        let ordinal=0;
        const check=(ddl:string,overrides:Record<number,number>)=>{
          const path=join(dir,`schema-${ordinal++}.sqlite`),seed=new Database(path,{allowExtension:false,defensive:true});
          let saved=0;
          try{seed.exec(ddl);saved=Number(get(seed,"SELECT max(length(CAST(sql AS BLOB))) AS n FROM sqlite_schema")?.n);}
          finally{seed.close();}
          const {db}=connection(268435456,overrides);let error:string|null=null;
          try{try{attach(db,path);}catch(e){error=String(e);}
            if(error)assert.equal(get(db,"SELECT count(*) AS n FROM pragma_database_list WHERE name='scratch'")?.n,0);
          }finally{db.close();}
          return {saved,error};
        };
        const sql=(n:number)=>{const base='CREATE TABLE t(a INTEGER /*'+'*/'+')';return 'CREATE TABLE t(a INTEGER /*'+'x'.repeat(n-base.length)+'*/)';};
        const exact=check(sql(65536),{1:65536}),over=check(sql(65537),{1:65536});
        assert.equal(exact.saved,65536);assert.equal(exact.error,null);assert.match(over.error!,/too (?:big|large)|string|length/i);
        const columns=check('CREATE TABLE t('+Array.from({length:48},(_,n)=>`a${n} INTEGER`).join(',')+')',{2:48});
        const columnsOver=check('CREATE TABLE t('+Array.from({length:49},(_,n)=>`a${n} INTEGER`).join(',')+')',{2:48});
        assert.equal(columns.error,null);assert.match(columnsOver.error!,/too many columns/);
        const ddl=(n:number)=>Array.from({length:n},(_,i)=>`CREATE TABLE t${i}(n INTEGER);`).join('');
        const objects=check(ddl(63),{}),objectsOver=check(ddl(64),{});
        assert.equal(objects.error,null);assert.match(objectsOver.error!,/too many schema objects/);
        const nested=(n:number)=>`CREATE TABLE t(a INTEGER CHECK(${'('.repeat(n)}1${')'.repeat(n)}))`;
        let low=0,high=128;
        while(high-low>1){const mid=(low+high)>>1;if(check(nested(mid),{12:64}).error)high=mid;else low=mid;}
        const depth=check(nested(low),{12:64}),depthOver=check(nested(high),{12:64});
        assert.equal(depth.error,null);assert.match(depthOver.error!,/parser|depth|stack|recursion limit/i);
        result.parser={exact,over,columns,columnsOver,objects,objectsOver,depthLimit:64,maximumNesting:low,oneMoreNesting:high,depth,depthOver,fixtureCount:ordinal};
      }
    }finally{rmSync(dir,{recursive:true});}
  }else if(kind==='storage'){
    const dir=mkdtempSync(join(tmpdir(),'rahal-a23-reserve-'));
    try{
      const source=join(dir,'source'),target=join(dir,'scratch');
      writeFileSync(source,Buffer.alloc(8192,7),{flag:'wx',mode:0o600});
      const input=openSync(source,constants.O_RDONLY|constants.O_NOFOLLOW),output=openSync(target,'wx+',0o600);
      try{
        const before=fstatSync(input,{bigint:true}),reservation=support.reserve(output,before.size);
        const b=readFileSync(input);writeSync(output,b,0,b.length,0);
        assert.equal(digestDescriptor(output),digestDescriptor(input));
        assert.equal(fstatSync(input,{bigint:true}).ctimeNs,before.ctimeNs);
        const sealed=support.seal(input);try{
          assert.ok(support.sealed(sealed));assert.equal(digestDescriptor(sealed),digestDescriptor(input));
          assert.throws(()=>ftruncateSync(sealed,0));assert.throws(()=>writeSync(sealed,Buffer.from([1]),0,1,0));
        }finally{closeSync(sealed);}
        result.storage={reservation,sourceUnchanged:true,sealedMutation:'REFUSED'};
      }finally{closeSync(input);closeSync(output);}
    }finally{rmSync(dir,{recursive:true});}
  }else if(kind==='lease'){
    const owner=await import('./storeOwnership.node.ts');
    const policy={
      raw:{maxDepth:32,maxNodes:10000,maxEncodedObservationBytes:100000,maxArrayLength:1000,maxObjectEntries:1000},
      parser:{maxBytes:100000,maxDepth:128,maxTokens:50000,maxContainerEntries:2000,maxStringCodeUnits:50000},
      maxActiveSessions:32,maxStreamsPerSession:16,maxStreams:256,maxCoordinatorInFlight:8,maxPendingOperations:8,maxPendingBytes:800000,
      maxPreparedRecords:256,maxPreparedBytes:8000000,maxPublishedRecords:1024,maxPublishedBytes:16000000,
      maxSessionRecords:512,maxSessionBytes:12000000,maxAccountRecords:1024,maxAccountBytes:16000000,
      maxRepositoryRecords:1024,maxRepositoryBytes:16000000,recoveryPageSize:2,maxRecoveryConcurrency:1,
      operationBudgetMs:5000,drainBudgetMs:1000,recoveryBudgetMs:10000,maxMetadataRows:2048,maxWalBytes:33554432,maxDatabaseBytes:67108864,
      maxInspectionSnapshotBytes:2097152,maxInspectionScratchBytes:4194304,maxInspectionSnapshots:1,maxInspectionProcesses:1,
      maxInspectionOutputBytes:2097152,maxInspectionBufferBytes:65536,inspectionCopyChunkBytes:65536,inspectionScratchAllowanceBytes:65536,
      inspectionLockWaitMs:100,inspectionBudgetMs:5000,inspectionLeaseBudgetMs:10000,
    } satisfies Policy; // Synthetic qualification policy, never a repository grant.
    const helper=join(artifacts,'storeLease.node');
    assert.equal(hash(readFileSync(helper)),A22_NATIVE_PINS.lease);
    await owner.withV2OwnershipFixture(helper,async binding=>{
      const start=async(mode:'seed'|'exclusive')=>{
        const child=owner.startV2OwnershipFixtureWorker({mode,binding,timeout:100});
        await new Promise<void>((resolve,reject)=>{
          const timeout=setTimeout(()=>{child.kill('SIGKILL');reject(Error('A23_LEASE_FIXTURE_TIMEOUT'));},5000);
          child.once('message',(v:unknown)=>{
            clearTimeout(timeout);
            if((v as {held?:string}).held===mode)resolve();else reject(Error(stringify(v)));
          });
          child.once('error',reject);
          child.once('close',code=>{clearTimeout(timeout);reject(Error(`A23_EARLY_FIXTURE_EXIT:${code}`));});
        });
        return child;
      };
      const seed=await start('seed');
      await new Promise<void>(resolve=>{seed.once('close',()=>resolve());seed.kill('SIGKILL');});
      const files=['catalog.sqlite','catalog.sqlite-wal','catalog.sqlite-shm'].map(n=>join(binding.root,n));
      const before=files.map(p=>hash(readFileSync(p)));
      let audit:unknown;
      try{
        await owner.inspectV2ReservedOwnershipFixture(binding,policy,{
          runtime,launcher:'/tmp/rahal-a22-build/inspectionLauncher',extension:'/tmp/rahal-a22-build/catalogCapture.so',
          cgroupParent,pidsMax:16,timeoutMs:5000,memoryBudget:268435456,limits:{},
          maximumCaptureBytes:2097152,maximumCellBytes:262144,maximumRows:656,maximumCells:4226,
        });
        assert.fail('ADMISSION_MUST_REMAIN_REFUSED');
      }catch(error){
        assert.match(String(error),/A22_MAXIMUM_LIVE_UNPROVED/);
        audit=(error as {audit?:unknown}).audit;assert.ok(audit);
        for(const k of ['sourceVerified','scratchDeleted','descriptorsClosed','leaseReleased'])
          assert.equal((audit as Record<string,unknown>)[k],true);
      }
      assert.deepEqual(files.map(p=>hash(readFileSync(p))),before);
      const exclusive=await start('exclusive');
      await new Promise<void>((resolve,reject)=>{
        exclusive.once('close',code=>code===0?resolve():reject(Error('A23_REACQUIRE_CLOSE')));
        exclusive.send('close');
      });
      result.lease={audit,sourceUnchanged:true,exclusiveReacquired:true,noInspectorWorkerSpawned:true,
        statementAndConnectionClosure:'not applicable: retained admission gate refused before opening',nativeMaterialization:'REFUSED'};
    });
    assert.equal(hash(readFileSync(helper)),A22_NATIVE_PINS.lease);
  }else if(kind==='oom')support.touchOomFixture();
  else throw Error('UNKNOWN_FOCUSED_CASE');
  return result;
}
async function parent(kind:string){
  assert.ok(['address','binary','native','parser','storage','lease','oom'].includes(kind));
  assert.equal(process.version,'v26.13.0');
  assert.equal(Number(statSync(artifacts).mode)&0o777,0o700);
  const support=loadPrivateA23Support(join(artifacts,'inspectionAddressSpace.node'),A23_NATIVE_PINS.support);
  const fds:number[]=[];
  const seal=(path:string,digest:string)=>{
    const input=openSync(realpathSync(path),constants.O_RDONLY|constants.O_NOFOLLOW);
    try{assert.equal(digestDescriptor(input),digest);const fd=support.seal(input);fds.push(fd);
      assert.ok(support.sealed(fd));assert.equal(digestDescriptor(fd),digest);return fd;
    }finally{closeSync(input);}
  };
  try{
    const node=seal(runtime,A22_NATIVE_PINS.executable),launcher=seal(join(artifacts,'inspectionLauncher'),A23_NATIVE_PINS.launcher);
    const helper=seal(join(artifacts,'inspectionAddressSpace.node'),A23_NATIVE_PINS.support),extension=seal(join(artifacts,'catalogCapture.so'),A23_NATIVE_PINS.extension);
    seal(join(artifacts,'storeLease.node'),A22_NATIVE_PINS.lease);
    const receipt=await new Promise<Record<string,unknown>>((resolve,reject)=>{
      const child=spawn('/proc/self/fd/5',[cgroupParent,String(A23_CGROUP_BYTES),'16',runtime,'--experimental-strip-types',
        fileURLToPath(import.meta.url),'--worker',kind],{
        env:childEnvironment({LD_LIBRARY_PATH:dirname(A22_NATIVE_PINS.supportPath)}),
        stdio:['ignore','pipe','pipe',node,'pipe',launcher,helper,extension],
      });
      const stdout=Buffer.alloc(2*1048576),stderr=Buffer.alloc(16384),control=Buffer.alloc(16384);
      let a=0,b=0,c=0,overflow=false,membershipVerified=false;
      const verifyLive=(pid:string,name:string,attempt=0)=>{
        if(membershipVerified)return;
        try{assert.equal(readFileSync(`/proc/${pid}/cgroup`,'utf8').trim(),`0::/user.slice/shell.slice/${name}`);membershipVerified=true;}
        catch{if(attempt<100)setTimeout(()=>verifyLive(pid,name,attempt+1),2);}
      };
      const append=(target:Buffer,offset:number,data:Buffer)=>{if(data.length>target.length-offset){overflow=true;child.kill('SIGTERM');return offset;}data.copy(target,offset);return offset+data.length;};
      child.stdout!.on('data',(d:Buffer)=>{a=append(stdout,a,d);});
      child.stderr!.on('data',(d:Buffer)=>{b=append(stderr,b,d);});
      (child.stdio[4] as import('node:stream').Readable).on('data',(d:Buffer)=>{
        c=append(control,c,d);
        const m=control.subarray(0,c).toString().match(/A23_START worker=(\d+) group=(rahal-a22-[0-9]+-[a-f0-9]+) /);
        if(m&&!membershipVerified)verifyLive(m[1],m[2]);
      });
      const timeout=setTimeout(()=>{child.kill('SIGTERM');},30000);
      const hard=setTimeout(()=>{child.kill('SIGKILL');reject(Error('A23_SUPERVISOR_TIMEOUT'));},32000);
      child.once('error',reject);
      child.once('close',(code,signal)=>{
        clearTimeout(timeout);clearTimeout(hard);
        const raw=control.subarray(0,c).toString(),out=stdout.subarray(0,a).toString(),err=stderr.subarray(0,b).toString();
        try{
          assert.ok(!overflow);assert.equal(signal,null);assert.ok(membershipVerified);
          const final=raw.match(/A23_FINAL worker=(\d+) status=(\d+) empty=1 removed=1 peak=(\d+) events=([a-f0-9]+)\n/);
          assert.ok(final);const events=Buffer.from(final[4],'hex').toString();
          if(kind==='oom'){assert.equal(code,127);assert.match(events,/oom_kill [1-9][0-9]*/);assert.equal(a,0);}
          else{assert.equal(code,0,err);assert.match(events,/oom_kill 0/);assert.match(raw,/A22_EXIT_V1 code=0/);}
          resolve({case:kind,exitCode:code,signal,membershipVerified,events,peak:final[3],
            inspectionDisposition:'REFUSED',control:raw,stdout:out,stderr:err,
            focusedResult:kind==='oom'?'EXPECTED_CONTAINMENT_REFUSAL':JSON.parse(out)});
        }catch(error){
          const failure={error:String(error),code,signal,control:raw,stdout:out,stderr:err};
          writeFileSync(join(artifacts,`failed-${kind}.json`),stringify(failure)+'\n',{mode:0o600});
          reject(new Error(stringify(failure)));
        }
      });
    });
    writeFileSync(join(artifacts,`receipt-${kind}.json`),stringify(receipt)+'\n',{mode:0o600});
    console.log(stringify({case:kind,exitCode:receipt.exitCode,inspectionDisposition:receipt.inspectionDisposition,
      receipt:join(artifacts,`receipt-${kind}.json`),focusedResult:kind==='oom'?receipt.focusedResult:'FOCUSED_CHECKS_COMPLETED'}));
  }finally{for(const fd of fds)closeSync(fd);}
}
if((import.meta as ImportMeta&{main?:boolean}).main){
  if(process.argv[2]==='--worker')worker(process.argv[3]).then(o=>console.log(stringify(o))).catch(e=>{console.error(String(e));process.exitCode=1;});
  else parent(process.argv[2]).catch(e=>{console.error(String(e));process.exitCode=1;});
}
