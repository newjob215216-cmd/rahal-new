/** Offline source-bound submodel of resourceProof34, never an admission token.
 * No filesystem, SQLite, loader, actor or allocation/GC experiment is run. */
import {createHash} from 'node:crypto';
import {freezeData} from '../serialization.ts';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';

export const CATALOG_PAYLOAD_SOURCES34=Object.freeze({
  'catalogReaderA28.node.c':'1eedeb7cc6ddf5a66839a6ca868e084da0664935743f326b5e1b25fa3419ac8f',
  'catalogCombinedA28.node.c':'7165330745c61c1763d1c8daf0bf2e63f5ec7d285c492e7cd06f36cfc587a6e3',
  'catalogAcquireA28.node.ts':'14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6',
  'boundedObservation.node.ts':'867c1e70b476c00883a38a34a3849d3c67242079da8f32bf1f579b20130a1f55',
  'inspectionLimitsA33.node.ts':'9b642b7bd8fc589a9dc61712a04057f4a0aa8f730fabc90f0897190606e3e506',
  'sourcePolicyA40.node.h':'ed9832f62a5f6e480e6e07835fac71b0aeec0eb91b787f96ecb4ff5bde69cbe2',
  'workerTransformA29.node.mjs':'0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8',
  'workerTransformA28.node.mjs':'66d91e7d4d502a6f7b5d0fab460acaed003e608f101d28502fe8dd5a23b48486',
  'inspectionProcessA24.node.ts':'09f143aae3775bd2cf0dd3111ea67d26bb9406b70adfcc6a89af0ec88ebfba95',
  'inspectionProtocolA24.node.ts':'f83fe09d2233d964f95f9110ae92f92526e0dec9e21c1192ad17d0df0a4118f8',
  'inspectionSupervisorA24.node.ts':'3b7e3f8a5b6c10fd08fafc20bffd02c591771cfa8fc37c7be1ceb25cf52b97d2',
  'boundedComparator.node.ts':'0fb12a506e6c5f060180a9bd6e3f6150188c3abee7e5e3ae7077570fa079a554',
} as const);
// Separate additive bindings keep the accepted Reader/Supervisor bindings intact.
export const PROCESS_PAYLOAD_SOURCES34=Object.freeze({
  'inspectionEnvelopeA24.node.ts':'11d02134265f764b91981add0c881c85994dc4fa66b398bbcb2b2a27f10b16ec',
  'inspectionProbesA24.node.ts':'ffa930ba1fdfa9ce127ff347fd076f27611ca4a71e62a077f753f4b1cee93765',
} as const);
export const READINESS_PAYLOAD_SOURCES34=Object.freeze({
  'inspectionProcessA24.node.ts':'efe102b6df2aa05d3858646d2b249a8fe8c9c1273cc8df94bfa557fbe97bb489',
  'readinessEvidenceA24.node.ts':'843adf83007699d653d562a005a38aafad915bbbde801bb89e8fdea60237f90d',
} as const);
export const COMPARATOR_PAYLOAD_SOURCES34=Object.freeze({
  'boundedComparator.node.ts':'422d9adf6595625cc58cca02151f2ad7c447cb73ffd5304f79bf27fc178fd8a3',
  'catalogColumnAttributes.node.ts':'be6c9e5f70e50a2c6a7119c062c05b05e4c5ee337ddd6b952b007c2ba8793f07',
} as const);
// Current connected native sources, separate from the accepted historical
// arithmetic pins above. Current input must bind every applicable dependency.
export const CURRENT_NATIVE_PAYLOAD_SOURCES34=Object.freeze({
  'nativeResourceContract.node.h':'79cea7fb167e8af3dbaddc175a5cb535bafc04643f789276c9853c4d71aae015',
  'guardianTerminalContract.node.h':'2cb0fb95f31f90d9b8a0f74b848d494c3a9d9e74b8d4bef54c4cda6d91dbbca0',
  'catalogReaderA28.node.c':'579f3fb984d9d274c303e0ec95b290f5cc86c7717114d58a7fae7fcd264727a1',
  'sourcePolicyA40.node.h':'122c2a6e255a797b16ccf821931e84b5f31323cf7af5f2e2bc2a4e47e81f8a00',
  'connectionHostA29.node.c':'1a99da57f230b362654cb082552000abb2e5b3a9079d97571a39407499ba962c',
  'productionBackupA426.node.h':'b24eaa4cebe53ddea1117098d9d70ac0db223701d98d6256b3df481cc2e89916',
  'nativeResourceBoundary.node.h':'a8feb5113094cd380bf075c10afd927f9cca19099bd797cd9ae2511678834e2c',
  'trustedCoreSupplier.node.h':'14d6e48511a2aef65eb7211c83f1fa4b91141208fd97ed41a879cde53d4a9687',
  'guardianTerminalBoundary.node.h':'a55ee255339282ec2607064d25faecc1ed0bd514eb255a30cb83c2939430c15c',
  'localStorageA40.node.h':'5efa38420338d845470d190e679b300ff4049c5805a493633a722ed3aea7cf7a',
  'localMetadataA422.node.h':'bcbeb3753aec79b302c41a7ab570d90616c623d84fc97af890095a869300f5a9',
  'lifecycleControllerWave4.node.h':'0024ad9c48402aa3ba0a45779d7ea261707dbdf970d186d418133b6e71727804',
} as const);
export type CatalogPayloadSources34=Readonly<Record<keyof typeof CATALOG_PAYLOAD_SOURCES34,string>&
  Partial<Record<keyof typeof PROCESS_PAYLOAD_SOURCES34|keyof typeof READINESS_PAYLOAD_SOURCES34|
    keyof typeof COMPARATOR_PAYLOAD_SOURCES34|keyof typeof CURRENT_NATIVE_PAYLOAD_SOURCES34,string>>>;
const insist=(ok:unknown,why:string):void=>{if(!ok)throw new Error('A34_CATALOG_'+why);};
function capture(text:string,pattern:string){
  const hits=[...text.matchAll(new RegExp(pattern,'gm'))];
  insist(hits.length===1,'SOURCE_SHAPE:'+pattern);return hits[0][1];
}
/** Deliberately small source-expression grammar; never evals supplied code. */
function integer(expression:string):number{
  const compact=expression.replace(/\s/g,''),tokens=compact.match(/\d+|[()+-]/g)??[];
  insist(tokens.join('')===compact&&tokens.length>0,'EXPRESSION:'+expression);let at=0;
  function atom():bigint{
    const token=tokens[at++];
    if(token==='('){const n=sum();insist(tokens[at++]===')','EXPRESSION:'+expression);return n;}
    insist(typeof token==='string'&&/^\d+$/.test(token),'EXPRESSION:'+expression);
    return BigInt(token);
  }
  function sum():bigint{
    let n=atom();
    while(tokens[at]==='+'||tokens[at]==='-'){const op=tokens[at++],v=atom();n=op==='+'?n+v:n-v;}
    return n;
  }
  const result=sum();insist(at===tokens.length&&result>=0n&&result<=BigInt(Number.MAX_SAFE_INTEGER),'EXPRESSION:'+expression);
  return Number(result);
}

/** Exact compatibility projection, NOT a claim that the current Process file
 * still has its historical hash. Current identities and supersession are
 * carried in processWorker.readinessEvidence. Only the two approved additions
 * may be projected out; arbitrary source drift still fails closed. */
