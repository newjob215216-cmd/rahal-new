/** Semantic source review of the real receipt consumers and qualification
 * supervisor. Text inputs only: never imports or launches these producers.
 * Review is NOT allocation approval, inventory closure or physical release. */
import {createHash} from 'node:crypto';
import {freezeData} from '../serialization.ts';
import {resourceOwnershipJoin} from './resourceOwnership.node.ts';

export const RUNTIME_ALLOCATION_BINDINGS=Object.freeze({
  'nativeResourceContract.node.h':'79cea7fb167e8af3dbaddc175a5cb535bafc04643f789276c9853c4d71aae015',
  'guardianTerminalContract.node.h':'2cb0fb95f31f90d9b8a0f74b848d494c3a9d9e74b8d4bef54c4cda6d91dbbca0',
  'productionBackupA426.node.h':'b24eaa4cebe53ddea1117098d9d70ac0db223701d98d6256b3df481cc2e89916',
  'runtimeClosureA28.node.ts':'3b510ae78488633e6de322aa452eb1b07ff9bd7aa9a6c68fc945455366894a21',
  'mappingEvidenceA33.node.ts':'57a7cac4b93d5862cdecc067c50272a460857e157aee80473e29f842f683848b',
  'causalTransportA39.node.ts':'dd21830ce8fafb67868b71e0369c6c750271985ab5a188a08c9e1b4f640262fd',
  'runtimeEvidenceA40.node.ts':'18cbc9b3ffa0af8b10b0de2a227a8fd542bb3090e7ed331c197fd4cd2e317e00',
  'inspectionSupervisor.node.ts':'f9be84427daaf8ff0b6aee2792dbad8d3a2f7b2815e5c8eb68985af2d3571c7d',
  'runtimeReceiptA29.node.ts':'808c85b64e7ce528f86788df167721f96d095dca3feea0b80833694cda80dd34',
  'runtimeReceiptIO.node.ts':'c8f4165aafca889ca03eb822350d59904ccd18c9dcea87e78e481d713bedf529',
  'runtimeReceiptCustody.node.ts':'1b52db2ea3b5b9b40c7aba60416c73f92573bccc2ab8180ece6d22727e2213d0',
  'runtimeObserverBudget.node.ts':'a90bf9517ba41b4da3ac173967c2d675bdb999fb97b23ca7473b71328d483400',
  'readinessEvidenceA24.node.ts':'843adf83007699d653d562a005a38aafad915bbbde801bb89e8fdea60237f90d',
  'jsonParser.ts':'61a85ff0387eccbc056fcc1ae1c11f9271b509a0b62beb8689ebefc8fc8e9375',
  'runtimeTraceA28.node.c':'734abc6a63858d18623c36e4539e922ef8898b2e6badf26dacdf5622e2ab26ec',
  'inspectionMemory.node.ts':'087b3592568bc94bcfc41f3fc1dea83a6255735ac22a2a188b82d0ad6606cba3',
  'connectionHostA29.node.c':'e2b07175d7e6616393ed9d437ca6fc8753495b8efdef2da2d89ec908ce20fc2a',
  'guardianServiceA415.node.h':'18692274da7b874a09d0e5b898e61eee518165283c99f716f9142c314e19e1d1',
  'guardianHoldersA428.node.h':'c4804128b8162372b86e257ab71680b585282f41a64c08a61a73fb5fdd1f735a',
  'catalogReaderA28.node.c':'579f3fb984d9d274c303e0ec95b290f5cc86c7717114d58a7fae7fcd264727a1',
  'ownedReadStatement.node.ts':'b861684651eb659c5c01648a3fe5bba31ac3da0103a9f9fbb09f76d53c6262f9',
  'guardianSharedA420.node.h':'95fb5232457a41e5df00d80414c0f65ff739e7a17b34765a363e9b4cdf6cc233',
  'localPoolA405.node.h':'b1b7b51b42a5f345e202081bc214a39c4736b7ff5d09f0664c4824cf2c50403e',
  'metadataLifecycleWave2.node.h':'00c9df96bb42bfe04d5947c4f28abd77933039aa96b71057886f9316642000c9',
  'localStorageA40.node.h':'5efa38420338d845470d190e679b300ff4049c5805a493633a722ed3aea7cf7a',
  'privateConnectionA29.node.ts':'5af8adb20a009494c43a741b781469f950702ea20a776e5b28643dead87da0e7',
  'pinnedImageA415.node.ts':'ad1eb2dfea2e872d794d5114d3e942768e9eeefd5ea3747fe940868bee5455d6',
  // Additional CURRENT join dependencies, not regenerated historical sites.
  'guardianOwnershipA438.node.h':'4c929318a64646b95eaebed2d3d1f4d86c0b5dea5315327202e37c969054ee90',
  'resourceOwnership.node.ts':'01c550edc139436ec3ffdb4feaca35cfaf64e5ee3fddfc4fbdf27a091a953081',
  'ownedStatementLifecycle.node.ts':'4af23c63a8aefd48dac7337317ccd9fbc0eeadc747e52bee7ea73a4b044a6ab5',
  // Actual changed callback/cold-journal dependencies, not new semantic IDs.
  'resourceAdmissionA39.node.h':'55f3741bfbacf5402990d04fdae69957b3c217ac63377089d19b10c4505a7804',
  'providerJournalA432.node.h':'586db090bfd172abd8c74c61abfdaa7f9f7de67a1d64f69eaa50049332a96e56',
  // Additive current native-adapter dependencies, NOT new semantic sites.
  'resourceCatalogProofA34.node.ts':'e0d91291e840620c108fc65fa43628483d247ae4c648c7a7cb98c86e387095b7',
  'trustedCoreSupplier.node.h':'14d6e48511a2aef65eb7211c83f1fa4b91141208fd97ed41a879cde53d4a9687',
  'nativeResourceBoundary.node.h':'a35407e59434936fd582460616e593ed17afdacc7eea8a79365e47847928a27e',
  'guardianTerminalBoundary.node.h':'a55ee255339282ec2607064d25faecc1ed0bd514eb255a30cb83c2939430c15c',
  'sourcePolicyA40.node.h':'122c2a6e255a797b16ccf821931e84b5f31323cf7af5f2e2bc2a4e47e81f8a00',
  'lifecycleControllerWave4.node.h':'0024ad9c48402aa3ba0a45779d7ea261707dbdf970d186d418133b6e71727804',
  'localMetadataA422.node.h':'bcbeb3753aec79b302c41a7ab570d90616c623d84fc97af890095a869300f5a9',
} as const);
type File=keyof typeof RUNTIME_ALLOCATION_BINDINGS;
export type RuntimeAllocationSources=Readonly<Record<File,string>>;
type Family='READ_ARENA'|'EVENT_ARENA'|'POLICY_BUFFER'|'FD'|'CONTAINER'|'OBSERVER'|'DECODER'|'PARSE'|'STREAM'|'SQLITE'|'SERIALIZE'|'FILESYSTEM'|'HASH'|'NAPI'|'KERNEL_QUERY'|'LOADER';
type Spec=readonly [File,string,string,number,string,string,Family,string];
const trace='runtimeClosureA28.node.ts',mapping='mappingEvidenceA33.node.ts',
  transport='causalTransportA39.node.ts',native='runtimeEvidenceA40.node.ts',
  supervisor='inspectionSupervisor.node.ts',receipt='runtimeReceiptA29.node.ts',
  budget='runtimeObserverBudget.node.ts',io='runtimeReceiptIO.node.ts',custody='runtimeReceiptCustody.node.ts',
  host='connectionHostA29.node.c',service='guardianServiceA415.node.h',
  shared='guardianSharedA420.node.h',local='localStorageA40.node.h',
  connection='privateConnectionA29.node.ts',pin='pinnedImageA415.node.ts',
  backup='productionBackupA426.node.h',reader='catalogReaderA28.node.c',
  owned='ownedReadStatement.node.ts',holders='guardianHoldersA428.node.h';

