import { childEnvironment } from './childEnvironment.node.ts';
import { boundedReadinessEvidence24 } from './readinessEvidenceA24.node.ts';
/** Bundled immutable process entry only. No workspace imports at runtime. */
import { createHash } from 'node:crypto';
import { closeSync,constants,fstatSync,openSync,readFileSync,readSync,readlinkSync,writeSync } from 'node:fs';
import { spawn } from 'node:child_process';
import * as sqlite from 'node:sqlite';
import { insist } from './model.ts';
import { A24FrameReceiver,a24Header } from './inspectionProtocolA24.node.ts';
import { A24_SQL_LIMITS,A24_U2_ENVELOPE } from './inspectionEnvelopeA24.node.ts';
import { compareBoundedV2 } from './boundedComparator.node.ts';
import { runA24WorkerProbes } from './inspectionProbesA24.node.ts';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';
import type { A23NativeSupport } from './inspectionAddressSpace.node.ts';
const json=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
const hash=(v:Uint8Array)=>createHash('sha256').update(v).digest('hex');
type Support=A23NativeSupport&{waitByte(fd:number):void;blocking(fd:number):void};
type Statement={get(...v:(string|bigint)[]):Record<string,unknown>|undefined;run(...v:string[]):unknown;close():void};
type DB={prepare(s:string):Statement;exec(s:string):void;close():void;loadExtension(path:string,entry?:string):void;enableLoadExtension(v:boolean):void};
const {Database}=sqlite as unknown as{Database:new(path:string,options:object)=>DB};
function native():Support{
  const m={exports:{}};process.dlopen(m,'/proc/self/fd/7');
  const n=m.exports as Support;insist(n.sealed(3)&&n.sealed(4)&&n.sealed(5)&&n.sealed(6)&&n.sealed(7)&&n.sealed(11),'A24_UNSEALED_ARTIFACT');
  return n;
}
function boundedText(path:string,maximum=1048576){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try{
    const b=Buffer.allocUnsafeSlow(maximum+1),n=readSync(fd,b,0,b.length,0);
    insist(n<=maximum,'A24_PROC_BOUND');return b.subarray(0,n).toString();
  }finally{closeSync(fd);}
}
function group(fd:number){
  const names=['memory.current','memory.peak','memory.stat','memory.events','memory.events.local','memory.max','memory.swap.max','pids.max','cgroup.procs'];
  return Object.fromEntries(names.map(n=>[n,boundedText(`/proc/self/fd/${fd}/${n}`,16384)]));
}
function proc(pid:number){
  const base=`/proc/${pid}`;
  const smaps=boundedText(`${base}/smaps`,2097152);
  const maps=boundedText(`${base}/maps`,1048576);
  const address=BigInt('0x'+maps.split('-')[0]);let pageOwnership:unknown;
  let descriptor:number|undefined;
  try{
    descriptor=openSync(`${base}/pagemap`,constants.O_RDONLY|constants.O_NOFOLLOW);
    const entry=Buffer.alloc(8),offset=address/4096n*8n;
    insist(offset<=BigInt(Number.MAX_SAFE_INTEGER)&&readSync(descriptor,entry,0,8,Number(offset))===8,'A24_PAGEMAP_READ');
    const bits=entry.readBigUInt64LE(),pfn=bits&((1n<<55n)-1n);
    let owner:unknown;
    try{
      const cg=openSync('/proc/kpagecgroup',constants.O_RDONLY|constants.O_NOFOLLOW);
      try{
        if(pfn>0n&&pfn*8n<=BigInt(Number.MAX_SAFE_INTEGER)){
          const b=Buffer.alloc(8);insist(readSync(cg,b,0,8,Number(pfn*8n))===8,'A24_KPAGE_READ');owner=b.readBigUInt64LE().toString();
        }else owner='PFN_REDACTED_NO_CHARGE_OWNER_PROOF';
      }finally{closeSync(cg);}
    }catch(e){owner={error:(e as NodeJS.ErrnoException).code};}
    pageOwnership={sampleAddress:address.toString(16),present:(bits>>63n)===1n,pfnDisclosed:pfn!==0n,owner,
      interpretation:'one sample only; cannot establish every resident-page charge from RSS or memory.stat alone'};
  }catch(e){pageOwnership={error:String(e)};}finally{if(descriptor!==undefined)closeSync(descriptor);}
  const sections=smaps.split(/(?=^[0-9a-f]+-[0-9a-f]+ )/m);
  const relevant=sections.filter(s=>/memfd:|libatomic|libc\.so|libstdc\+\+|ld-linux|\/dev\/shm|catalog\.sqlite/.test(s));
  return {pid,status:boundedText(`${base}/status`,65536),rollup:boundedText(`${base}/smaps_rollup`,65536),
    membership:boundedText(`${base}/cgroup`,4096),relevantSmaps:relevant.join(''),
    maps,pageOwnership,
    ownership:{uid:process.getuid?.(),artifactCharge:'new sealed artifact pages first written by bootstrap inside supervisor group; shared system/file pages require parent attribution'}};
}
function install(n:Support,role:'supervisor'|'worker'){
  const path=readlinkSync('/proc/self/fd/8'),membership=boundedText('/proc/self/cgroup',4096).trim();
  const fd=fstatSync(8,{bigint:true}),actual=openSync(path,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);
  try{const s=fstatSync(actual,{bigint:true});insist(fd.ino===s.ino&&fd.dev===s.dev,'A24_GROUP_IDENTITY');}finally{closeSync(actual);}
  insist(membership===`0::${path.replace('/sys/fs/cgroup','')}`,'A24_GROUP_MEMBERSHIP');
  const effective=group(8),expected=role==='supervisor'?'268435456':'536870912';
  insist(effective['memory.max'].trim()===expected&&effective['memory.swap.max'].trim()==='0'
    &&effective['pids.max'].trim()===(role==='supervisor'?'24':'16'),'A24_GROUP_CONTROLS');
  const maps=boundedText('/proc/self/maps'),before=boundedText('/proc/self/status',65536),address=n.install();
  insist(address.headroom===268435456n&&address.soft===address.hard&&address.ceiling===address.baseline+268435456n,'A24_AS_READBACK');
  return {role,pid:process.pid,membership,effective,maps,before,address};
}
const scalar=(db:DB,sql:string,...args:(string|number)[])=>{
  const s=db.prepare(sql);
  return withInspectionCleanup(()=>s.get(...args.map(x=>typeof x==='number'?BigInt(x):x)),()=>s.close());
};
async function worker(){
  const n=native();
  // Supervisor forks before clamping its hard AS limit; this start byte is
  // sent only after its own ceiling is installed. No SQLite precedes it.
  n.waitByte(0);
  insist(process.argv[3].length<=16384,'A24_WORKER_CONFIG');
  const c=JSON.parse(process.argv[3]) as{scratch:string;nonce:string;fault:string};
  if(c.fault==='oom')n.prepareOomFixture();
  const workerBootstrap=install(n,'worker');
  if(c.fault==='oom')n.touchOomFixture();
  if(c.fault==='nonzero')process.exit(71);
  if(c.fault==='timeout'){n.waitByte(0);process.exit(72);}
  const db=new Database(':memory:',{allowExtension:true,defensive:true});
  let captured:Uint8Array|undefined,sqliteIdentity:unknown,shm:unknown;
  withInspectionCleanup(()=>{
    const identity=scalar(db,'SELECT sqlite_version() AS version,sqlite_source_id() AS sourceId');
    sqliteIdentity=identity;
    insist(identity?.version==='3.54.0'&&identity.sourceId==='2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3','A24_EMBEDDED_IDENTITY');
    db.loadExtension('/proc/self/fd/6','sqlite3_catalogcapture_init');
    insist(scalar(db,'SELECT a22_configure(64,?,?,?,?) AS n',262144,Number(A24_U2_ENVELOPE.maximumPayload),656,4226)?.n===64,'A24_CAPTURE_CONFIGURATION');
    for(const [id,value]of A24_SQL_LIMITS.entries()){
      insist(scalar(db,'SELECT a23_limit(?,?) AS n',id,value)?.n===value,'A24_LIMIT_SET');
      insist(scalar(db,'SELECT a23_limit(?,-1) AS n',id)?.n===value,'A24_LIMIT_READBACK');
    }
    db.exec('PRAGMA trusted_schema=OFF;PRAGMA query_only=ON;PRAGMA temp_store=MEMORY;PRAGMA cache_size=-32;PRAGMA mmap_size=0');
    db.enableLoadExtension(false);
    const stmt=db.prepare('ATTACH DATABASE ? AS scratch');try{stmt.run(c.scratch);}finally{stmt.close();}
    db.exec('PRAGMA scratch.mmap_size=0;PRAGMA scratch.cache_size=-32');
    insist(scalar(db,'PRAGMA scratch.mmap_size')?.mmap_size===0,'A24_MMAP');
    db.exec('BEGIN');
    const measured=scalar(db,'SELECT a22_preflight() AS n')!.n as Uint8Array;
    const length=new DataView(measured.buffer,measured.byteOffset,measured.byteLength).getBigUint64(0);
    insist(length<=A24_U2_ENVELOPE.maximumPayload,'A24_CAPTURE_MAXIMUM');
    captured=scalar(db,'SELECT a22_capture() AS n')!.n as Uint8Array;
    insist(BigInt(captured.byteLength)===length,'A24_CAPTURE_COMPLETE');
    const fd=openSync(c.scratch+'-shm',constants.O_RDONLY|constants.O_NOFOLLOW);
    try{
      const s=fstatSync(fd),header=Buffer.alloc(96);
      insist(s.isFile()&&s.size===32768&&readSync(fd,header,0,header.length,0)===96
        &&header.readUInt32LE(0)===3007000&&header[12]===1&&header.readUInt32LE(16)>0,'A24_SHM_RECONSTRUCTION');
      shm={bytes:s.size,device:s.dev,inode:s.ino,header:header.toString('hex'),walFrames:header.readUInt32LE(16)};
    }finally{closeSync(fd);}
    db.exec('ROLLBACK');
  },()=>db.close());
  insist(captured,'A24_INCOMPLETE_CAPTURE');
  // Immutable worker code reaches this only after every statement and DB close.
  const probes=c.fault==='probes'?runA24WorkerProbes(captured):undefined;
  const boundary=c.fault==='probes'?n.probe():undefined;
  const json=boundedReadinessEvidence24;
  const evidence=Buffer.from(json({workerBootstrap,sqliteIdentity,shm,closedStatementsAndDatabase:true,probes,boundary}));
  insist(evidence.length<=65536,'A24_READY_BOUND');
  const prefix=Buffer.alloc(4);prefix.writeUInt32BE(evidence.length);
  n.blocking(13);writeSync(13,prefix);writeSync(13,evidence);n.waitByte(0);
  n.blocking(1);
  const h=a24Header({stage:'U2_PRE_ENFORCEMENT',workerPid:process.pid,nonce:c.nonce},BigInt(captured.byteLength),hash(captured));
  if(c.fault==='truncated'){writeSync(1,h.subarray(0,40));return;}
  writeSync(1,h);
  for(let at=0;at<captured.byteLength;){
    const bytes=writeSync(1,captured,at,Math.min(65536,captured.byteLength-at));insist(bytes>0,'A24_OUTPUT_WRITE');at+=bytes;
  }
  if(c.fault==='trailing')writeSync(1,Buffer.from([1]));
}
async function supervisor(){
  const n=native(),fault=process.env.RAHAL_A24_FAULT??'none';
  if(fault==='supervisor-oom')n.prepareOomFixture();
  insist(process.argv[3].length<=8192,'A24_SUPERVISOR_CONFIG');
  const config=JSON.parse(process.argv[3]) as{scratch:string;nonce:string};
  const child=spawn('/proc/self/fd/5',['--worker',json({...config,fault})],{
    env:childEnvironment({LD_PRELOAD:'/proc/self/fd/11'}),stdio:['pipe','pipe','pipe',3,4,5,6,7,10,'ignore','ignore',11,12,'pipe'],
  });
  insist(child.pid,'A24_WORKER_PID');
  const input=child.stdin,output=child.stdout,errorOutput=child.stderr,readiness=child.stdio.at(13);
  insist(input&&output&&errorOutput&&readiness,'A24_WORKER_PIPES');
  // A child cannot raise an inherited finite hard RLIMIT_AS. Fork first,
  // clamp this dedicated supervisor, then release the gated child to install
  // its independently measured equal soft/hard ceiling.
  const bootstrap=install(n,'supervisor');
  const boundary=fault==='probes'?n.probe():undefined;
  if(fault==='supervisor-oom')n.touchOomFixture();
  input.write(Buffer.from([1]));
  const receiver=new A24FrameReceiver({stage:'U2_PRE_ENFORCEMENT',workerPid:child.pid,nonce:config.nonce});
  const stderr=Buffer.alloc(16384),readyBytes=Buffer.alloc(65540);
  let errUsed=0,readyUsed=0,workerEvidence:unknown,problem:unknown,eof=false,ready=false,attribution:unknown;
  const kill=(e:unknown)=>{problem=e;child.kill('SIGKILL');};
  const timer=setTimeout(()=>kill(Error('A24_WORKER_TIMEOUT')),fault==='timeout'?200:10000);
  output.on('data',(chunk:Buffer)=>{try{receiver.push(chunk);}catch(e){kill(e);}});
  output.once('end',()=>{eof=true;});
  errorOutput.on('data',(chunk:Buffer)=>{
    if(chunk.length>stderr.length-errUsed){kill(Error('A24_STDERR_BOUND'));return;}
    stderr.set(chunk,errUsed);errUsed+=chunk.length;
  });
  readiness.on('data',(chunk:Buffer)=>{
    try{
      insist(!ready&&chunk.length<=readyBytes.length-readyUsed,'A24_READY_CHANNEL');
      readyBytes.set(chunk,readyUsed);readyUsed+=chunk.length;
      if(readyUsed<4)return;
      const length=readyBytes.readUInt32BE(0);insist(length<=65536&&readyUsed<=length+4,'A24_READY_LENGTH');
      if(readyUsed<length+4)return;
      workerEvidence=JSON.parse(readyBytes.subarray(4,readyUsed).toString());ready=true;
      attribution={worker:proc(child.pid!),supervisor:proc(process.pid),supervisorGroup:group(8),workerGroup:group(10),aggregateGroup:group(12)};
      if(fault==='lost-supervisor'){process.kill(process.pid,'SIGKILL');return;}
      input.end(Buffer.from([1]));
    }catch(e){kill(e);}
  });
  const status=await new Promise<{code:number|null;signal:string|null}>((resolve,reject)=>{
    child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));
  });clearTimeout(timer);
  insist(!problem&&status.code===0&&status.signal===null&&eof&&ready,`A24_WORKER_REFUSED:${String(problem)}:${stderr.subarray(0,errUsed).toString()}`);
  const observation=receiver.eof(),comparison=compareBoundedV2(observation,'U2_PRE_ENFORCEMENT');
  insist(comparison.status==='BASELINE_MATCH','A24_INCOMPATIBLE');
  console.log(json({kind:'A24_SYNTHETIC_INSPECTION',bootstrap,boundary,attribution,workerEvidence,comparison,worker:status,workerPid:child.pid,
    statementAndConnectionClosure:'trusted immutable worker closed all statements and DB before ready/frame; worker reaped by supervisor',
    nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accounting:{complete:false}}));
}
const role=process.argv[2];
if(role==='worker')worker().catch(e=>{console.error(String(e));process.exitCode=1;});
else if(role==='supervisor')supervisor().catch(e=>{console.error(String(e));process.exitCode=1;});
else throw Error('A24_PRIVATE_PROCESS_ROLE');
