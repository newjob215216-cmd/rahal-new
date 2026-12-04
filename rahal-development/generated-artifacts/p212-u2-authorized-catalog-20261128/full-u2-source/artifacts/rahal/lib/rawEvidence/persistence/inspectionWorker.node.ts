/** Dedicated isolated scratch worker. Direct invocation still refuses before
 * DB opening while maximum-live admission is unproved. Never opens source. */
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync } from 'node:fs';
import * as sqlite from 'node:sqlite';
import { insist } from './model.ts';
import { requireA22MemoryAdmission } from './inspectionMemory.node.ts';
import { A22_NATIVE_PINS, assertA22ArtifactDigest, assertA22EmbeddedIdentity } from './inspectionPins.node.ts';

export type A22WorkerConfig = Readonly<{
  scratch: string; extension: string; extensionSha256: string;
  maximumCaptureBytes: number; maximumCellBytes: number; maximumRows: number; maximumCells: number;
  memoryBudget: number; limits: Readonly<Record<string,number>>;
}>;
export const A22_STARTUP_ORDER=Object.freeze([
  'PREVENTIVE_MEMORY_ADMISSION', 'EXACT_RUNTIME_AND_EXTENSION_DIGEST', 'CGROUP_MEMBERSHIP',
  'IN_MEMORY_CONNECTION', 'LOAD_PINNED_EXTENSION', 'SET_AND_READ_SCHEMA_LIMIT_BEFORE_ATTACH',
  'DEFENSIVE_AND_LIMIT_READBACKS', 'TRUSTED_SCHEMA_OFF', 'DISABLE_EXTENSION_LOADING',
  'ATTACH_PRIVATE_SCRATCH', 'VERIFY_ATTACHMENT', 'BEGIN_SNAPSHOT',
  'NATIVE_PREFLIGHT', 'VERIFY_EXACT_ENCODED_BOUND', 'NATIVE_CAPTURE',
  'CLOSE_STATEMENTS_AND_CONNECTION', 'EMIT_COMPLETE_FRAME',
]);
async function sha(path:string) {
  const hash=createHash('sha256');
  for await(const data of createReadStream(path,{highWaterMark:65536}))hash.update(data);
  return hash.digest('hex');
}
type Statement={get(...v:(string|number|bigint)[]):Record<string,unknown>|undefined; run(...v:(string|number)[]):unknown; close():void};
type DB={prepare(q:string):Statement;exec(q:string):void;loadExtension(path:string):void;
  enableLoadExtension(v:boolean):void;close():void;limits:Record<string,number>};