// Each row is a manually examined producer, not a creator-name auto-approval.
// Scanner lexical names for class field initializers are <module>; semantic
// symbols below explicitly identify the per-instance initializer instead.
const SPECS:readonly Spec[]=[
  [reader,'prepare_statement438','sqlite3_prepare_v3',1,'int rc=sqlite3_prepare_v3(s->db,sql,-1,0,&s->stmt,tail);','sqlite3_prepare_v3','SQLITE','actual preflight/inventory/cursor same-engine prepare; one owned slot BEFORE prepare, partial output retained, reentry refused; whole-engine/native/V8/allocator peak remains unknown and no capacity is issued'],
  [reader,'step_statement438','sqlite3_step',1,'int rc=sqlite3_step(statement);','sqlite3_step','SQLITE','actual owned execution with busy state; real evaluation result retained for finalize; callback poisoning refuses row emission; execution/temp/VFS overhead not globally prebounded'],
  [reader,'statement_observe438','sqlite3_stmt_status',1,'sqlite3_stmt_status(s->stmt,SQLITE_STMTSTATUS_MEMUSED,0)','sqlite3_stmt_status','SQLITE','post-effect statement bytes only; never whole-engine high water, admission cap, provider receipt or release authority'],
  [reader,'statement_observe438','sqlite3_stmt_status',2,'sqlite3_stmt_status(s->stmt,SQLITE_STMTSTATUS_VM_STEP,1)','sqlite3_stmt_status','SQLITE','actual owned VM-step counter accumulated with checked arithmetic; unavailable/overflow refused, not coerced to zero'],
  [reader,'statement_observe438','sqlite3_stmt_status',3,'sqlite3_stmt_status(s->stmt,SQLITE_STMTSTATUS_SORT,1)','sqlite3_stmt_status','SQLITE','actual owned sort counter; no invented bound for implicit sorter/ephemeral btree/pagecache allocations'],
  [reader,'finalize_statement28','sqlite3_finalize',1,'int rc=sqlite3_finalize(owned);','sqlite3_finalize','SQLITE','native pointer consumed before callback, no finalize retry; Reader arena not recycled while owned counts/inflight phases disagree; observed zero is not canonical memory refund'],
  [owned,'executeOwnedRead29','createHash',1,"const digest=createHash('sha256').update(sql).digest('hex');",'createHash','HASH','actual compiled read SQL digest; transient crypto/V8 overhead inherits closed whole-engine gate, not a new issuer'],
  [owned,'executeOwnedRead29','prepare',1,'statement=prepare(sql);','prepare','SQLITE','actual private Owner caller routes prepare after native transaction/digest admission; no overlapping statement; preparation failure retains native uncertainty'],
  [owned,'executeOwnedRead29','all',1,'const value=all?statement!.all(...values):statement!.get(...values);','statement!.all','SQLITE','actual all-row allocation path; borrowed result collection/V8/native peak remains unapproved; native statement reference survives iteration and close'],
  [owned,'executeOwnedRead29','get',1,'statement!.all(...values):statement!.get(...values);','statement!.get','SQLITE','actual single-row evaluation; exact native result acknowledgement, not inferred success after exception'],
  [owned,'executeOwnedRead29','close',1,'statement!.close();closed=true;','statement!.close','SQLITE','one actual close attempt followed by native identity acknowledgement; evaluation and close failures preserved, no retry/reuse/refund on uncertainty'],
  [host,'read_bind29','napi_create_reference',1,'if(napi_create_reference(env,a[1],1,&h->statement)!=napi_ok){\n    h->referenceUncertain=1;h->phase=UNKNOWN29;return refusal(env,"READ_REFERENCE_UNCERTAIN");','napi_create_reference','NAPI','actual strong reference creation in existing charged fixed context; no second registry or sqlite3 pointer inference; retained through actual read close'],
  [host,'read_closed29','delete_reference29',1,'if(!delete_reference29(h,&h->statement))return refusal(env,"READ_REFERENCE_RELEASE_UNCERTAIN");','delete_reference29','NAPI','consumes native reference only after exact statement close acknowledgement; failed deletion remains uncertain and slot cannot be reused'],
  [service,'r417_service_maintenance','waitid',1,'if(waitid(P_PIDFD,(id_t)a->pidfd,&exited,WEXITED|WNOHANG)||','waitid','KERNEL_QUERY','exact kernel child identity/reap; known zero exit and already-drained local references do not poison a clean session, but no actor/mapping/COW/provider charge is released'],
  [holders,'r428_local_holders','packet',1,'for(unsigned n=0;n<s->packet.fdCount&&n<4;n++)','s->packet.fdCount','FD','actual pending SCM_RIGHTS descriptor workspace participates in terminal view before canonical reference binding; alias open/unknown flags block destruction; no duplicate capacity ledger'],
  [backup,'r426_scalar426','sqlite3_prepare_v3',1,'sqlite3_prepare_v3(db,sql,-1,0,&s->statement,&tail)','sqlite3_prepare_v3','SQLITE','fixed native profile readback statement; overlapping source/destination/Backup/statement/DSO retained; consume finalization once, uncertain result quarantined; implicit parser/VDBE/global peak unknown'],
  [backup,'r426_backup426','sqlite3_open_v2',1,'sqlite3_open_v2(path,&s->destination,','sqlite3_open_v2','SQLITE','separate writable Scratch only after native original-role and whole-engine admission; actual Guardian VFS acquire/producer; partial open retained for one close attempt; source stays borrowed and charged; no admitted capacity'],
  [backup,'r426_backup426','sqlite3_backup_init',1,'sqlite3_backup_init(s->destination,"main",source,"main")','sqlite3_backup_init','SQLITE','same engine two-handle Backup with original read transaction; source/destination/parser/pager/Backup overlap; partial destination, BUSY/FULL/interruption and finish/close uncertainty retained; allocator/global maxima unknown'],
  ['localPoolA405.node.h','r405_pool_same','syscall',1,
    'syscall(SYS_statx,s->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||',
    'syscall','KERNEL_QUERY','exact canonical site/hash and parent namespace checked before metadata query; borrowed FD is not separately released'],
  ['localPoolA405.node.h','r405_pool_adopt','syscall',1,
    'syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||',
    'syscall','KERNEL_QUERY','bootstrap and Scratch pool mount observation; no reservation, FD transfer or provider capacity issued'],
  ['metadataLifecycleWave2.node.h','r422_object_physical','syscall',1,
    'syscall(SYS_statx,o->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||',
    'syscall','KERNEL_QUERY','anonymous recovery checkpoint after canonical reservation; query/kernel overlap remains unknown through recovery and teardown'],
  [trace,'collectCurrentRuntime28','openSync',1,'const fd=openSync(', 'openSync','FD','finally closes exact trace FD; close error remains uncertain'],
  [trace,'collectCurrentRuntime28','Buffer.allocUnsafeSlow',1,'const buffer=collectorBudget.perform(65536,()=>Buffer.allocUnsafeSlow(65536))','Buffer.allocUnsafeSlow','READ_ARENA','shared family logical bytes charged before fixed read buffer allocation; physical allocator unknown'],
  [trace,'collectCurrentRuntime28','Map',1,'pins=new Map<number,Event>()','new Map','CONTAINER','pins retain parsed events through result currentPins'],
  [trace,'collectCurrentRuntime28','Set',1,'mapped=new Set<number>()','new Set','CONTAINER','mapped IDs copied into result'],
  [trace,'collectCurrentRuntime28','RuntimeObserverBudget',1,'const observerBudget=RuntimeObserverBudget.family(parent)','RuntimeObserverBudget.family','OBSERVER','caller family retained through decode and stream publication; close only locally owned root; physical bytes unknown'],
  [trace,'collectCurrentRuntime28','RuntimeObserverBudget.scope',1,'const collectorBudget=RuntimeObserverBudget.scope(observerBudget)','RuntimeObserverBudget.scope','OBSERVER','fifth child charges actual collector maps, decoder and both fixed arenas; no independent issuer'],
  [trace,'collectCurrentRuntime28','MappingEvidence33',1,'const mappingEvidence=new MappingEvidence33(undefined,observerBudget)','new MappingEvidence33','OBSERVER','mapping and backing/actor snapshots share the trace ceiling; returned graphs remain retained'],
  [trace,'collectCurrentRuntime28','DescriptorEvidence35',1,'const descriptorEvidence=new DescriptorEvidence35(undefined,observerBudget)','new DescriptorEvidence35','OBSERVER','descriptor and alias graphs share aggregate admission; JS reclaim time unknown'],
  [trace,'collectCurrentRuntime28','CausalTransportEvidence39',1,'const causalTransport=new CausalTransportEvidence39(undefined,observerBudget)','new CausalTransportEvidence39','OBSERVER','actual transfer send/receive consumer shares logical family; physical overhead unknown'],
  [trace,'collectCurrentRuntime28','RuntimeEvidence40',1,'const runtime40=new RuntimeEvidence40(undefined,observerBudget)','new RuntimeEvidence40','OBSERVER','supplemental native/COW receipt projection shares trace family and retains outputs'],
  [trace,'collectCurrentRuntime28','Set',2,'const nodeExecPending=new Set<number>()','new Set','CONTAINER','pending exec IDs; exit does not prove V8 backing release'],
  [trace,'collectCurrentRuntime28','Set',3,'nodeTgids=new Set<number>()','new Set','CONTAINER','retained approved-node IDs; trust is not actor resource closure'],
  [trace,'collectCurrentRuntime28','Set',4,'threadPairs=new Set<string>()','new Set','CONTAINER','string thread pairs remain until collector returns/GC'],
  [trace,'collectCurrentRuntime28','Map',2,'const lineage=new Map<number,Lineage>()','new Map','CONTAINER','lineage 256-key check before new-key insertion; overhead/global count unknown'],
  [trace,'collectCurrentRuntime28','Map',3,'scopes=new Map<number,Scope>()','new Map','CONTAINER','scopes retire on topology changes; prior Map backing reclamation unknown'],
  [trace,'collectCurrentRuntime28','Map',4,'callerScopes=new Map<number,number>()','new Map','CONTAINER','retire deletes caller scope association; no allocator release evidence'],
  [trace,'collectCurrentRuntime28','Buffer.allocUnsafeSlow',2,'const eventArena=collectorBudget.perform(65535,()=>Buffer.allocUnsafeSlow(65535))','Buffer.allocUnsafeSlow','EVENT_ARENA','fixed arena charged before allocation; decoded string and JSON graph coexist; not physical maximum proof'],
  [trace,'collectCurrentRuntime28','TextDecoder',1,"decoder=new TextDecoder('utf-8',{fatal:true})",'new TextDecoder','DECODER','decoder/native ICU state and decode output retained until GC'],
  [trace,'collectCurrentRuntime28','JSON.parse',1,'return JSON.parse(line) as Event','JSON.parse','PARSE','encoded event bytes charged before actual decoder and parser; resulting graph separately charged before collector mutation; V8 overhead unknown'],
  [trace,'collectCurrentRuntime28','Map',5,'members:new Map()','new Map','CONTAINER','per freeze-scope member table, 24 rows per emitted batch not global proof'],
  [trace,'collectCurrentRuntime28','Set',5,'unrelated:new Set()','new Set','CONTAINER','per freeze-scope unrelated set; topology invalidation is not physical release'],
  [mapping,'constructor','Map',1,'this.pins=new Map()','new Map','CONTAINER','constructed after authentic family admission; retains entire kernel-pin event'],
  [mapping,'constructor','Map',10,'this.#mappingBindings=new Map();','new Map','CONTAINER','after authenticated family scope; retain mapping-time actor/table/FD generation and unresolved donor identity through FD reuse; not kernel OFD proof'],
  [mapping,'constructor','Map',2,'this.mappings=new Map()','new Map','CONTAINER','entry/exit/VMA history constructed after family admission'],
  [mapping,'constructor','Set',1,'this.unresolved=new Set();','new Set','CONTAINER','mapping diagnostics charged before snapshot; partial mutations poison family'],
  [mapping,'constructor','Map',3,'this.active35=new Map()','new Map','CONTAINER','pending mapping operations retained through failure/owner death'],
  [mapping,'constructor','Map',4,'this.pending=new Map()','new Map','CONTAINER','descriptor in-flight operations retained across actor/exec uncertainty'],
  [mapping,'constructor','Map',5,'this.tables=new Map()','new Map','CONTAINER','historical table copies remain after actor exit'],
  [mapping,'constructor','Map',6,'this.generations=new Map()','new Map','CONTAINER','retired key history retained; logical cap is not physical bytes'],
  [mapping,'constructor','Map',7,'this.actorTables=new Map()','new Map','CONTAINER','actor/table holder transitions include exec and exit; no physical release claim'],
  [mapping,'constructor','Map',8,'this.splitEffects=new Map()','new Map','CONTAINER','pending close-range fork effects remain obligations'],
  [mapping,'constructor','Map',9,'this.actorMM=new Map()','new Map','CONTAINER','actual mm lineage and actor holders; last observed exit cannot release COW backing'],
  [mapping,'#finishSnapshot','Map',1,'const aliases=new Map<','new Map','CONTAINER','alias projection after aggregate snapshot charge; uncertain donors never merged as proven OFDs'],
  [mapping,'constructor','Set',2,"this.unresolved=new Set(['INITIAL_INHERITED",'new Set','CONTAINER','initial inherited-FD/OFD uncertainty retained'],
  [mapping,'table','Map',1,'t=new Map();this.tables.set(id,t)','new Map','CONTAINER','per descriptor table; table rows and history remain after close/reap'],
  [mapping,'#observeOwned','Map',1,'const copy=new Map([...this.table(parent)]','new Map','CONTAINER','fork copy overlaps parent, temporary entry array, mapped bindings and history'],
  [mapping,'#observeOwned','Map',2,'next=new Map<number,DescriptorBinding35>()','new Map','CONTAINER','exec copy preserves uncertain bindings and old histories'],
  [transport,'constructor','Map',1,'this.transfers=new Map()','new Map','CONTAINER','transfer container constructed after family admission; payload physical cost unknown'],
  [transport,'#observeOwned','Map',1,'send:new Map()','new Map','CONTAINER','per controlled transfer send rights; <=3 logical rights, object/Map overhead unknown'],
  [transport,'#observeOwned','Map',2,'receive:new Map()','new Map','CONTAINER','per controlled transfer receive rights; overlaps send map and parsed events'],
  [native,'constructor','Map',1,'this.roots=new Map()','new Map','CONTAINER','native/COW roots allocated after family admission; backing remains unknown'],
  [native,'constructor','Map',2,'this.cloneEntries=new Map()','new Map','CONTAINER','clone history and successful outputs remain charged after local close'],
  [supervisor,'digest','createReadStream',1,'createReadStream(path, { highWaterMark: chunkSize })','createReadStream','STREAM','async iterator owns stream FD/chunks; highWaterMark is not whole-stream/global bound'],
  [supervisor,'probeV2HeapFixture','JSON.parse',1,'const receipt = JSON.parse(stdout) as ProbeReceipt','JSON.parse','PARSE','receipt coexists with child stdout/stderr buffers; payload checked only after parse'],
  [supervisor,'runFixture','openSync',1,"closeSync(openSync('catalog.sqlite', 'wx', 0o600))",'openSync','FD','exclusive create with immediate close; file remains owned by fixture Scratch cleanup'],
  [supervisor,'runFixture','Database',1,"const db = new Database('catalog.sqlite',",'new Database','SQLITE','fixture connection/parser/pager and native allocator; finally close not physical allocator proof'],
  [supervisor,'runFixture','JSON.stringify',1,'update(JSON.stringify(options))','JSON.stringify','SERIALIZE','compile-option rows, sorted array, JSON string and hash input coexist'],
  [supervisor,'<module>','JSON.stringify',1,'process.stdout.write(JSON.stringify(runFixture(','JSON.stringify','SERIALIZE','fixture CLI result serialization and stdout buffering; no inspection authority'],
  [mapping,'constructor','RuntimeObserverBudget',1,'this.#budget=RuntimeObserverBudget.scope(parent,limits);','RuntimeObserverBudget.scope','OBSERVER','branded parent scope before mapping Map/array effects; physical maximum unknown'],
  [mapping,'constructor','RuntimeObserverBudget',2,'this.#budget=RuntimeObserverBudget.scope(parent,limits);','RuntimeObserverBudget.scope','OBSERVER','branded parent scope before descriptor effects; local close is not physical release'],
  [transport,'constructor','RuntimeObserverBudget',1,'this.#budget=RuntimeObserverBudget.scope(parent,limits);','RuntimeObserverBudget.scope','OBSERVER','controlled transfer consumer and independent cached projection share family'],
  [native,'constructor','RuntimeObserverBudget',1,'this.#budget=RuntimeObserverBudget.scope(parent,limits);','RuntimeObserverBudget.scope','OBSERVER','supplemental observer shares aggregate family before allocating its graph'],
  [budget,'capture','JSON.parse',1,'try{return freezeData(JSON.parse(','JSON.parse','PARSE','owned clone charged before parse/freeze; failure poisons family without refund'],
  [budget,'capture','TextDecoder',1,"new TextDecoder('utf-8',{fatal:true})",'new TextDecoder','DECODER','bounded evidence arena, decoder and private input clone coexist before mutation'],
  [io,'readRuntimeReceipt','RuntimeObserverBudget',1,'budget=RuntimeObserverBudget.scope(parent)','RuntimeObserverBudget.scope','OBSERVER','admit actual decoder child before open; family poison on parse/read/close uncertainty, no refunds'],
  [io,'encodeRuntimeReceipt','RuntimeObserverBudget',2,'budget=RuntimeObserverBudget.scope(parent)','RuntimeObserverBudget.scope','OBSERVER','streaming scalar fragments and reusable chunk share retained caller family across both real publication passes'],
  [receipt,'emitRuntimeReceipt29','RuntimeObserverBudget',1,'budget=RuntimeObserverBudget.family()','RuntimeObserverBudget.family','OBSERVER','actual retained launcher owns one family across trace, Owner receipt decoding and two-pass publication; no application or native admission'],
  [io,'readRuntimeReceipt','openSync',1,'const fd=budget.perform(0,()=>openSync(path,constants.O_RDONLY','openSync','FD','approved policy and family attempts before open; exact descriptor cleanup retains primary and close failures'],
  [io,'readRuntimeReceipt','Buffer.alloc',1,'const bytes=Buffer.alloc(Number(before.size))','Buffer.alloc','POLICY_BUFFER','fstat size checked against explicit policy before alloc; input and parser graphs overlap'],
  [io,'readRuntimeReceipt','Buffer.alloc',2,'probe=Buffer.alloc(1)','Buffer.alloc','POLICY_BUFFER','one-byte EOF probe, exact descriptor close; allocator cost unknown'],
  [io,'encodeRuntimeReceipt','Buffer.alloc',1,'const chunk=budget.perform(size,()=>Buffer.alloc(size))','Buffer.alloc','POLICY_BUFFER','fixed policy-bounded streaming workspace charged before allocation in the actual publication family; allocator overhead unknown'],
  [io,'emit','Buffer.from',1,'for(const byte of Buffer.from(s))','Buffer.from','POLICY_BUFFER','only bounded JSON scalar/codepoint fragments; parent graph and reusable chunk coexist'],
  [io,'writeRuntimeReceipt','createHash',1,"before=createHash('sha256')",'createHash','HASH','first-pass incremental digest, no full JSON string; native crypto allocator/V8 overhead UNKNOWN'],
  [io,'writeRuntimeReceipt','createHash',2,"const after=createHash('sha256')",'createHash','HASH','second pass exact-byte validation overlaps source graph, bounded chunk, stage and first-pass digest'],
  [custody,'publishRuntimeReceipt','fs.openSync',1,'parent=budget.perform(0,()=>fs.openSync(dirname(target)','fs.openSync','FD','pinned output parent through every publication/failure; numeric descriptor consumed once on close'],
  [custody,'publishRuntimeReceipt','fs.openSync',2,'dir=budget.perform(0,()=>fs.openSync(created','fs.openSync','FD','private 0700 staging directory pinned against parent-name replacement; FD close not storage release'],
  [custody,'publishRuntimeReceipt','fs.openSync',3,'payload=budget.perform(0,()=>fs.openSync(pinned','fs.openSync','FD','exclusive stage file; complete/fdatasync-equivalent fsync/close before publication; ambiguous close never retried'],
  [custody,'publishRuntimeReceipt','fs.mkdtempSync',1,'const created=budget.perform(0,()=>fs.mkdtempSync(','fs.mkdtempSync','FILESYSTEM','private staging directory retained on failure AND success; retry cumulatively overlaps previous quarantines, global bound UNKNOWN'],
  [custody,'publishRuntimeReceipt','fs.linkSync',1,'fs.linkSync(pinned,parentPath','fs.linkSync','FILESYSTEM','exclusive destination hardlink; no copy or overwrite; source retained, replacement/identity failure never unlinks any pathname'],
  [custody,'publishRuntimeReceipt','Error',1,"throw new Error('EEXIST: receipt destination')",'new Error','CONTAINER','pre-staging existing-destination error; retains no newly owned file; parent close remains exact'],
  [custody,'publishRuntimeReceipt','RuntimeReceiptCustodyError',1,'throw new RuntimeReceiptCustodyError(failure,custody(false))','new RuntimeReceiptCustodyError','CONTAINER','immutable path/dev/inode custody + primary cause; retained quarantine and error graph remain charged, not Guardian authority'],
  [custody,'observe','fs.openSync',1,'parent=budget.perform(0,()=>fs.openSync(dirname(c.destination)','fs.openSync','FD','policy and shared-family admission before actual recovery parent FD; no close retry, release, delete or overwrite capability'],
  [custody,'observe','fs.openSync',2,"dir=budget.perform(0,()=>fs.openSync('/proc/self/fd/'+parent",'fs.openSync','FD','recovery stage FD charged in existing family before acquisition; both FD numbers consumed before independent closes'],
  [host,'create','napi_create_reference',1,'napi_create_reference(env,a[0],1,&h->database)','napi_create_reference','NAPI','per HOST_CONTEXTS29 slot; slot charged before acquisition; ambiguous reference keeps UNKNOWN context and DB retainer'],
  [host,'create','napi_create_external',1,'napi_create_external(env,h,finalize,NULL,&value)','napi_create_external','NAPI','overlaps DB reference/native host/module; failed external is never manually finalized or recycled'],
  [host,'begin','napi_create_double',1,'napi_create_double(env,(double)h->transaction,&v)','napi_create_double','NAPI','transaction scalar returned to V8; native/V8 allocator and escaped value lifetime unknown; failure expires context'],
  [host,'authorize','napi_create_int32',1,'napi_create_int32(env,yes?0:1,&result)','napi_create_int32','NAPI','authorizer scalar per callback; construction failure now refuses rather than returning uninitialized napi_value'],
  [host,'bind_statement','napi_create_reference',1,'napi_create_reference(env,a[1],1,&h->statement)!=napi_ok){\n    h->referenceUncertain=1;h->phase=UNKNOWN29;\n    return refusal(env,"STATEMENT_REFERENCE_UNCERTAIN_RETAINED");','napi_create_reference','NAPI','one statement/context, overlaps DB/authorizer/context; uncertain acquisition retains slot and reference'],
  [service,'r415_fd_valid','syscall',1,'syscall(SYS_statx,r->fd,','syscall','KERNEL_QUERY','statx is identity observation, not an FD creator; kernel lookup/transient cost still unknown'],
  [service,'r415_physical','openat',1,'r->fd=openat(local40.root,o->name,','openat','FD','independently owned OFD per authenticated reference; sequence charged before open; ticket/journal/pool retain through failure'],
  [service,'r415_physical','ftruncate',1,'ftruncate(r->fd,q->length)','ftruncate','FILESYSTEM','length checked against exact reserved object maximum; allocation/COW/pagecache/metadata global costs unknown'],
  [service,'r415_physical','fcntl',1,'fcntl(r->fd,F_OFD_GETLK,&l)','fcntl','KERNEL_QUERY','GETLK observes locks, not descriptor duplication; OFD and kernel lock lifecycle remain independently charged'],
  [shared,'r420_shared_identity','fcntl',1,'fcntl(b->fd,F_GET_SEALS)','fcntl','KERNEL_QUERY','seal readback only; not memfd capacity reservation or descriptor creator'],
  [shared,'r420_shared_identity','syscall',1,'syscall(SYS_statx,b->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)&&','syscall','KERNEL_QUERY','SHM backing identity observation; device/mount facts cannot be replaced by pathname equality'],
  [shared,'r420_shared_create','syscall',1,'syscall(SYS_memfd_create,"rahal-guardian-shm"','syscall','FD','after R39 reserve and durable intent; memfd/descriptor/reference graph retained/quarantined on every ambiguous effect'],
  [shared,'r420_shared_create','ftruncate',1,'ftruncate(b->fd,R420_SHM_CAPACITY)','ftruncate','FILESYSTEM','fixed backing capacity is local extent only; anonymous SHM metadata and pagecache not whole-engine proven'],
  [shared,'r420_shared_create','fallocate',1,'fallocate(b->fd,0,0,R420_SHM_CAPACITY)','fallocate','FILESYSTEM','preallocation after same reservation, overlaps host copies/mappings/Guardian backing; not provider release'],
  [shared,'r420_shared_create','fcntl',1,'fcntl(b->fd,F_ADD_SEALS,','fcntl','KERNEL_QUERY','seal mutation, not FD duplicate; cannot release backing or attest all-holder closure'],
  [shared,'r420_shared_create','syscall',2,'syscall(SYS_statx,b->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||','syscall','KERNEL_QUERY','after creation exact backing mount check; seal/size/blocks checked before durable anonymous settlement'],
  [local,'r40_local_init','syscall',1,'syscall(SYS_statx,dir,','syscall','KERNEL_QUERY','namespace mount identity read before owned directory FD duplication; no allocation authority from readback'],
  [local,'r40_local_init','fcntl',1,'fcntl(dir,F_DUPFD_CLOEXEC,3)','fcntl','FD','single local root retainer for initialized namespace, one-shot init prevents forgetting existing FD/ledger'],
  [local,'r40_local_identity','syscall',1,'syscall(SYS_statx,o->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)&&','syscall','KERNEL_QUERY','object mount read; does not create or release capacity'],
  [local,'r40_local_identity','syscall',2,'syscall(SYS_statx,l->root,','syscall','KERNEL_QUERY','parent mount/inode observation; retained parent FD lifetime overlaps every object and recovery'],
  [local,'r420_local_create_kind','openat',1,'o->fd=openat(l->root,o->name,','openat','FD','actual category/token/hash, dimensional plan, canonical reservation and durable intent precede exclusive creation'],
  [local,'r420_local_create_kind','syscall',1,'syscall(SYS_statx,o->fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&x)||','syscall','KERNEL_QUERY','created object mount validation; failure quarantines reservation, no rollback/reuse invented'],
  [local,'r420_local_create_kind','fallocate',1,'fallocate(o->fd,FALLOC_FL_KEEP_SIZE,','fallocate','FILESYSTEM','reserved rounded extent plus metadata checked before allocation; local RESERVED is not external capacity'],
  [local,'r420_local_release_ticket','fallocate',1,'fallocate(o->fd,FALLOC_FL_PUNCH_HOLE|FALLOC_FL_KEEP_SIZE,','fallocate','FILESYSTEM','requires exact DELETE ticket and reference authority; hole punch/unlink/close not terminal provider release; charge remains held'],
  [connection,'loadNativeHost29','process.dlopen',1,'process.dlopen(module,image.loaderPath)','process.dlopen','LOADER','one private load attempt, all exports checked before install; failure/reentry quarantined, loaded DSO not unloaded or capacity-released'],
  [pin,'<module>','Map',1,'const pins=new Map<string,Pin>()','new Map','CONTAINER','four process-lifetime pin slots; immutable image/BigIntStats+FD retained on load failure; process multiplicity/backing unknown'],
  [pin,'pinImage415','openSync',1,'fd=openSync(path,constants.O_RDONLY','openSync','FD','owned file open only canonical noninherited path; inherited21..24 borrowed not reopened/closed; failed owned close retains occupied slot'],
  [pin,'pinImage415','Buffer.allocUnsafeSlow',1,'const block=Buffer.allocUnsafeSlow(Math.min(BLOCK415,Number(a.size)))','Buffer.allocUnsafeSlow','POLICY_BUFFER','<=65536 byte hashing block after image size/type/owner check; native/V8 allocation/alignment and GC unknown'],
  [pin,'pinImage415','createHash',1,"const hash=createHash('sha256')",'createHash','HASH','incremental bounded-block image hash; crypto native state overlaps pin identity and descriptor through validation'],
  [pin,'bindInheritedLease415','process.dlopen',1,'process.dlopen(module,image.loaderPath)','process.dlopen','LOADER','actual inherited lease image loads after loading-state retention; ambiguous initializer retained/quarantined until process teardown, not lease/provider authority'],
  [receipt,'emitRuntimeReceipt29','Error',1,"throw new Error('A29_RUNTIME_RECEIPT_ARGUMENTS')",'new Error','CONTAINER','bounded diagnostic string; stack/V8 overhead/global exception retention unknown'],
  [receipt,'emitRuntimeReceipt29','Error',2,"throw new Error('A30_RUNTIME_RECEIPT_KIND')",'new Error','CONTAINER','pre-effect operation refusal diagnostic'],
  [receipt,'emitRuntimeReceipt29','Error',3,"throw new Error('A29_OWNER_RECEIPT_SHAPE')",'new Error','CONTAINER','bounded Owner shape diagnostic; input graph still retained'],
  [receipt,'emitRuntimeReceipt29','Error',4,"throw new Error('A30_OWNER_DEATH_IS_NOT_INSPECTION')",'new Error','CONTAINER','Recovery semantic refusal, never promoted to inspection success'],
  [receipt,'<module>','Error',1,"throw new Error('A29_RUNTIME_RECEIPT_ARGUMENTS')",'new Error','CONTAINER','retained CLI argument diagnostic before effect'],
  [receipt,'<module>','Error',2,"throw new Error('A30_RUNTIME_RECEIPT_KIND')",'new Error','CONTAINER','retained CLI kind diagnostic before missing-policy refusal'],
];
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const check=(v:unknown,why:string)=>{if(!v)throw Error('RUNTIME_ALLOCATION_'+why);};
export function runtimeAllocationProof(sources:RuntimeAllocationSources){
  check(sources&&typeof sources==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(sources)),'SOURCE_RECORD');
  const bindings=Object.entries(RUNTIME_ALLOCATION_BINDINGS).map(([file,expected])=>{
    const d=Object.getOwnPropertyDescriptor(sources,file);
    check(d&&'value' in d&&typeof d.value==='string','SOURCE_INPUT:'+file);
    check(createHash('sha256').update(d!.value).digest('hex')===expected,'STALE_SOURCE:'+file);
    return {path:prefix+file,sha256:expected};
  });
  const sites=SPECS.map(([file,lexical,creator,ordinal,text,call,family,retainer])=>{
    const positions=[...sources[file].matchAll(new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))].map(m=>m.index!);
    const repeated=creator==='RuntimeObserverBudget'||creator==='Error'&&lexical==='<module>';
    const offset=repeated?positions[creator==='Error'?1:ordinal-1]:positions[0];
    // Error argument/kind checks intentionally occur in function and CLI.
    check(offset!==undefined&&(positions.length===1||repeated||creator==='Error'),'ANCHOR:'+file+':'+text);
    const callOffset=sources[file].indexOf(call,offset);
    check(callOffset>=offset&&callOffset<offset+text.length,'CALL:'+text);
    const fixture=file===supervisor;
    const classes=[...sources[file].slice(0,offset).matchAll(/export class (\w+)/g)];
    const parentIdentityJoin=file===local&&lexical==='r40_local_identity'&&creator==='syscall'&&ordinal===2;
    const symbol=parentIdentityJoin?'r40_parent_identity':
      lexical==='<module>'&&classes.length?classes.at(-1)![1]+'.<instance-field>':lexical;
    const category=family==='READ_ARENA'||family==='EVENT_ARENA'||family==='POLICY_BUFFER'?3:
      family==='SQLITE'?2:family==='DECODER'||family==='PARSE'||family==='CONTAINER'||family==='NAPI'?4:
      family==='SERIALIZE'?5:0;
    return {
      site:`${prefix+file}:${lexical}:${creator}:${ordinal}`,
      ownership:resourceOwnershipJoin(file,symbol,family,call),
      producer:{path:prefix+file,symbol,scannerLexicalSymbol:lexical,semanticAnchor:text,
        ...(parentIdentityJoin?{joinedCurrentCallers:['r40_local_identity','r420_local_create_kind','r40_local_retire_root'],
          stableSemanticIdentity:'retained parent mount/inode observation; shared helper, not three guessed zero-cost sites'}:{}),
        sha256:RUNTIME_ALLOCATION_BINDINGS[file],line:sources[file].slice(0,callOffset).split('\n').length,offset:callOffset},
      resource:family==='LOADER'?['MEMORY','MAPPING','DESCRIPTOR','KERNEL_OBJECT']:
        family==='KERNEL_QUERY'?['KERNEL_OBJECT','MEMORY']:
        family==='FILESYSTEM'?['DISK_FILE','FILESYSTEM_METADATA','KERNEL_OBJECT']:
        family==='FD'?['DESCRIPTOR','KERNEL_OBJECT',...(fixture||file===custody?['DISK_FILE','FILESYSTEM_METADATA']:[])]:
        family==='STREAM'?['DESCRIPTOR','KERNEL_OBJECT','MEMORY']:family==='SQLITE'?['MEMORY','DISK','DESCRIPTOR','MAPPING']:['MEMORY'],
      owningActor:file===reader?'OWNER_OR_TRUSTED_INSPECTOR_NATIVE':file===backup?'TRUSTED_INSPECTOR_NATIVE':fixture?'QUALIFICATION_SUPERVISOR_OR_FIXTURE_CHILD':
        [host,connection,pin,owned].includes(file)?'OWNER_NATIVE_HOST_OR_INHERITED_LEASE_ACTOR':
        [service,holders,shared,local,'localPoolA405.node.h','metadataLifecycleWave2.node.h'].includes(file)?'GUARDIAN_NATIVE':'POST_TRACE_RECEIPT_OBSERVER',
      owningImage:'Pinned Node/V8 and dependent native images required; no actual image/actor attestation in source review',
      reachability:file===reader?'Actual Reader inventory/preflight/cursor -> owned prepare/step/finalize; no global allocator interception or positive native admission is inferred':
        file===backup?'Actual direct-MAIN Reader begin -> private same-engine Backup body; original-role/whole-engine supplier refused before effect; Worker-native source reachability does not prove positive Owner handoff':
        fixture?'Dedicated qualification path, NOT admitted Store/Worker; scope retained conservatively':
        [host,connection,pin,owned].includes(file)?'Actual private loader/N-API/inherited lease/read chain; native Core/resource adapters require the real governed supplier; pre-host and VM overhead still require closed whole-engine admission':
        [service,shared,local,'localPoolA405.node.h','metadataLifecycleWave2.node.h'].includes(file)?'Actual Guardian physical/metadata/SHM dispatch and cleanup chain; provider/admission remain independently refused':
        'runtimeReceiptA29 requires explicit policy -> collectCurrentRuntime28 -> private-budget observer constructor/observe/finish; CLI without policy REFUSED',
      family,a22Category:category,a22Categories:family==='NAPI'||family==='HASH'?[0,4]:family==='SQLITE'?[0,1,2]:
        family==='READ_ARENA'||family==='EVENT_ARENA'?[0,3]:[category],
      maximumPayloadBytes:family==='READ_ARENA'||file===pin&&creator==='Buffer.allocUnsafeSlow'?65536:family==='EVENT_ARENA'?65535:null,
      maximumInstancesPerProducerInvocation:family==='PARSE'||family==='SERIALIZE'?null:1,
      globalMaximumInstances:null,allocatorMetadataBytes:null,alignmentBytes:null,maximumLiveBytes:null,
      lifetime:{allocation:'at the exact source call; constructor fields allocate per constructed observer, not once per module',
        end:retainer,physicalReleaseProved:false},
      overlap:'All collector arenas, parsed strings/events, observers, fork/exec table copies, finish snapshots, Supervisor/Worker/Owner and teardown conservatively overlap',
      preventiveAdmission:file===io||file===custody?'Explicit validated policy before I/O, bounded streaming with exact two-pass byte digests, staged exclusive publication; retained quarantines and global multiplicity UNKNOWN; no Guardian/provider authority':
        file===budget?'Native EVENTS/LOGMAX ceilings and bounded evidence encode/owned clone before observer mutation':
        family==='READ_ARENA'||family==='EVENT_ARENA'?
        'Literal per-invocation Buffer payload only; no whole-engine allocation budget before construction':
        family==='PARSE'&&file===trace?'65535 raw-byte line bound before decode/parse; graph/internal allocation maximum UNKNOWN':
        'Local shape/count/fixture checks are not whole-engine preventive admission; no finite global maximum proved',
      cleanupRetainers:{known:[retainer],complete:false},
      terminalDisposition:file===custody?'Retained stage/quarantine and optional destination; no unlink, no physical reclamation or provider release proved':
        [service,shared,local,'localPoolA405.node.h','metadataLifecycleWave2.node.h'].includes(file)?'Local close/retirement/checkpoint cannot erase the R39 hold; authenticated all-holder and provider terminal evidence remains mandatory':
        'No complete physical release or global retainer proof; conservative overlap remains',
      disposition:'SEMANTICALLY_REVIEWED_UNBOUNDED',inventoryApproval:false,admissible:false,
    };
  });
  check(new Set(sites.map(s=>s.site)).size===sites.length,'DUPLICATE_SITE');
  const unknown=sources['inspectionMemory.node.ts'].match(/export const A22_UNPROVED_TERMS = Object\.freeze\(\[([\s\S]*?)\]\);/);
  check(unknown,'A22_CATEGORIES');
  const categories=[...unknown![1].matchAll(/^\s*'([^']+)'/gm)].map((m,index)=>({
    index,requirement:m[1],sites:sites.filter(s=>s.a22Categories.includes(index)).map(s=>s.site),
    coverageComplete:false,maximumBytes:null,admissible:false,
    remaining:index===0?'Every actor bootstrap, native loader/allocator/kernel/stack and cross-process lifetime':
      index===1?'Actual next-definition SQLite parser/VDBE pre-effect allocation interception':
      index===2?'Same-engine malloc/PCache/pager/WAL/statement overlap and retained capacity':
      index===3?'All SQLite result/BLOB/native-to-Buffer conversions and global retainers':
      index===4?'All V8 graph/string/container allocations, backing/alignment and physical reclaim':
      'Full physical comparator snapshot/FK grouping/Set/Map workspace, serialization and teardown',
  }));
  check(categories.length===6,'A22_CATEGORY_COUNT');
  check(/#define EVENTS 100000\b/.test(sources['runtimeTraceA28.node.c'])&&
    /#define LOGMAX 268435456\b/.test(sources['runtimeTraceA28.node.c']),'NATIVE_PROTOCOL_LIMIT_BINDING');
  return freezeData({
    format:'RAHAL_RUNTIME_SEMANTIC_ALLOCATION_V1',bindings,sites,categories,
    localEnforcement:{nativeTraceEvents:100000,nativeTraceBytes:268435456,eventBytes:65535,
      publicObserverBypass:'Private mutation/snapshot methods; budget captures before all observe mutations',
      finish:'One immutable snapshot per revision, count bounded; old externally retained revisions UNKNOWN',
      actorMultiplicity:null,maximumPhysicalBytes:null,physicalReleaseProved:false,
      receiptCLI:'REFUSED_BEFORE_IO_WITHOUT_APPROVED_POLICY'},
    implicitObligations:[
      'Production Backup adds fixed native backup426 authority/state retainers, path/authority stack copies, implicit sqlite3_exec profile/BEGIN programs and simultaneous borrowed source, Scratch, Backup, scalar statements, Guardian tickets/metadata and destructor/death uncertainty; their whole-engine maximum remains UNKNOWN',
      'JSON/UTF8 strings, arrays/object literals, spread/map/filter/finish snapshots, Error/stack and diagnostic graphs are not exhausted by creator inventory',
      'Map/Set backing growth and deleted capacity, hash/decoder/stream native state and kernel FD allocation remain UNKNOWN',
      'Collector runs post-trace; its execution is outside the trace it validates and must not silently disappear from actor accounting',
      'Supervisor execFile, pipes, timeout/output buffers and Worker native/SQLite images are separate simultaneous obligations',
      'Observed descriptor close, actor exit or map deletion never proves OFD/VMA/COW/provider release',
    ],
    accountingComplete:false,inventoryComplete:false,maximumEngineBytes:null,
    applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
  });
}
