/** Semantic source review of the real receipt consumers and qualification
 * supervisor. Text inputs only: never imports or launches these producers.
 * Review is NOT allocation approval, inventory closure or physical release. */
import {createHash} from 'node:crypto';
import {freezeData} from '../serialization.ts';

export const RUNTIME_ALLOCATION_BINDINGS=Object.freeze({
  'runtimeClosureA28.node.ts':'178f6476644bff99d207f45ee732e142262dab58010572c6dfe6716312bb6d23',
  'mappingEvidenceA33.node.ts':'97fbea8900c5606825dc9b3f440b739d0dd4fc6c9842a55040cb630a11baedf9',
  'causalTransportA39.node.ts':'918bca9f26bf6d53f3c5146c3071a7d7f6728334eb48c4bdc993356efaf9dc85',
  'runtimeEvidenceA40.node.ts':'81527e6612c5e5c87839e72d450a11e754685de01e8b8ce88a9dfac9e15a80df',
  'inspectionSupervisor.node.ts':'f9be84427daaf8ff0b6aee2792dbad8d3a2f7b2815e5c8eb68985af2d3571c7d',
  'runtimeReceiptA29.node.ts':'ef05b045f8937afa4f4c7477c7105aff4348954e1c8cc5191d0361d61d5e4a7e',
  'runtimeReceiptIO.node.ts':'d7e61eabf65d8c5ec7c7086fc051f6aae43e4abfac5f0979ff6bed788b858d26',
  'runtimeObserverBudget.node.ts':'3a51df4c483083bdf603e17ef0689f2053e5c47508bc2add8668eeb676960e67',
  'readinessEvidenceA24.node.ts':'73372d5f2b7cfc51f9302aa55bfa476900ac47150d1f92c4fa5a3f81ec06c926',
  'jsonParser.ts':'61a85ff0387eccbc056fcc1ae1c11f9271b509a0b62beb8689ebefc8fc8e9375',
  'runtimeTraceA28.node.c':'734abc6a63858d18623c36e4539e922ef8898b2e6badf26dacdf5622e2ab26ec',
  'inspectionMemory.node.ts':'087b3592568bc94bcfc41f3fc1dea83a6255735ac22a2a188b82d0ad6606cba3',
} as const);
type File=keyof typeof RUNTIME_ALLOCATION_BINDINGS;
export type RuntimeAllocationSources=Readonly<Record<File,string>>;
type Family='READ_ARENA'|'EVENT_ARENA'|'POLICY_BUFFER'|'FD'|'CONTAINER'|'OBSERVER'|'DECODER'|'PARSE'|'STREAM'|'SQLITE'|'SERIALIZE';
type Spec=readonly [File,string,string,number,string,string,Family,string];
const trace='runtimeClosureA28.node.ts',mapping='mappingEvidenceA33.node.ts',
  transport='causalTransportA39.node.ts',native='runtimeEvidenceA40.node.ts',
  supervisor='inspectionSupervisor.node.ts',receipt='runtimeReceiptA29.node.ts',
  budget='runtimeObserverBudget.node.ts',io='runtimeReceiptIO.node.ts';