/** Invoked only by the cgroup launcher. Not an application opening API. */
export async function runA22ScratchWorker(c:A22WorkerConfig):Promise<void> {
  requireA22MemoryAdmission(c.memoryBudget);
  insist(process.platform==='linux'&&process.arch==='x64'&&process.version==='v26.13.0','A22_RUNTIME');
  assertA22ArtifactDigest('executable',await sha(process.execPath));
  assertA22ArtifactDigest('support',await sha(A22_NATIVE_PINS.supportPath));
  insist(c.extensionSha256===A22_NATIVE_PINS.extension,'A22_EXTENSION_CONFIGURATION');
  assertA22ArtifactDigest('extension',await sha(c.extension));
  insist(/^0::.*\/rahal-a22-[0-9]+-[a-f0-9]+\s*$/.test(readFileSync('/proc/self/cgroup','utf8')),'A22_WORKER_CGROUP');
  const {Database}=sqlite as unknown as {Database:new(path:string,options:object)=>DB};
  const db=new Database(':memory:',{allowExtension:true,defensive:true,enableDoubleQuotedStringLiterals:false});
  const get=(sql:string,...args:(string|number)[])=>{
    const s=db.prepare(sql);try{return s.get(...args.map(v=>typeof v==='number'?BigInt(v):v));}finally{s.close();}
  };
  const run=(sql:string,...args:(string|number)[])=>{const s=db.prepare(sql);try{s.run(...args);}finally{s.close();}};
  let binary:Uint8Array|undefined,preflight:Uint8Array|undefined;
  try {
    const identity=get('SELECT sqlite_version() AS version,sqlite_source_id() AS sourceId');
    const options=get('SELECT json_group_array(compile_options) AS options FROM (SELECT compile_options FROM pragma_compile_options ORDER BY compile_options)')?.options;
    insist(typeof options==='string','A22_COMPILE_OPTIONS');
    assertA22EmbeddedIdentity({version:identity?.version,sourceId:identity?.sourceId,
      compileOptions:createHash('sha256').update(options).digest('hex')});
    db.loadExtension(c.extension);
    // 63 retained sqlite_schema rows + sqlite_schema's own internal table.
    // The limit is per Schema hash inventory, not a bound on next-definition parsing.
    insist(get('SELECT a22_configure(64,?,?,?,?) AS cap',c.maximumCellBytes,c.maximumCaptureBytes,c.maximumRows,c.maximumCells)?.cap===64,
      'A22_SCHEMA_LIMIT_READBACK');
    const required=['length','sqlLength','column','exprDepth','compoundSelect','vdbeOp','functionArg','attach','likePatternLength','variableNumber','triggerDepth'];
    insist(Object.keys(c.limits).length===required.length&&required.every(n=>Object.hasOwn(c.limits,n)),'A22_MISSING_LIMIT');
    for(const [name,value] of Object.entries(c.limits)) {
      insist(Object.hasOwn(db.limits,name)&&Number.isSafeInteger(value)&&value>0
        &&db.limits[name]>=value,'A22_LIMIT_CONFIGURATION');
      db.limits[name]=value;insist(db.limits[name]===value,'A22_LIMIT_READBACK');
    }
    insist(db.limits.attach>=1,'A22_ATTACH_LIMIT');
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA read_uncommitted=OFF; PRAGMA temp_store=MEMORY; PRAGMA mmap_size=0; PRAGMA query_only=ON;');
    insist(get('PRAGMA trusted_schema')?.trusted_schema===0,'A22_TRUSTED_SCHEMA');
    insist(get('PRAGMA read_uncommitted')?.read_uncommitted===0,'A22_READ_UNCOMMITTED');
    insist(get('PRAGMA temp_store')?.temp_store===2,'A22_TEMP_STORE');
    insist(get('PRAGMA query_only')?.query_only===1,'A22_QUERY_ONLY');
    insist(get('PRAGMA foreign_keys')?.foreign_keys===1,'A22_FOREIGN_KEYS');
    db.enableLoadExtension(false);
    // Only Scratch is attached. Its copied WAL is left adjacent, not stripped,
    // and SQLite alone reconstructs Scratch SHM. No backup/source DB connection.
    run('ATTACH DATABASE ? AS scratch',c.scratch);
    insist(get("SELECT count(*) AS n FROM pragma_database_list WHERE name='scratch'")?.n===1,'A22_ATTACHMENT');
    db.limits.attach=0;insist(db.limits.attach===0,'A22_ATTACH_LIMIT_READBACK');
    db.exec('PRAGMA scratch.mmap_size=0');
    insist(get('PRAGMA scratch.mmap_size')?.mmap_size===0,'A22_MMAP_READBACK');
    insist(get('PRAGMA scratch.page_size')?.page_size===4096,'A22_PAGE_SIZE');
    db.exec('BEGIN');
    try {
      const first=get('SELECT a22_preflight() AS receipt')?.receipt;
      insist(first instanceof Uint8Array&&first.byteLength===48,'A22_PREFLIGHT_RECEIPT');
      preflight=first;
      const length=Number(new DataView(first.buffer,first.byteOffset,48).getBigUint64(0));
      insist(Number.isSafeInteger(length)&&length>=32&&length<=c.maximumCaptureBytes,'A22_ENCODED_PREFLIGHT_LIMIT');
      const captured=get('SELECT a22_capture() AS capture')?.capture;
      insist(captured instanceof Uint8Array&&captured.byteLength===length,'A22_CAPTURE_LENGTH');
      binary=captured;
    } finally {db.exec('ROLLBACK');}
  } finally {db.close();}
  insist(binary&&preflight,'A22_INCOMPLETE_CAPTURE');
  // No output on ANY exception, including failed statement/connection close.
  // A22OUT1 frame: 128-byte header; exact payload, SHA256, preflight, closed=1.
  const header=Buffer.alloc(128);
  header.write('A22OUT1\0',0,'ascii');header.writeBigUInt64BE(BigInt(binary.byteLength),8);
  createHash('sha256').update(binary).digest().copy(header,16);
  header.set(preflight,48);header.writeUInt32BE(1,96);
  process.stdout.write(header);process.stdout.write(binary);
}
if((import.meta as ImportMeta&{main?:boolean}).main) {
  const text=process.argv[2];
  insist(typeof text==='string'&&Buffer.byteLength(text)<=16384,'A22_WORKER_CONFIGURATION');
  runA22ScratchWorker(JSON.parse(text) as A22WorkerConfig).catch(()=>{process.exitCode=1;});
}