export function historicalProcessSource34(text:string){
  if(createHash('sha256').update(text).digest('hex')!==READINESS_PAYLOAD_SOURCES34['inspectionProcessA24.node.ts'])return text;
  for(const addition of [
    "import { boundedReadinessEvidence24 } from './readinessEvidenceA24.node.ts';\n",
    "  const json=boundedReadinessEvidence24;\n",
  ]){
    insist(text.split(addition).length===2,'READINESS_PROJECTION_SHAPE');text=text.replace(addition,'');
  }
  insist(createHash('sha256').update(text).digest('hex')===
    CATALOG_PAYLOAD_SOURCES34['inspectionProcessA24.node.ts'],'READINESS_PROJECTION_HASH');
  return text;
}
export function catalogReaderPayloadProof34(sources:CatalogPayloadSources34){
  const currentNative=currentNativePayloadBinding34(sources);
  const pins=currentNative===null?CATALOG_PAYLOAD_SOURCES34:
    {...CATALOG_PAYLOAD_SOURCES34,...CURRENT_NATIVE_PAYLOAD_SOURCES34};
  const comparator=currentComparatorBinding34(sources);
  if(comparator!==null)sources={...sources,
    'boundedComparator.node.ts':historicalComparatorSource34(sources['boundedComparator.node.ts'])};
  const proof=sources['readinessEvidenceA24.node.ts']===undefined?
    legacyCatalogPayloadProof34(sources,pins):readinessCatalogPayloadProof34(sources,pins);
  return freezeData({...proof,currentNative});
}
export function currentNativePayloadBinding34(sources:CatalogPayloadSources34){
  if(createHash('sha256').update(sources['catalogReaderA28.node.c']).digest('hex')===
    CATALOG_PAYLOAD_SOURCES34['catalogReaderA28.node.c']&&
    sources['nativeResourceBoundary.node.h']===undefined)return null;
  const bindings=Object.entries(CURRENT_NATIVE_PAYLOAD_SOURCES34).map(([file,expected])=>{
    const text=sources[file as keyof CatalogPayloadSources34];
    insist(typeof text==='string','SOURCE_INPUT:'+file);
    const actual=createHash('sha256').update(text!).digest('hex');
    insist(actual===expected,'STALE_SOURCE_HASH:'+file);return {file,sha256:actual};
  });
  return freezeData({bindings,scope:'Current supported payload arithmetic and typed-native dependency joins ONLY',
    wholeEngineMaximum:null,accountingComplete:false,admission:'REFUSED'} as const);
}
/** Preserve accepted payload arithmetic, not obsolete column semantics.
 * The production comparator is never changed or executed by this projection.
 * Both complete current sources must bind before the historical projection. */