// Each row is a manually examined producer, not a creator-name auto-approval.
// Scanner lexical names for class field initializers are <module>; semantic
// symbols below explicitly identify the per-instance initializer instead.
const SPECS:readonly Spec[]=[
  [trace,'collectCurrentRuntime28','openSync',1,'const fd=openSync(', 'openSync','FD','finally closes exact trace FD; close error remains uncertain'],
  [trace,'collectCurrentRuntime28','Buffer.allocUnsafeSlow',1,'const buffer=Buffer.allocUnsafeSlow(65536)','Buffer.allocUnsafeSlow','READ_ARENA','local read buffer retained through trace drain/hash'],
  [trace,'collectCurrentRuntime28','Map',1,'pins=new Map<number,Event>()','new Map','CONTAINER','pins retain parsed events through result currentPins'],
  [trace,'collectCurrentRuntime28','Set',1,'mapped=new Set<number>()','new Set','CONTAINER','mapped IDs copied into result'],
  [trace,'collectCurrentRuntime28','MappingEvidence33',1,'const mappingEvidence=new MappingEvidence33()','new MappingEvidence33','OBSERVER','mapping finish creates additional arrays; returned result retains events'],
  [trace,'collectCurrentRuntime28','DescriptorEvidence35',1,'const descriptorEvidence=new DescriptorEvidence35()','new DescriptorEvidence35','OBSERVER','descriptor finish copies bindings; JS reclaim time unknown'],
  [trace,'collectCurrentRuntime28','CausalTransportEvidence39',1,'const causalTransport=new CausalTransportEvidence39()','new CausalTransportEvidence39','OBSERVER','transfer send/receive events retained by result'],
  [trace,'collectCurrentRuntime28','RuntimeEvidence40',1,'const runtime40=new RuntimeEvidence40()','new RuntimeEvidence40','OBSERVER','supplemental result retains roots/outputs/pins/refusals'],
  [trace,'collectCurrentRuntime28','Set',2,'const nodeExecPending=new Set<number>()','new Set','CONTAINER','pending exec IDs; exit does not prove V8 backing release'],
  [trace,'collectCurrentRuntime28','Set',3,'nodeTgids=new Set<number>()','new Set','CONTAINER','retained approved-node IDs; trust is not actor resource closure'],
  [trace,'collectCurrentRuntime28','Set',4,'threadPairs=new Set<string>()','new Set','CONTAINER','string thread pairs remain until collector returns/GC'],
  [trace,'collectCurrentRuntime28','Map',2,'const lineage=new Map<number,Lineage>()','new Map','CONTAINER','lineage 256-key check before new-key insertion; overhead/global count unknown'],
  [trace,'collectCurrentRuntime28','Map',3,'scopes=new Map<number,Scope>()','new Map','CONTAINER','scopes retire on topology changes; prior Map backing reclamation unknown'],
  [trace,'collectCurrentRuntime28','Map',4,'callerScopes=new Map<number,number>()','new Map','CONTAINER','retire deletes caller scope association; no allocator release evidence'],
  [trace,'collectCurrentRuntime28','Buffer.allocUnsafeSlow',2,'const eventArena=Buffer.allocUnsafeSlow(65535)','Buffer.allocUnsafeSlow','EVENT_ARENA','raw event arena coexists with decoded string and JSON graph'],
  [trace,'collectCurrentRuntime28','TextDecoder',1,"decoder=new TextDecoder('utf-8',{fatal:true})",'new TextDecoder','DECODER','decoder/native ICU state and decode output retained until GC'],
  [trace,'collectCurrentRuntime28','JSON.parse',1,'const e=JSON.parse(line) as Event','JSON.parse','PARSE','event graph shared across observers and result arrays'],
  [trace,'collectCurrentRuntime28','Map',5,'members:new Map()','new Map','CONTAINER','per freeze-scope member table, 24 rows per emitted batch not global proof'],
  [trace,'collectCurrentRuntime28','Set',5,'unrelated:new Set()','new Set','CONTAINER','per freeze-scope unrelated set; topology invalidation is not physical release'],
  [mapping,'<module>','Map',1,'private pins=new Map<number,Event33>()','new Map','CONTAINER','MappingEvidence33.pins instance field; retains entire kernel-pin event'],
  [mapping,'<module>','Map',2,'private mappings=new Map<number,Mapping33>()','new Map','CONTAINER','MappingEvidence33.mappings retains entry/exit/VMA rows'],
  [mapping,'<module>','Set',1,'private unresolved=new Set<string>()','new Set','CONTAINER','MappingEvidence33.unresolved diagnostics copied by finish'],
  [mapping,'<module>','Map',3,'private active35=new Map<number,number>()','new Map','CONTAINER','MappingEvidence33.active35 tracks latest TID operation, no standalone cap'],
  [mapping,'<module>','Map',4,'private pending=new Map<number,Event33>()','new Map','CONTAINER','DescriptorEvidence35.pending retains in-flight entry event'],
  [mapping,'<module>','Map',5,'private tables=new Map<number,Map<number,','new Map','CONTAINER','DescriptorEvidence35.tables retains historical table copies after actor exit'],
  [mapping,'<module>','Map',6,'private generations=new Map<string,number>()','new Map','CONTAINER','DescriptorEvidence35.generations retains retired key history; 100000 unique keys, not bytes'],
  [mapping,'<module>','Map',7,'private actorTables=new Map<number,number>()','new Map','CONTAINER','DescriptorEvidence35.actorTables deletes on task-exit; no physical charge release'],
  [mapping,'<module>','Map',8,'private splitEffects=new Map<number,','new Map','CONTAINER','DescriptorEvidence35.splitEffects retains pending close-range fork effects'],
  [mapping,'<module>','Set',2,'private unresolved=new Set<string>([','new Set','CONTAINER','DescriptorEvidence35.unresolved retains initial inherited-FD/OFD unknowns'],
  [mapping,'table','Map',1,'t=new Map();this.tables.set(id,t)','new Map','CONTAINER','per descriptor table; table rows and history remain after close/reap'],
  [mapping,'#observeOwned','Map',1,'const copy=new Map([...this.table(parent)]','new Map','CONTAINER','fork copy overlaps parent, temporary entry array, mapped bindings and history'],
  [mapping,'#observeOwned','Map',2,'next=new Map<number,{generation:number;origin:string;cloexec:boolean|null}>()','new Map','CONTAINER','exec copy charged into generation history before new table; old table/snapshots retained'],
  [transport,'<module>','Map',1,'private transfers=new Map<number,Transfer>()','new Map','CONTAINER','CausalTransportEvidence39.transfers retains at most100000 records per observer, payload unknown'],
  [transport,'#observeOwned','Map',1,'send:new Map()','new Map','CONTAINER','per controlled transfer send rights; <=3 logical rights, object/Map overhead unknown'],
  [transport,'#observeOwned','Map',2,'receive:new Map()','new Map','CONTAINER','per controlled transfer receive rights; overlaps send map and parsed events'],
  [native,'<module>','Map',1,'private roots=new Map<number,Row40[]>()','new Map','CONTAINER','RuntimeEvidence40.roots <=256 tasks times5 rows, native fields variable, backing unknown'],
  [native,'<module>','Map',2,'private cloneEntries=new Map<string,Row40>()','new Map','CONTAINER','RuntimeEvidence40.cloneEntries <=100000 entries; output arrays retain successful results'],
  [supervisor,'digest','createReadStream',1,'createReadStream(path, { highWaterMark: chunkSize })','createReadStream','STREAM','async iterator owns stream FD/chunks; highWaterMark is not whole-stream/global bound'],
  [supervisor,'probeV2HeapFixture','JSON.parse',1,'const receipt = JSON.parse(stdout) as ProbeReceipt','JSON.parse','PARSE','receipt coexists with child stdout/stderr buffers; payload checked only after parse'],
  [supervisor,'runFixture','openSync',1,"closeSync(openSync('catalog.sqlite', 'wx', 0o600))",'openSync','FD','exclusive create with immediate close; file remains owned by fixture Scratch cleanup'],
  [supervisor,'runFixture','Database',1,"const db = new Database('catalog.sqlite',",'new Database','SQLITE','fixture connection/parser/pager and native allocator; finally close not physical allocator proof'],
  [supervisor,'runFixture','JSON.stringify',1,'update(JSON.stringify(options))','JSON.stringify','SERIALIZE','compile-option rows, sorted array, JSON string and hash input coexist'],
  [supervisor,'<module>','JSON.stringify',1,'process.stdout.write(JSON.stringify(runFixture(','JSON.stringify','SERIALIZE','fixture CLI result serialization and stdout buffering; no inspection authority'],
  [mapping,'<module>','RuntimeObserverBudget',1,'this.#budget=new RuntimeObserverBudget(limits);','new RuntimeObserverBudget','OBSERVER','Mapping observer budget and immutable cached revision; old escaped snapshots remain unknown'],
  [mapping,'<module>','RuntimeObserverBudget',2,'this.#budget=new RuntimeObserverBudget(limits);','new RuntimeObserverBudget','OBSERVER','Descriptor observer budget; local close is NOT physical release'],
  [transport,'<module>','RuntimeObserverBudget',1,'this.#budget=new RuntimeObserverBudget(limits);','new RuntimeObserverBudget','OBSERVER','Transport observer budget and retained transfer snapshot'],
  [native,'<module>','RuntimeObserverBudget',1,'this.#budget=new RuntimeObserverBudget(limits);','new RuntimeObserverBudget','OBSERVER','Supplemental observer budget and retained native snapshot'],
  [budget,'capture','JSON.parse',1,'const owned=freezeData(JSON.parse(','JSON.parse','PARSE','privately owned event graph <=65535 encoded bytes, immutable and retained by selected observers'],
  [budget,'capture','TextDecoder',1,"new TextDecoder('utf-8',{fatal:true})",'new TextDecoder','DECODER','bounded evidence arena, decoder and private input clone coexist before mutation'],
  [io,'readRuntimeReceipt','openSync',1,'const fd=openSync(path,constants.O_RDONLY','openSync','FD','explicit approved policy before open; close exact descriptor in finally'],
  [io,'readRuntimeReceipt','Buffer.alloc',1,'const bytes=Buffer.alloc(Number(before.size))','Buffer.alloc','POLICY_BUFFER','fstat size checked against explicit policy before alloc; input and parser graphs overlap'],
  [io,'readRuntimeReceipt','Buffer.alloc',2,'probe=Buffer.alloc(1)','Buffer.alloc','POLICY_BUFFER','one-byte EOF probe, exact descriptor close; allocator cost unknown'],
  [io,'encodeRuntimeReceipt','Buffer.alloc',1,'const chunk=Buffer.alloc(Math.min(','Buffer.alloc','POLICY_BUFFER','one policy-bounded reusable streaming chunk; no whole-output intermediate string'],
  [io,'emit','Buffer.from',1,'for(const byte of Buffer.from(s))','Buffer.from','POLICY_BUFFER','only bounded JSON scalar/codepoint fragments; parent graph and reusable chunk coexist'],
  [io,'writeRuntimeReceipt','openSync',1,'const fd=openSync(path,constants.O_WRONLY','openSync','FD','exclusive output after preflight; fsync/close; failed partial output retained, no provider authority'],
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
    const symbol=lexical==='<module>'&&classes.length?classes.at(-1)![1]+'.<instance-field>':lexical;
    const category=family==='READ_ARENA'||family==='EVENT_ARENA'||family==='POLICY_BUFFER'?3:
      family==='SQLITE'?2:family==='DECODER'||family==='PARSE'||family==='CONTAINER'?4:
      family==='SERIALIZE'?5:0;
    return {
      site:`${prefix+file}:${lexical}:${creator}:${ordinal}`,
      producer:{path:prefix+file,symbol,scannerLexicalSymbol:lexical,semanticAnchor:text,
        sha256:RUNTIME_ALLOCATION_BINDINGS[file],line:sources[file].slice(0,callOffset).split('\n').length,offset:callOffset},
      resource:family==='FD'?['DESCRIPTOR','KERNEL_OBJECT',...(fixture?['DISK_FILE','FILESYSTEM_METADATA']:[])]:
        family==='STREAM'?['DESCRIPTOR','KERNEL_OBJECT','MEMORY']:family==='SQLITE'?['MEMORY','DISK','DESCRIPTOR','MAPPING']:['MEMORY'],
      owningActor:fixture?'QUALIFICATION_SUPERVISOR_OR_FIXTURE_CHILD':'POST_TRACE_RECEIPT_OBSERVER',
      owningImage:'Pinned Node/V8 and dependent native images required; no actual image/actor attestation in source review',
      reachability:fixture?'Dedicated qualification path, NOT admitted Store/Worker; scope retained conservatively':
        'runtimeReceiptA29 requires explicit policy -> collectCurrentRuntime28 -> private-budget observer constructor/observe/finish; CLI without policy REFUSED',
      family,a22Category:category,a22Categories:family==='SQLITE'?[0,1,2]:
        family==='READ_ARENA'||family==='EVENT_ARENA'?[0,3]:[category],
      maximumPayloadBytes:family==='READ_ARENA'?65536:family==='EVENT_ARENA'?65535:null,
      maximumInstancesPerProducerInvocation:family==='PARSE'||family==='SERIALIZE'?null:1,
      globalMaximumInstances:null,allocatorMetadataBytes:null,alignmentBytes:null,maximumLiveBytes:null,
      lifetime:{allocation:'at the exact source call; constructor fields allocate per constructed observer, not once per module',
        end:retainer,physicalReleaseProved:false},
      overlap:'All collector arenas, parsed strings/events, observers, fork/exec table copies, finish snapshots, Supervisor/Worker/Owner and teardown conservatively overlap',
      preventiveAdmission:file===io?'Explicit validated policy before I/O, size before decode/parse, two-pass bounded streaming output; no whole-engine authority':
        file===budget?'Native EVENTS/LOGMAX ceilings and bounded evidence encode/owned clone before observer mutation':
        family==='READ_ARENA'||family==='EVENT_ARENA'?
        'Literal per-invocation Buffer payload only; no whole-engine allocation budget before construction':
        family==='PARSE'&&file===trace?'65535 raw-byte line bound before decode/parse; graph/internal allocation maximum UNKNOWN':
        'Local shape/count/fixture checks are not whole-engine preventive admission; no finite global maximum proved',
      cleanupRetainers:{known:[retainer],complete:false},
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
