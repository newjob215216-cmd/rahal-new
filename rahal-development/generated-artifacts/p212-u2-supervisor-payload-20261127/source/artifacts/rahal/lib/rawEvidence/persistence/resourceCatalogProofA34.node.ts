/** Offline source-bound submodel of resourceProof34, never an admission token.
 * No filesystem, SQLite, loader, actor or allocation/GC experiment is run. */
import {createHash} from 'node:crypto';
import {freezeData} from '../serialization.ts';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';

export const CATALOG_PAYLOAD_SOURCES34=Object.freeze({
  'catalogReaderA28.node.c':'a32214695b64f95bdaf87a938e093e87b9073871bb33b82c25f2d391f5367273',
  'catalogCombinedA28.node.c':'7165330745c61c1763d1c8daf0bf2e63f5ec7d285c492e7cd06f36cfc587a6e3',
  'catalogAcquireA28.node.ts':'14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6',
  'boundedObservation.node.ts':'c6bf1e2c40177b7a8a77b96a226436f432b853c1f7876608f299fa4ee343e1f2',
  'inspectionLimitsA33.node.ts':'9b642b7bd8fc589a9dc61712a04057f4a0aa8f730fabc90f0897190606e3e506',
  'sourcePolicyA40.node.h':'c03f27fc75473c7c42364977386393207648ff2314edd2b863e59c437a92bc6e',
  'workerTransformA29.node.mjs':'0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8',
  'workerTransformA28.node.mjs':'66d91e7d4d502a6f7b5d0fab460acaed003e608f101d28502fe8dd5a23b48486',
  'inspectionProcessA24.node.ts':'09f143aae3775bd2cf0dd3111ea67d26bb9406b70adfcc6a89af0ec88ebfba95',
  'inspectionProtocolA24.node.ts':'f83fe09d2233d964f95f9110ae92f92526e0dec9e21c1192ad17d0df0a4118f8',
  'inspectionSupervisorA24.node.ts':'3b7e3f8a5b6c10fd08fafc20bffd02c591771cfa8fc37c7be1ceb25cf52b97d2',
  'boundedComparator.node.ts':'0fb12a506e6c5f060180a9bd6e3f6150188c3abee7e5e3ae7077570fa079a554',
} as const);
export type CatalogPayloadSources34=Readonly<Record<keyof typeof CATALOG_PAYLOAD_SOURCES34,string>>;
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

export function catalogReaderPayloadProof34(sources:CatalogPayloadSources34){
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
  const bindings=Object.entries(CATALOG_PAYLOAD_SOURCES34).map(([file,expected])=>{
    const text=sources[file as keyof CatalogPayloadSources34];insist(typeof text==='string','SOURCE_INPUT:'+file);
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
  insist(/if\(atomic_flag_test_and_set_explicit\(&reader_claim405,memory_order_acquire\)\)\s*return SQLITE_BUSY;\s*Reader \*s=&reader_arena405;/.test(c),'COMPETING_CLAIM');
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
  const term=(file:keyof CatalogPayloadSources34,symbol:string,limitExpression:string,payloadBytes:number,
    maximumInstances:number,scope:string,start:string,end:string,overlap:string,releaseEvidence:string)=>({
    sourceSymbol:symbol,sourceFile:file,sourceHash:CATALOG_PAYLOAD_SOURCES34[file],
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
    nativePolicy:{sourceHash:CATALOG_PAYLOAD_SOURCES34['sourcePolicyA40.node.h'],
      role:'Existing Worker/CatalogArena/RowDecoding/ExternalBuffers terms remain authoritative; this submodel grants no R39 evidence'},
    supervisorBuffers:supervisorBuffers34(sources),
    accountingComplete:false,maximumEngineBytes:null,applicationAdmission:'CLOSED',
    nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
  } as const);
}

/** One additive source-accounting slice, not a process/actor memory bound.
 * The caller has already checked all source hashes. Never imports/executes A24. */
function supervisorBuffers34(sources:CatalogPayloadSources34){
  const file='inspectionSupervisorA24.node.ts',text=sources[file],
    sourceHash=CATALOG_PAYLOAD_SOURCES34[file];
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