export function currentComparatorBinding34(sources:CatalogPayloadSources34){
  const source=sources['boundedComparator.node.ts'],helper=sources['catalogColumnAttributes.node.ts'];
  const old=createHash('sha256').update(source).digest('hex')===CATALOG_PAYLOAD_SOURCES34['boundedComparator.node.ts'];
  if(old&&helper===undefined)return null;
  const bindings=Object.entries(COMPARATOR_PAYLOAD_SOURCES34).map(([file,expected])=>{
    const text=sources[file as keyof CatalogPayloadSources34];
    insist(typeof text==='string','SOURCE_INPUT:'+file);
    const actual=createHash('sha256').update(text!).digest('hex');
    insist(actual===expected,'STALE_SOURCE_HASH:'+file);return {file,sha256:actual};
  });
  return freezeData({bindings,legacyProjectionSHA256:CATALOG_PAYLOAD_SOURCES34['boundedComparator.node.ts'],
    scope:'Historical payload arithmetic only; current corrected column semantics remain authoritative',
    helperBootstrapAndAllocatorMaximum:null,accountingComplete:false,admission:'REFUSED'} as const);
}
export function historicalComparatorSource34(text:string){
  insist(createHash('sha256').update(text).digest('hex')===
    COMPARATOR_PAYLOAD_SOURCES34['boundedComparator.node.ts'],'STALE_SOURCE_HASH:boundedComparator.node.ts');
  text=text.replace("import { catalogColumnAttributes } from './catalogColumnAttributes.node.ts';\n",'');
  const current='const columnManifest=tableNames.map(t=>V2_DECLARATIONS[t].map(catalogColumnAttributes));';
  const retained=`const columnManifest=tableNames.map(t=>V2_DECLARATIONS[t].map((d,cid)=>{
  // IS NOT NULL predicates inside a generated CASE are not column constraints.
  // Frozen declarations place their constraints before GENERATED ALWAYS.
  // Do not inherit the structural adapter's whole-string substring error for
  // purged_discovery_marker; require its actual SQLite nullability exactly.
  const declaration=d.split(' GENERATED ALWAYS')[0];
  const [name,type]=declaration.split(' '),pk=declaration.includes('PRIMARY KEY')?1:0;
  return [cid,name,type,declaration.includes('NOT NULL')||(pk===1&&type!=='INTEGER')?1:0,null,pk,d.includes('GENERATED ALWAYS')?3:0] as Expected[];
}));`;
  insist(text.split(current).length===2,'COMPARATOR_PROJECTION_SHAPE');
  text=text.replace(current,retained);
  insist(createHash('sha256').update(text).digest('hex')===
    CATALOG_PAYLOAD_SOURCES34['boundedComparator.node.ts'],'COMPARATOR_PROJECTION_HASH');
  return text;
}
export type ReadinessEvidenceProof34=ReturnType<typeof readinessCatalogPayloadProof34>['processWorker']['readinessEvidence'];
function readinessCatalogPayloadProof34(sources:CatalogPayloadSources34,pins:Readonly<Record<string,string>>=CATALOG_PAYLOAD_SOURCES34){
  const bindings=Object.entries(READINESS_PAYLOAD_SOURCES34).map(([file,expected])=>{
    const text=sources[file as keyof typeof READINESS_PAYLOAD_SOURCES34];
    insist(typeof text==='string','SOURCE_INPUT:'+file);
    const actual=createHash('sha256').update(text!,'utf8').digest('hex');
    insist(actual===expected,'STALE_SOURCE_HASH:'+file);return {file,sha256:actual};
  });
  const p=sources['inspectionProcessA24.node.ts'],s=sources['readinessEvidenceA24.node.ts']!;
  const legacy=legacyCatalogPayloadProof34({...sources,'inspectionProcessA24.node.ts':historicalProcessSource34(p)},pins);
  insist(legacy.processWorker!==null,'READINESS_PROCESS_BINDINGS_REQUIRED');
  const maximum=integer(capture(s,'A24_READY_BYTES=([0-9]+)')),
    depth=integer(capture(s,'A24_READY_DEPTH=([0-9]+)')),
    visits=integer(capture(s,'A24_READY_VISITS=([0-9]+)'));
  insist(maximum===legacy.processWorker!.evidence.acceptedWireLengthMaximum,'READINESS_WIRE_LIMIT');
  insist(s.includes('maximum=A24_READY_BYTES')&&
    s.includes("if(!Number.isSafeInteger(maximum)||maximum<=0||maximum>A24_READY_BYTES)refuse('CAPACITY');")&&
    s.includes('const output=Buffer.alloc(maximum);')&&
    s.includes('const ancestors=new Array<object|undefined>(A24_READY_DEPTH);')&&
    s.includes('return output.subarray(0,used);')&&!s.includes('JSON.stringify(')&&
    p.includes('  const json=boundedReadinessEvidence24;\n  const evidence=Buffer.from(json('),'READINESS_IMPLEMENTATION');
  const readinessEvidence={
    bindings,algorithm:'FIXED_CAPACITY_DIRECT_UTF8_SERIALIZER',
    productionCaller:'worker-local json alias; existing Buffer.from makes one bounded copy after successful serialization',
    legacyProjection:{sha256:CATALOG_PAYLOAD_SOURCES34['inspectionProcessA24.node.ts'],
      removedAdditions:2,verifiedExact:true,
      meaning:'Prior fields retain their accepted historical source/projection values, not the current Process identity.'},
    supersedesLegacyEvidenceAllocation:true,
    supersededPaths:['processWorker.evidence','processWorker.terms[Worker evidence]'],
    maximumAcceptedUTF8Bytes:maximum,maximumDestinationBufferPayload:maximum,
    maximumReturnedViewPayload:maximum,maximumCallerBufferFromPayload:maximum,
    simultaneousSelectedBufferPayload:maximum*2,maximumWholeMessageJSONStringUTF16Units:0,
    maximumTraversalDepth:depth,maximumVisitedPropertiesAndItems:visits,
    scratch:{ancestorReferenceSlots:depth,maximumPrimitiveStringUTF16Units:maximum-1,
      maximumLogicalPrimitiveUTF16Bytes:(maximum-1)*2,
      bigintThresholdDecimalExponent:maximum-2,bigintThresholdInstances:2,
      narrowedCeilingAdditionalThresholdInstances:2,
      narrowedCeilingThresholdExponentMaximum:maximum-2,
      descriptorObjectsPerVisitMaximum:4,explicitUnboundedKeyOrChunkLists:0,
      V8EnumerationMetadataBytes:null,V8CallFrameAndDescriptorBytes:null,
      bigintNativeWorkspaceBytes:null,allocatorAndRetentionBytes:null},
    wholeMessageJSONStringifyCalled:false,JSONStringAndOutputBufferCoexist:false,
    primitiveTextMayCoexistWithOutput:true,
    validation:'checked writes before every destination effect; no complete unbounded JSON String/Buffer; refused output never published',
    conditionalProbes:{outputSubjectToSameSerializer:true,constructionMaximum:null,lifetimeMaximum:null},
    wholeWorkerMaximum:null,wholeEngineMaximum:null,accountingComplete:false,
    applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
  } as const;
  return freezeData({...legacy,processWorker:{...legacy.processWorker!,readinessEvidence}});
}
function legacyCatalogPayloadProof34(sources:CatalogPayloadSources34,pins:Readonly<Record<string,string>>=CATALOG_PAYLOAD_SOURCES34){
  const c=sources['catalogReaderA28.node.c'],limits=sources['inspectionLimitsA33.node.ts'];
  insist(typeof c==='string'&&typeof limits==='string','SOURCE_INPUT');
  const pairs=[['ROWMAX','rowBytes'],['CELLMAX','cellBytes'],['TOTALMAX','bodyBytes']] as const;
  const consistency=pairs.map(([symbol,key])=>{
    const nativeExpression=capture(c,'^#define '+symbol+'[ \\t]+([^\\n]+)'),
      tsExpression=capture(limits,'\\b'+key+':([^,}]+)'),
      nativeBytes=integer(nativeExpression),tsBytes=integer(tsExpression);
    // Report both sides before hash validation; never repair a source conflict.
    insist(nativeBytes===tsBytes,'LIMIT_CONFLICT:'+symbol+':'+nativeExpression+'='+nativeBytes+
      ';'+key+':'+tsExpression+'='+tsBytes);
    insist(tsBytes===CATALOG_BOUNDS28[key],'LOADED_LIMIT_CONFLICT:'+key);
    return {symbol,key,nativeExpression,tsExpression,nativeBytes,tsBytes};
  });
  const bindings=Object.entries(pins).map(([file,expected])=>{
    const text=sources[file as keyof typeof CATALOG_PAYLOAD_SOURCES34];insist(typeof text==='string','SOURCE_INPUT:'+file);
    const actual=createHash('sha256').update(text,'utf8').digest('hex');
    insist(actual===expected,'STALE_SOURCE_HASH:'+file+':expected='+expected+':actual='+actual);
    return {file,sha256:actual};
  });
  const acq=sources['catalogAcquireA28.node.ts'],observation=sources['boundedObservation.node.ts'];
  const bound=(key:keyof typeof CATALOG_BOUNDS28)=>{
    const value=integer(capture(limits,'\\b'+key+':([^,}]+)'));
    insist(value===CATALOG_BOUNDS28[key],'LOADED_LIMIT_CONFLICT:'+key);return value;
  };
  const rowBytes=bound('rowBytes'),cellBytes=bound('cellBytes'),bodyBytes=bound('bodyBytes');
  const rows=integer(capture(c,'s->rows>=(\\d+)')),projections=integer(capture(c,'for\\(unsigned p=0;p<(\\d+);p\\+\\+\\)'));
  insist(rows===bound('rows')&&projections===bound('projections'),'CARDINALITY_CONFLICT');
  const nativeFrames=rows+projections,frameGuard=bound('frames');
  insist(nativeFrames<=frameGuard,'FRAME_GUARD_CONFLICT');
  const expression=capture(acq,'Buffer\\.allocUnsafeSlow\\(([^)]+)\\)');
  const arenaBytes=integer(expression.replace(/CATALOG_BOUNDS28\.(\w+)/g,(_,key:keyof typeof CATALOG_BOUNDS28)=>String(bound(key))));
  const headerBytes=integer(capture(acq,'let at=(\\d+),frames=0;'));
  insist(arenaBytes===bodyBytes+headerBytes,'WIRE_HEADER_CONFLICT');
  const receiver=observation.slice(observation.indexOf('static receiver('),observation.indexOf('static #finish('));
  const receiverHeader=integer(capture(receiver,'length>=(\\d+)'));
  const receiverTail=integer(capture(receiver,'length<=CATALOG_BOUNDS28\\.bodyBytes\\+(\\d+)'));
  insist(receiverHeader===headerBytes&&receiverTail===headerBytes,'RECEIVER_HEADER_CONFLICT');
  const workspaceCount=[...c.matchAll(/^static Reader reader_arena405;/gm)].length;
  const combinedDefinitions=[...sources['catalogCombinedA28.node.c'].matchAll(/^#include "catalogReaderA28\.node\.c"/gm)].length;
  insist(workspaceCount===1&&/unsigned char row\[ROWMAX\];/.test(c),'STATIC_WORKSPACE');
  insist(combinedDefinitions===1,'COMBINED_WORKSPACE');
  /* The atomic Reader claim also serializes access to volatile Backup state.
   * A retained source/destination must block reuse before arena memset, while
   * releasing only the newly acquired (otherwise unowned) Reader claim. */
  insist(/if\(atomic_flag_test_and_set_explicit\(&reader_claim405,memory_order_acquire\)\)\s*return SQLITE_BUSY;\s*if\(!r426_idle426\(&backup426\)\)\{\s*atomic_flag_clear_explicit\(&reader_claim405,memory_order_release\);\s*return SQLITE_BUSY;\s*\}\s*Reader \*s=&reader_arena405;/.test(c),'COMPETING_CLAIM');
  insist(/memset\(s,0,sizeof\(\*s\)\);atomic_flag_clear_explicit\(&reader_claim405,memory_order_release\)/.test(c),'CLAIM_RELEASE');
  insist(/sqlite3_result_blob\(c,s->row,\(int\)length,SQLITE_TRANSIENT\)/.test(c),'TRANSIENT_COPY');
  const arenaCount=[...acq.matchAll(/Buffer\.allocUnsafeSlow\(/g)].length,
    receiverCount=[...receiver.matchAll(/Buffer\.allocUnsafeSlow\(length\)/g)].length;
  insist(arenaCount===1&&receiverCount===1,'WIRE_ALLOCATION_SITES');
  insist(acq.includes('arena.set(chunk,at)')&&acq.includes('arena.subarray(0,at)')&&
    acq.includes('sink.write(bytes);const observation=sink.end();nativeWire28.set(observation,bytes)'),'WIRE_OWNERSHIP');
  const offsetElements=integer(capture(observation,'new Uint32Array\\((\\d+)\\)'));
  const offsetPayload=offsetElements*Uint32Array.BYTES_PER_ELEMENT;
  const transportHeader=integer(capture(sources['inspectionProtocolA24.node.ts'],'A24_HEADER_BYTES=(\\d+)'));
  const term=(file:keyof typeof CATALOG_PAYLOAD_SOURCES34,symbol:string,limitExpression:string,payloadBytes:number,
    maximumInstances:number,scope:string,start:string,end:string,overlap:string,releaseEvidence:string)=>({
    sourceSymbol:symbol,sourceFile:file,sourceHash:pins[file],
    limitExpression,payloadBytes,maximumInstances,scope,lifetimeStart:start,lifetimeEnd:end,overlap,releaseEvidence,
    allocatorOverheadBytes:null,physicalReleaseProved:false,globalMaximumInstances:null,runtimeRetentionBytes:null,
  });
  return freezeData({
    bindings,consistency,
    classification:['PER_INVOCATION_KNOWN','PER_EXTENSION_IMAGE_KNOWN','GLOBAL_MAXIMUM_UNKNOWN',
      'ALLOCATOR_OVERHEAD_UNKNOWN','RUNTIME_RETENTION_UNKNOWN'],
    frame:{rowBytes,cellBytes,bodyBytes,headerBytes,wireBytes:arenaBytes,rows,projections,
      nativeFrameUpperBound:nativeFrames,tsFrameGuard:frameGuard,
      relationship:'native row-plus-projection bound <= TS guard; not an equality'},
    terms:[
      term('catalogReaderA28.node.c','Reader.row / reader_arena405','ROWMAX',rowBytes,workspaceCount,
        'PER_EXTENSION_IMAGE_KNOWN','image static storage exists before claim','image unload/process teardown; residency unmeasured',
        'Static payload can coexist with all invocation payloads',
        'destroy resets contents/claim only; permanent loaded image is not freed by Reader close'),
      term('catalogReaderA28.node.c','send_row28','length <= ROWMAX; SQLITE_TRANSIENT',rowBytes,1,
        'PER_ACTIVE_RESULT_KNOWN','sqlite3_result_blob copies the current row','SQLite/binding releases result; physical timing unknown',
        'Conservatively overlaps native row and JS conversion; actual overlap not measured',
        'SQLITE_TRANSIENT is a copy contract, not an allocator/OS release receipt'),
      term('catalogAcquireA28.node.ts','scalar/get chunk','chunk.length <= CATALOG_BOUNDS28.rowBytes',rowBytes,1,
        'PER_ACTIVE_SCALAR_KNOWN','binding returns chunk','iteration reference ends; GC/residency unknown',
        'Copied into arena; unreachable earlier chunks may remain resident',
        'Statement close is not proof of Buffer/GC physical release'),
      term('catalogAcquireA28.node.ts','acquirePrivateRowBody28 arena',expression,arenaBytes,arenaCount,
        'PER_INVOCATION_KNOWN','Buffer.allocUnsafeSlow','all wire/WeakMap/caller retainers lost; GC unknown',
        'Source arena remains reachable while receiver allocates and copies',
        'subarray retains the original full arena; weak key is not a physical-release proof'),
      term('boundedObservation.node.ts','BoundedV2PhysicalObservation.receiver','length <= bodyBytes + headerBytes',arenaBytes,receiverCount,
        'PER_INVOCATION_KNOWN','Buffer.allocUnsafeSlow(length)','all sink/observation/BinaryCell retainers lost; GC unknown',
        'Second distinct backing store coexists with source wire during sink.write/end/comparison',
        'owned WeakMap retains private bytes; no deterministic reclamation receipt'),
    ],
    perInvocation:{arenaPayloadBytes:arenaBytes,receiverPayloadMaximum:arenaBytes,
      receiverActualExpression:'length = at <= arena.length; not always maximum-sized',
      knownFullPayloadBuffers:arenaCount+receiverCount,
      simultaneousWirePayloadMaximum:(arenaCount+receiverCount)*arenaBytes,
      offsetElements,offsetPayloadBytes:offsetPayload,
      transientAndJSConversionOverlap:'CONSERVATIVE_NOT_MEASURED',
      historicalChunkRetentionMaximum:null,comparatorCacheMaximum:null},
    perExtensionImage:{readerWorkspaces:workspaceCount,readerDefinitionsPerCombinedImage:combinedDefinitions,fixedRowPayloadBytes:rowBytes,
      imageScope:'Reviewed Reader translation unit or Combined including it once; not a claim about arbitrary unreviewed build products',
      readerStructureOtherBytes:null,claim:'atomic competing claim returns SQLITE_BUSY before workspace initialization/use, not before static storage exists',
      loadedImageCount:null,globalRowPayloadMaximum:null},
    transport:{headerPayloadBytes:transportHeader,receiverPayloadMaximum:arenaBytes,
      receiverCountPerFrame:receiverCount,crossActorSimultaneousMaximum:null,
      path:'A29 -> A28 source transform -> acquirePrivateRowWire28 -> captured; writes header and borrowed wire in chunks; A24FrameReceiver allocates its own receiver',
      wireReturn:'returns subarray retaining full source arena; discarded observation may remain resident until unknown GC',
      ipcKernelAndStreamPayloadMaximum:null,processSupervisorOtherBuffersMaximum:null},
    unknown:{globalActorCount:null,globalImageCount:null,globalInvocationCount:null,readerStructureOverhead:null,
      allocatorMetadata:null,V8Retention:null,SQLiteInternal:null,kernelAndIPC:null,comparatorCaches:null},
    nativePolicy:{sourceHash:pins['sourcePolicyA40.node.h'],
      role:'Existing Worker/CatalogArena/RowDecoding/ExternalBuffers terms remain authoritative; this submodel grants no R39 evidence'},
    supervisorBuffers:supervisorBuffers34(sources,pins),
    processWorker:processWorker34(sources),
    accountingComplete:false,maximumEngineBytes:null,applicationAdmission:'CLOSED',
    nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
  } as const);
}

/** One additive source-accounting slice, not a process/actor memory bound.
 * The caller has already checked all source hashes. Never imports/executes A24. */
function supervisorBuffers34(sources:CatalogPayloadSources34,pins:Readonly<Record<string,string>>){
  const file='inspectionSupervisorA24.node.ts',text=sources[file],
    sourceHash=pins[file];
  const allocation=(symbol:string,expression:string,scope:string)=>({
    sourceFile:file,sourceHash,sourceSymbol:symbol,expression,payloadBytes:integer(expression),
    maximumInstancesInScope:1,scope,allocatorOverheadBytes:null,physicalReleaseProved:false,
  });
  const destinations=['stdout','stderr','control'].map(symbol=>allocation(symbol,
    capture(text,'\\b'+symbol+'=Buffer\\.alloc\\(([^)]+)\\)'),'PER_SUPERVISOR_INVOCATION_KNOWN'));
  const digestStart=text.indexOf('function digest(fd:number){'),
    artifactStart=text.indexOf('function artifact(a:Artifact){'),
    runStart=text.indexOf('export async function runA24SupervisedFixture(');
  insist(digestStart>=0&&artifactStart>digestStart&&runStart>artifactStart,'SUPERVISOR_FUNCTIONS');
  const digestBody=text.slice(digestStart,artifactStart),invocation=text.slice(runStart),
    scratch=allocation('digest(fd).b',capture(digestBody,'Buffer\\.alloc\\(([^)]+)\\)'),'PER_ACTIVE_DIGEST_KNOWN');
  insist([...digestBody.matchAll(/Buffer\.alloc\(/g)].length===1&&
    digestBody.includes('readSync(fd,b,0,b.length,at)')&&digestBody.includes('h.update(b.subarray(0,n));at+=n;'),
    'SUPERVISOR_REUSABLE_DIGEST');
  insist(!digestBody.includes('await ')&&!digestBody.includes('digest(fd);'),'SUPERVISOR_SYNCHRONOUS_DIGEST');
  const spawnSites=[...invocation.matchAll(/\bspawn\(/g)].length;
  insist(spawnSites===1,'SUPERVISOR_SPAWN_SITES');
  const destinationStart=invocation.indexOf('const stdout=Buffer.alloc('),
    waitStart=invocation.indexOf('const status=await new Promise<'),
    auditStart=invocation.indexOf('const audit=Object.freeze('),
    postVerify=invocation.indexOf('verifyInputs(config.manifest);',auditStart),
    artifactLoop=invocation.indexOf('for(const item of Object.values(m)){const fd=artifact(item);closeSync(fd);}'),
    returnStart=invocation.indexOf('settled.add(result);return result;');
  insist(destinationStart>=0&&waitStart>destinationStart&&auditStart>waitStart&&
    postVerify>auditStart&&artifactLoop>postVerify&&returnStart>artifactLoop,'SUPERVISOR_POST_VERIFY_LIFETIME');
  const guard="if(chunk.length>target.length-used){overflow=true;child.kill('SIGTERM');return used;}",
    write='target.set(chunk,used);return used+chunk.length;';
  insist(invocation.includes(guard+write),'SUPERVISOR_APPEND_GUARD');
  for(const [symbol,used]of [['stdout','a'],['stderr','b'],['control','c']]){
    insist(invocation.includes(used+'=append('+symbol+','+used+',v);'),'SUPERVISOR_APPEND_ROUTE:'+symbol);
  }
  insist(/insist\(!overflow&&[\s\S]*?'A24_GUARDIAN_CLEANUP_UNPROVED'\)/.test(invocation),
    'SUPERVISOR_OVERFLOW_REFUSAL');
  const artifactBody=text.slice(artifactStart,text.indexOf('function verifyInputs(')),
    artifactCeilingExpression=capture(artifactBody,'s\\.size<=([0-9]+)n'),
    artifactCeiling=integer(artifactCeilingExpression),
    faultCondition=invocation.indexOf("['artifact-mutation','artifact-replacement'].includes(config.fault??'')"),
    faultRead=invocation.indexOf('const original=readFileSync(bundle);'),
    faultBranch=invocation.indexOf("if(config.fault==='artifact-mutation'){");
  insist(artifactBody.includes("s.isFile()&&s.size===BigInt(a.bytes)")&&
    artifactBody.includes("digest(fd)===a.sha256,'A24_ARTIFACT_IDENTITY'"),'SUPERVISOR_ARTIFACT_BOUND');
  insist(faultCondition>=0&&faultRead>faultCondition&&faultBranch>faultRead&&
    invocation.includes("insist(!restoreArtifact,'A24_FAULT_ONCE')"),'SUPERVISOR_CONDITIONAL_FAULT');
  const fixedPayload=destinations.reduce((n,t)=>n+t.payloadBytes,0);
  insist(Number.isSafeInteger(fixedPayload+scratch.payloadBytes),'SUPERVISOR_SUM');
  return {
    sourceFile:file,sourceHash,
    launcherRole:'Fixture-only dedicated supervisor launcher; not a normal production-admission budget',
    classification:['PER_SUPERVISOR_INVOCATION_KNOWN','CONDITIONAL_FAULT_FIXTURE',
      'GLOBAL_MAXIMUM_UNKNOWN','ALLOCATOR_OVERHEAD_UNKNOWN','RUNTIME_RETENTION_UNKNOWN'],
    destinations,fixedDestinationPayloadBytes:fixedPayload,
    sequentialDigestScratch:{...scratch,maximumActiveCallsPerInvocation:1,totalCallCountPerInvocation:null,
      lifetime:'One reusable buffer per synchronous digest call; earlier scratch GC/physical residency unknown',
      previousCallsRetainedPayloadMaximum:null},
    verifiedSimultaneousExplicitBufferPayloadBytes:fixedPayload+scratch.payloadBytes,
    overlapBasis:'CONSERVATIVE_SOURCE_LEXICAL_OVERLAP_NOT_PHYSICALLY_MEASURED',
    lifetimeEvidence:{destinationStart,waitStart,auditStart,postVerify,artifactLoop,returnStart,
      meaning:'Destination buffers captured by handlers share invocation scope with post-execution artifact/digest checks; no intervening explicit release. Optimized liveness/GC and previous scratch residency are unknown.'},
    directChildSpawnSitesPerInvocation:spawnSites,
    spawnScope:'One straight-line direct call site in this launcher; not descendants or global child count',
    append:{guard,write,overflowAction:'Flag overflow, send SIGTERM, return unchanged used count before copying',
      finalRefusal:'!overflow required by A24_GUARDIAN_CLEANUP_UNPROVED before publication',
      incomingChunkAllocationMaximum:null},
    conditionalFaultFixture:{classification:'CONDITIONAL_FAULT_FIXTURE',
      faultModes:['artifact-mutation','artifact-replacement'],sourceSymbol:'control data handler / readFileSync(bundle)',
      sourceFile:file,sourceHash,acceptedArtifactSizeExpression:artifactCeilingExpression+'n',
      acceptedArtifactSizeCeiling:artifactCeiling,readSiteBeforeFaultBranch:true,
      includedInOrdinarySubtotal:false,actualReadAllocationMaximum:null,
      validationToReadSizeStabilityProved:false,
      caveat:'Artifact validation bounds size at validation, not at the later uncapped readFileSync on the retained descriptor. Both fault modes read; no contemporaneous read bound/frozen-size guarantee is established.',
      lifetime:'Mutation restore closure retains original through finally; replacement also reads but does not need original in its restore closure; GC/release unknown',
      otherFaultFixtureOverhead:null,physicalReleaseProved:false},
    unknown:{concurrentSupervisorInvocations:null,globalChildCount:null,streamChunks:null,nodePipeBuffers:null,
      eventEmitterDataBuffers:null,jsonObjects:null,V8StringsAndOverhead:null,spawnMetadata:null,
      nativeAndKernelIPC:null,allocatorOverhead:null,physicalRetentionAndRelease:null,
      pastDigestScratchRetention:null,totalInvocationPayloadMaximum:null,processRSSMaximum:null},
    combinedWithCatalogReaderOrOtherActors:false,crossActorSimultaneousMaximum:null,
    physicalRelease:'NOT_PROVED',accountingComplete:false,maximumEngineBytes:null,
    applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
  } as const;
}

/** Role-separated source facts, never imports the process/protocol/envelope.
 * Legacy twelve-input callers get an explicitly unbound null section. */
function processWorker34(sources:CatalogPayloadSources34){
  const extraKeys=Object.keys(PROCESS_PAYLOAD_SOURCES34) as (keyof typeof PROCESS_PAYLOAD_SOURCES34)[];
  if(extraKeys.every(k=>!(k in sources)))return null;
  for(const file of extraKeys){
    const text=sources[file];
    if(typeof text!=='string')throw Error('A34_CATALOG_SOURCE_INPUT:'+file);
    insist(createHash('sha256').update(text).digest('hex')===PROCESS_PAYLOAD_SOURCES34[file],'STALE_SOURCE_HASH:'+file);
  }
  const processFile='inspectionProcessA24.node.ts',protocolFile='inspectionProtocolA24.node.ts',
    envelopeFile='inspectionEnvelopeA24.node.ts',probeFile='inspectionProbesA24.node.ts',
    p=sources[processFile],q=sources[protocolFile],e=sources[envelopeFile]!,probes=sources[probeFile]!;
  const pins={...CATALOG_PAYLOAD_SOURCES34,...PROCESS_PAYLOAD_SOURCES34};
  const section=(start:string,end:string)=>{
    const a=p.indexOf(start),b=p.indexOf(end,a+start.length);
    insist(a>=0&&b>a,'PROCESS_FUNCTION:'+start);return p.slice(a,b);
  };
  const textBody=section('function boundedText(','function group('),
    groupBody=section('function group(','function proc('),procBody=section('function proc(','function install('),
    installBody=section('function install(','const scalar='),worker=section('async function worker(){','async function supervisor(){'),
    supervisor=section('async function supervisor(){','const role='),
    defaultExpression=capture(textBody,'maximum=([0-9]+)'),
    defaultMaximum=integer(defaultExpression),
    scratchExpression=capture(textBody,'Buffer\\.allocUnsafeSlow\\(([^)]+)\\)');
  const names=capture(groupBody,'const names=\\[([^\\]]+)\\]').match(/'[^']+'/g)??[];
  const callSites=[['group',groupBody],['proc',procBody],['install',installBody]].flatMap(([fn,body])=>
    [...body.matchAll(/\bboundedText\(([^)\n]+)\)/g)].map(m=>{
      const args=m[1].split(','),expression=args[1]??defaultExpression,maximum=integer(expression);
      return {function:fn,pathExpression:args[0],maximumExpression:expression,usesDefault:args.length===1,
        maximum,requestedPayload:integer(scratchExpression.replace(/\bmaximum\b/g,String(maximum)))};
    }));
  insist(callSites.length===[...p.matchAll(/\bboundedText\(/g)].length-1,'PROCESS_TEXT_CALL_INVENTORY');
  const calls=(fn:string)=>callSites.filter(t=>t.function===fn),
    groupCalls=calls('group').length*names.length,
    procCalls=calls('proc').length,
    installCalls=calls('install').length+[...installBody.matchAll(/\bgroup\(/g)].length*groupCalls;
  const attribution=supervisor.slice(supervisor.indexOf('attribution={'),supervisor.indexOf("if(fault==='lost-supervisor')")),
    postProcCalls=[...attribution.matchAll(/\bproc\(/g)].length,
    postGroupCalls=[...attribution.matchAll(/\bgroup\(/g)].length,
    postCalls=postProcCalls*procCalls+postGroupCalls*groupCalls;
  insist([...worker.matchAll(/install\(n,'worker'\)/g)].length===1&&
    [...supervisor.matchAll(/install\(n,'supervisor'\)/g)].length===1,'PROCESS_INSTALL_SCOPES');
  const maxScratch=(fn?:string)=>Math.max(...callSites.filter(t=>!fn||t.function===fn).map(t=>t.requestedPayload));
  const expression=(text:string,pattern:string)=>capture(text,pattern);
  const value=(text:string,pattern:string)=>integer(expression(text,pattern));
  const pageExpression=expression(procBody,'entry=Buffer\\.alloc\\(([^)]+)\\)'),
    kpageExpression=expression(procBody,'b=Buffer\\.alloc\\(([^)]+)\\)'),
    shmExpression=expression(worker,'header=Buffer\\.alloc\\(([^)]+)\\)'),
    prefixExpression=expression(worker,'prefix=Buffer\\.alloc\\(([^)]+)\\)'),
    stderrExpression=expression(supervisor,'stderr=Buffer\\.alloc\\(([^)]+)\\)'),
    readyExpression=expression(supervisor,'readyBytes=Buffer\\.alloc\\(([^)]+)\\)'),
    headerExpression=capture(q,'A24_HEADER_BYTES=([0-9]+)'),
    headerBytes=integer(headerExpression),
    hexMatches=[...q.matchAll(/\^\[a-f0-9\]\{([0-9]+)\}\$/g)];
  insist(hexMatches.length===2&&hexMatches[0][1]===hexMatches[1][1],'PROCESS_HEX_IDENTITIES');
  const hexBytes=integer(hexMatches[0][1])/2;
  insist(Number.isInteger(hexBytes),'PROCESS_HEX_BYTES');
  const limits=capture(e,'A24_SQL_LIMITS=Object\\.freeze\\(\\[([^\\]]+)\\]\\)').split(',').map(integer);
  insist(e.includes('const captureBlobLimit=BigInt(A24_SQL_LIMITS[0]);')&&
    e.includes('independentFieldCeiling<captureBlobLimit?independentFieldCeiling:captureBlobLimit'),'PROCESS_ENVELOPE_MIN');
  // The valid baseline has a single seven-cell metadata row at projection 83.
  // Its two variable metadata fields alone exceed the whole-BLOB limit.
  insist(sources['boundedComparator.node.ts'].includes(
    '[[1,2,V2_METADATA.schema_identity,incarnation,1,1,policy]]'),'PROCESS_METADATA_ROW');
  const metadataClause=capture(e,'else if\\(p===83&&\\(([^)]+)\\)\\)variableMetadata\\+\\+;'),
    metadataFields=[...metadataClause.matchAll(/c===([0-9]+)/g)].length,
    metadataLowerBound=metadataFields*limits[0];
  insist(metadataFields>0&&metadataLowerBound>limits[0],'PROCESS_ENVELOPE_DOMINANCE');
  const captureMaximum=limits[0],evidenceGuard=value(worker,'evidence\\.length<=([0-9]+)'),
    evidenceExpression=capture(worker,'const evidence=(Buffer\\.from\\(json\\(\\{[^\\n]+\\}\\)\\));'),
    evidenceAllocation=worker.indexOf('const evidence=Buffer.from(json('),
    evidenceCheck=worker.indexOf("insist(evidence.length<="),
    preflight=worker.indexOf('SELECT a22_preflight()'),
    lengthCheck=worker.indexOf("insist(length<=A24_U2_ENVELOPE.maximumPayload,"),
    captureCall=worker.indexOf('SELECT a22_capture()'),
    captureCheck=worker.indexOf('insist(BigInt(captured.byteLength)===length');
  insist(preflight>=0&&lengthCheck>preflight&&captureCall>lengthCheck&&captureCheck>captureCall&&
    evidenceAllocation>captureCheck&&evidenceCheck>evidenceAllocation,'PROCESS_CAPTURE_ORDER');
  insist(worker.includes('n.blocking(13);writeSync(13,prefix);writeSync(13,evidence);n.waitByte(0);')&&
    supervisor.indexOf('attribution={')<supervisor.indexOf('input.end(Buffer.from([1]));')&&
    q.includes('const h=Buffer.alloc(A24_HEADER_BYTES)')&&q.includes('#header=Buffer.alloc(A24_HEADER_BYTES)'),
    'PROCESS_HANDSHAKE_HEADERS');
  insist(sources['workerTransformA28.node.mjs'].includes('captured=acquirePrivateRowWire28(db);')&&
    sources['workerTransformA29.node.mjs'].includes("source=source.slice(0,start)+"),'PROCESS_CAPTURE_ALTERNATIVES');
  const term=(file:keyof typeof pins,symbol:string,expr:string,bytes:number|null,role:string,scope:string,
    lifetime:string,overlap:string)=>({sourceFile:file,sourceHash:pins[file],sourceSymbol:symbol,
    expression:expr,payloadBytes:bytes,role,scope,maximumInstancesInScope:1,lifetime,overlap,
    retainedPreviousInstancesMaximum:null,allocatorOverheadBytes:null,physicalReleaseProved:false});
  const terms=[
    term(processFile,'proc pagemap entry','Buffer.alloc('+pageExpression+')',integer(pageExpression),
      'INTERNAL_SUPERVISOR','PER_PROCESS_CALL_KNOWN','one proc call, before returned status text','can coexist with nested kpage buffer'),
    term(processFile,'proc kpagecgroup entry','Buffer.alloc('+kpageExpression+')',integer(kpageExpression),
      'INTERNAL_SUPERVISOR','CONDITIONAL_PER_PROCESS_CALL','conditional PFN branch','outer pagemap entry source scope'),
    term(processFile,'retained A24 SHM header','Buffer.alloc('+shmExpression+')',integer(shmExpression),
      'RETAINED_A24_WORKER','PER_WORKER_INVOCATION_KNOWN','SHM reconstruction block; later backing retention unknown','capture already exists; not the later frame phase'),
    term(processFile,'readiness prefix','Buffer.alloc('+prefixExpression+')',integer(prefixExpression),
      'WORKER','PER_WORKER_INVOCATION_KNOWN','before ready write through frame function scope','frame header may coexist conservatively'),
    term(processFile,'stderr destination','Buffer.alloc('+stderrExpression+')',integer(stderrExpression),
      'INTERNAL_SUPERVISOR','PER_SUPERVISOR_PROCESS_KNOWN','after bootstrap until child close/validation','readyBytes and receiver private header'),
    term(processFile,'readyBytes destination','Buffer.alloc('+readyExpression+')',integer(readyExpression),
      'INTERNAL_SUPERVISOR','PER_SUPERVISOR_PROCESS_KNOWN','readiness accumulation then JSON parse','stderr and receiver private header'),
    term(protocolFile,'a24Header h','Buffer.alloc(A24_HEADER_BYTES)',headerBytes,
      'WORKER','PER_WORKER_INVOCATION_KNOWN','after readiness ack through output','prefix and hex conversions, not an extra Reader arena'),
    term(protocolFile,'A24FrameReceiver.#header','Buffer.alloc(A24_HEADER_BYTES)',headerBytes,
      'INTERNAL_SUPERVISOR','PER_SUPERVISOR_PROCESS_KNOWN','receiver construction through eof','stderr/readyBytes; definition links existing transport.headerPayloadBytes'),
    ...['digest','identity.nonce'].map(symbol=>term(protocolFile,symbol+" hex conversion",
      "Buffer.from("+symbol+",'hex')",hexBytes,'WORKER','PER_PROTOCOL_HEADER_CALL_KNOWN',
      'after validated hex length, before h.set returns','h plus other conversion may remain resident')),
    term(processFile,'Worker evidence',evidenceExpression,null,'WORKER','PER_WORKER_INVOCATION_UNKNOWN',
      'serialization/allocation before guard; ready write follows','capture, returned bootstrap strings and unknown JSON/native probe objects'),
  ];
  const byteArrays=[...p.matchAll(/Buffer\.from\(\[([0-9,]+)\]\)/g)].map(m=>({
    sourceFile:processFile,sourceHash:pins[processFile],expression:m[0],payloadBytes:m[1].split(',').map(integer).length,
    role:m.index!<p.indexOf('async function supervisor(){')?'WORKER_CONDITIONAL_TRAILING':'INTERNAL_SUPERVISOR',
    sourceOffset:m.index,scope:'PER_REVIEWED_CALL_SITE',maximumInstancesInScope:1,
    lifetime:'one readiness write or conditional trailing byte; backing retention unknown',
    overlap:'temporary byte-array conversion while streams may retain writes; not part of fixed-destination subtotal',
    retainedPreviousInstancesMaximum:null,
    allocatorOverheadBytes:null,physicalReleaseProved:false}));
  const processSites=[...p.matchAll(/\bBuffer\.(?:alloc|allocUnsafeSlow|from)\(/g)].length,
    protocolSites=[...q.matchAll(/\bBuffer\.(?:alloc|allocUnsafeSlow|from)\(/g)].length;
  insist(processSites===terms.filter(t=>t.sourceFile===processFile).length+byteArrays.length+1&&
    protocolSites===terms.filter(t=>t.sourceFile===protocolFile).length,'PROCESS_ALLOCATION_INVENTORY');
  const boundObservation=sources['boundedObservation.node.ts'],
    magicExpression=capture(boundObservation,"Buffer\\.from\\('([^']*\\\\0)'\\)"),
    magicBytes=Buffer.byteLength(magicExpression.replace(/\\0/g,'\0'),'utf8');
  terms.push(term('boundedObservation.node.ts','receiver validation magic',"Buffer.from('"+magicExpression+"')",
    magicBytes,'INTERNAL_SUPERVISOR','PER_RECEIVER_VALIDATION_CALL_KNOWN',
    'receiver eof/#scan validation; temporary conversion retained by runtime for unknown duration',
    'receiver private header, destination buffers and private payload may coexist; payload itself is only linked'));
  const fixedInternal=integer(stderrExpression)+integer(readyExpression)+headerBytes,
    prefixBytes=integer(prefixExpression);
  return {
    bindings:Object.entries(pins).map(([file,sha256])=>({file,sha256})),
    classification:['PER_WORKER_INVOCATION_KNOWN','PER_PROCESS_CALL_KNOWN','PER_SUPERVISOR_PROCESS_KNOWN',
      'CROSS_PROCESS_MAXIMUM_UNKNOWN','ALLOCATOR_OVERHEAD_UNKNOWN','RUNTIME_RETENTION_UNKNOWN'],
    allocationInventory:{processSites,protocolSites,allReviewedDirectSitesAccounted:true},
    textScratch:{sourceFile:processFile,sourceHash:pins[processFile],scope:'PER_PROCESS_CALL_KNOWN',
      expression:scratchExpression,defaultExpression,defaultMaximum,callSites,groupNames:names,
      maximumActivePayload:maxScratch(),maximumActiveCalls:1,allocationBeforeReadGuard:true,
      return:'Buffer.subarray converted to text; string size/representation and earlier backing retention remain unknown',
      callCounts:{group:groupCalls,proc:procCalls,install:installCalls,workerInstall:installCalls,
        supervisorInstall:installCalls,postReadinessProcInvocations:postProcCalls,
        postReadinessGroupInvocations:postGroupCalls,postReadinessTextCalls:postCalls,
        supervisorReviewedPath:installCalls+postCalls},
      roles:{worker:{maximumActivePayload:maxScratch('install'),calls:installCalls},
        supervisor:{maximumActivePayload:maxScratch(),calls:installCalls+postCalls},
        postReadinessAllocationRole:'INTERNAL_SUPERVISOR even for proc(child.pid)'},
      physicalRetentionMaximum:null,V8StringsMaximum:null},
    terms,byteArrayConversions:byteArrays,
    envelope:{sourceFile:envelopeFile,sourceHash:pins[envelopeFile],limits,
      maximumPayload:captureMaximum,expression:'min(independentFieldCeiling, BigInt(A24_SQL_LIMITS[0]))',
      metadataFieldCount:metadataFields,metadataContributionLowerBound:metadataLowerBound,
      derivation:'On successful envelope construction, the single metadata row supplies two variable fields; their contribution exceeds captureBlobLimit, so min equals the whole-result limit. No fixture encoder is executed.'},
    capture:{retainedA24:{sourceFile:processFile,sourceHash:pins[processFile],role:'RETAINED_A24_WORKER',
        scope:'PER_WORKER_INVOCATION_UNKNOWN',maximumInstancesInScope:1,
        preflightExpression:"scalar(db,'SELECT a22_preflight() AS n')!.n as Uint8Array",
        captureExpression:"scalar(db,'SELECT a22_capture() AS n')!.n as Uint8Array",
        preflightResultAllocationMaximum:null,preflightReadMinimumBytes:8,
        lengthGuardBeforeCapture:true,capturedLengthCheckAfterAllocation:true,
        validatedPayloadMaximum:captureMaximum,nativeAndBindingBackingMaximum:null,
        ordering:{preflight,lengthCheck,captureCall,captureCheck},
        lifetime:'preflight and captured scalar values during DB transaction; capture retained for evidence/output after close',
        overlap:'preflight result, captured value and SHM validation can overlap conservatively; native/binding costs unknown',
        physicalReleaseProved:false},
      integratedA28A29:{identityReference:'catalogReaderPayload.perInvocation.arenaPayloadBytes',
        countedAgain:false,alternativeToRetainedA24:true,preflightAndWholeBlobRouteRemoved:true,
        ordinarySHMHeaderRemovedInA29:true,physicalRetentionMaximum:null}},
    evidence:{allocationExpression:evidenceExpression,allocationOffset:evidenceAllocation,
      guardOffset:evidenceCheck,acceptedWireLengthMaximum:evidenceGuard,
      requestedAllocationMaximum:null,serializedJSONMaximum:null,
      classification:'POST_ALLOCATION_VALIDATION_NOT_ALLOCATION_ADMISSION'},
    roleSubtotals:{worker:{selectedHeaderPhasePayloadBytes:prefixBytes+headerBytes+hexBytes+hexBytes,
        scope:'prefix + sender header + both hex conversions; conservative source overlap only',
        bootstrapScratchMaximum:maxScratch('install'),notSummedWithBootstrap:true,totalInvocationMaximum:null},
      internalSupervisor:{fixedDestinationsAndPrivateHeaderBytes:fixedInternal,
        fixedPlusPostReadinessActiveScratchBytes:fixedInternal+maxScratch(),
        postReadinessProcPagePairBytes:integer(pageExpression)+integer(kpageExpression),
        receiverValidationMagicBytes:magicBytes,fixedPlusValidationMagicBytes:fixedInternal+magicBytes,
        scope:'separate attribution and eof-validation phases, not one grand total',totalInvocationMaximum:null},
      externalLauncher:{identityReference:'catalogReaderPayload.supervisorBuffers',countedAgain:false},
      crossProcess:{simultaneousMaximum:null,globalActorCount:null}},
    deduplication:{senderAndPrivateReceiverHeadersAreDistinct:true,
      headerDefinitionReference:'catalogReaderPayload.transport.headerPayloadBytes',
      transportReceiver:{identityReference:'catalogReaderPayload.transport.receiverPayloadMaximum',
        sameAllocationAs:'INTERNAL_SUPERVISOR A24FrameReceiver.#sink',countedAgain:false,
        notSameAsWorkerLocalReceiver:true},
      readerArena:{identityReference:'catalogReaderPayload.perInvocation.arenaPayloadBytes',countedAgain:false}},
    transport:{newFullPayloadCopies:0,borrowedCapturedWire:true,writeChunkMaximum:value(worker,'Math\\.min\\(([0-9]+),captured\\.byteLength-at\\)'),
      readinessAckAfterAttribution:true,workerWaitBeforeFrame:true,streamChunkAllocationMaximum:null,
      meaning:'Source gates the frame write after attribution ack; past scratch residency is unknown. No cross-process sum.'},
    conditionalProbes:{executed:false,totalPayloadMaximum:null,
      sites:[...probes.matchAll(/\bBuffer\.(?:alloc|allocUnsafeSlow|from)\(/g)].map(m=>{
        const tail=probes.slice(m.index),literal=tail.match(/^Buffer\.(?:alloc|from)\((?:\[(\d+)\]|(\d+))\)/);
        const known=tail.startsWith('Buffer.alloc(Number(A24_U2_ENVELOPE.maximumPayload))')||
          tail.startsWith('Buffer.from(bytes)')||tail.startsWith('Buffer.from(native)')?captureMaximum:
          tail.startsWith('Buffer.from(header)')?headerBytes:literal?(literal[1]!==undefined?1:integer(literal[2])):null;
        return {sourceFile:probeFile,sourceHash:pins[probeFile],sourceOffset:m.index,
          sourceStatement:probes.slice(m.index,probes.indexOf('\n',m.index)),maximumPayload:known,
          scope:'CONDITIONAL_REVIEWED_WORKER_PROBES',maximumInstances:null,
          derivation:'Recognized literal, envelope size, reviewed captured clone or protocol header; variable cell allocations remain unknown',
          allocatorOverheadBytes:null,physicalReleaseProved:false};
      }),
      meaning:'fault=probes invokes fixture parity/protocol/nativeCap/parser graphs, conversions, copies and temporary SQL/FS. Source inspected only; no unconditional budget inferred.'},
    moduleInitialization:{envelopeFixtureDerivationMaximum:null,
      meaning:'Envelope derive() encodes/owns a synthetic fixture at module initialization; bootstrap allocations and comparator caches are not covered by the selected invocation payload sums.'},
    unknown:{globalActors:null,concurrentInvocations:null,streamChunks:null,nodePipeBuffers:null,
      V8Strings:null,JSONObjectOverhead:null,SQLiteInternal:null,nativeAndKernelIPC:null,
      allocatorOverhead:null,physicalRetentionAndRelease:null,wholeProcessMaximum:null,crossProcessMaximum:null},
    physicalRelease:'NOT_PROVED',accountingComplete:false,maximumEngineBytes:null,
    applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
  } as const;
}
