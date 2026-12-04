/** Exact-source semantic accounting, not an admission issuer.
 * Reads supplied source TEXT only. Never imports producers or opens SQLite.
 * Per-call payload facts do not prove allocator, retention or actor maxima. */
import {createHash} from 'node:crypto';
import {freezeData} from '../serialization.ts';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';

export const CATALOG_ALLOCATION_BINDINGS = Object.freeze({
  'catalogReaderA28.node.c':'a32214695b64f95bdaf87a938e093e87b9073871bb33b82c25f2d391f5367273',
  'catalogAcquireA28.node.ts':'14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6',
  'boundedObservation.node.ts':'c6bf1e2c40177b7a8a77b96a226436f432b853c1f7876608f299fa4ee343e1f2',
  'boundedComparator.node.ts':'422d9adf6595625cc58cca02151f2ad7c447cb73ffd5304f79bf27fc178fd8a3',
  'inspectionLimitsA33.node.ts':'9b642b7bd8fc589a9dc61712a04057f4a0aa8f730fabc90f0897190606e3e506',
  'workerTransformA28.node.mjs':'66d91e7d4d502a6f7b5d0fab460acaed003e608f101d28502fe8dd5a23b48486',
  'workerTransformA29.node.mjs':'0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8',
  'inspectionAdmissionA29.node.ts':'e49af79cda3fdc90753d985b62630418b208353186288c8420ab353aeaee6c1d',
  'privateConnectionA29.node.ts':'d0811ba3d4b9335c0752f41e068a2f92bbe23ac68f96b5f980301ee81b21edba',
  'productionInspectionSession.node.ts':'a147e191c26489769d49a0948b0658d4f6da42462c8b6ff3f597f5ee1ba97bf6',
  'inspectionCleanup.node.ts':'985033bfbe4e00828c6a44e36726af3b5813935023c1b0c97c281697576ba83f',
} as const);
type File = keyof typeof CATALOG_ALLOCATION_BINDINGS;
export type CatalogAllocationSources = Readonly<Record<File,string>>;
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const sha=(text:string)=>createHash('sha256').update(text,'utf8').digest('hex');
const check=(value:unknown,reason:string):void=>{
  if(!value)throw Error('CATALOG_ALLOCATION_'+reason);
};

export function catalogAllocationProof(sources:CatalogAllocationSources) {
  // Reject accessors before reading supplied values. Neither this function nor
  // a valid result can manufacture a native R39 admission credential.
  check(sources!==null&&typeof sources==='object'&&
    [Object.prototype,null].includes(Object.getPrototypeOf(sources)),'SOURCE_RECORD');
  const bindings=Object.entries(CATALOG_ALLOCATION_BINDINGS).map(([name,expected])=>{
    const descriptor=Object.getOwnPropertyDescriptor(sources,name);
    check(descriptor&&'value' in descriptor&&typeof descriptor.value==='string','SOURCE_INPUT:'+name);
    const actual=sha(descriptor!.value);
    check(actual===expected,'STALE_SOURCE:'+name);
    return {path:prefix+name,sha256:actual};
  });
  const anchor=(file:File,symbol:string,text:string)=>{
    const source=sources[file],offset=source.indexOf(text);
    check(offset>=0&&source.indexOf(text,offset+1)<0,'SOURCE_SHAPE:'+file+':'+symbol);
    return {path:prefix+file,symbol,sha256:CATALOG_ALLOCATION_BINDINGS[file],
      line:source.slice(0,offset).split('\n').length,offset,text};
  };
  const producer=anchor('catalogAcquireA28.node.ts','acquirePrivateRowBody28',
    'const arena=Buffer.allocUnsafeSlow(CATALOG_BOUNDS28.bodyBytes+32)');
  const reader=anchor('catalogReaderA28.node.c','reader_arena405','static Reader reader_arena405;');
  const send=anchor('catalogReaderA28.node.c','send_row28',
    'sqlite3_result_blob(c,s->row,(int)length,SQLITE_TRANSIENT);');
  const columnBytes=anchor('catalogReaderA28.node.c','next / column_bytes',
    'int size=sqlite3_column_bytes(s->stmt,(int)col);');
  const columnText=anchor('catalogReaderA28.node.c','next / column_text',
    'text=sqlite3_column_text(s->stmt,(int)col);');
  const rowCheck=anchor('catalogReaderA28.node.c','next / row guard',
    'if(at>ROWMAX-5||n>ROWMAX-at-5)');
  const textCheck=anchor('catalogReaderA28.node.c','next / cell guard',
    'if(size<0||size>CELLMAX)');
  const receiver=anchor('boundedObservation.node.ts','receiver',
    'static receiver(length:number,digest:string,maximum:number){');
  return build();

  function build() {
    const acquire=sources['catalogAcquireA28.node.ts'];
    const cleanup=anchor('catalogAcquireA28.node.ts','acquirePrivateRowBody28 cleanup',
      '},()=>insist(scalar(db,`SELECT a28_catalog_cleanup(${completed?0:1}) AS v`)===1,');
    const guardedEntry=anchor('catalogAcquireA28.node.ts','acquireCompletePhysicalObservation28',
      'requireA22MemoryAdmission(memoryBudget);');
    const factory=anchor('privateConnectionA29.node.ts','prepareProductionStoreInspection29',
      'export async function prepareProductionStoreInspection29');
    const issuer=anchor('productionInspectionSession.node.ts','beginProductionInspectionSession',
      'export function beginProductionInspectionSession');
    const gate='requireWholeInspectionMaterialization29(memoryBudget);';
    const factoryBody=sources['privateConnectionA29.node.ts'].slice(factory.offset);
    check(factoryBody.indexOf(gate)>=0&&factoryBody.indexOf(gate)<
      factoryBody.indexOf('beginProductionInspectionSession(root,waitMs,memoryBudget)'),
      'FACTORY_PRE_EFFECT_GATE');
    check(sources['productionInspectionSession.node.ts'].slice(issuer.offset).includes(gate),
      'ISSUER_PRE_EFFECT_GATE');
    check(columnBytes.offset<textCheck.offset&&textCheck.offset<rowCheck.offset&&
      rowCheck.offset<columnText.offset,'NATIVE_CHECK_ORDER');
    const bodyStart=acquire.indexOf('export function acquirePrivateRowBody28(');
    check(bodyStart>=0&&acquire.indexOf('let completed=false;',bodyStart)<
      acquire.indexOf('return withInspectionCleanup(',bodyStart)&&
      cleanup.offset>producer.offset,'CLEANUP_LIFETIME');
    const callers=[
      anchor('workerTransformA28.node.mjs','rowWorkerSource28','captured=acquirePrivateRowWire28(db);'),
      anchor('catalogAcquireA28.node.ts','acquirePrivateRowWire28','const acquired=acquirePrivateRowBody28(db)'),
      guardedEntry,factory,issuer,
    ];
    const row=CATALOG_BOUNDS28.rowBytes,wire=CATALOG_BOUNDS28.bodyBytes+32;
    const site=(id:string,source:typeof producer,actor:string,payload:number|null,
      count:number|null,scope:string,start:string,end:string,guard:string,missing:string)=>({
      id,source,actor,maximumPayloadBytes:payload,maximumInstancesInScope:count,scope,
      globalMaximumInstances:null,allocatorAlignmentAndMetadataBytes:null,
      lifetime:{start,end,retainedThroughTeardown:true,physicalReleaseProved:false},
      preventivePoint:guard,missingProof:missing,admissible:false,
    });
    const sites=[
      site('CatalogArena',producer,'WORKER',wire,1,'PER_INVOCATION',
        'After profile/begin scalar returns, at allocUnsafeSlow',
        'All WeakMap wire views and caller/transport retainers released, GC timing UNKNOWN',
        'Native profile and begin precede allocation; no local whole-engine admission in private body',
        'No whole-engine gate in exported private body; producer possession is not authority'),
      site('ReaderRowStatic',reader,'WORKER',row,1,'PER_LOADED_EXTENSION_IMAGE',
        'Image load, BEFORE atomic reader claim',
        'Permanent DSO/process destruction; destroy only resets static workspace',
        'Atomic claim prevents concurrent use in one image, NOT the static allocation',
        'Reader sizeof remainder, image count, load-time admission, alignment and residency UNKNOWN'),
      site('SQLiteResultCopy',send,'WORKER',row,1,'PER_SEND_CALL',
        'sqlite3_result_blob SQLITE_TRANSIENT',
        'SQLite value/binding destruction; not scalar statement.close alone',
        'length<=ROWMAX and remaining TOTALMAX before result_blob',
        'SQLite allocator overhead, retained previous results and binding overlap UNKNOWN'),
      site('SQLiteColumnBytesConversion',columnBytes,'WORKER',null,null,'PER_COLUMN_CONVERSION',
        'sqlite3_column_bytes BEFORE size and row checks',
        'SQLite statement/value and conversion-cache destruction',
        'No demonstrated preventive allocation guard before SQLite conversion',
        'CELLMAX rejects returned length after possible engine allocation; NOT pre-effect proof'),
      site('SQLiteColumnText',columnText,'WORKER',null,null,'PER_COLUMN_CONVERSION',
        'sqlite3_column_text after cell/row/body guards',
        'SQLite statement/value conversion-cache destruction',
        'Cell/row/body guard before explicit text/copy, not all SQLite internal effects',
        'Actual SQLite conversion ownership and allocator maxima UNKNOWN'),
      site('ScalarJSChunk',anchor('catalogAcquireA28.node.ts','scalar / chunk',
        "const chunk=scalar(db,'SELECT a28_catalog_next() AS v');"),
        'WORKER',row,null,'PER_ACCEPTED_RESULT',
        'Native-to-JS result returned BEFORE chunk.length check',
        'All previous chunks and statement result retainers reclaimed; GC timing UNKNOWN',
        'Native ROWMAX limits payload; JS check occurs after conversion',
        'Count of simultaneously retained previous chunks and Node Buffer copy costs UNKNOWN'),
      site('PrivateReceiver',receiver,'WORKER',wire,1,'PER_INVOCATION',
        'receiver after source arena subarray created',
        'owned WeakMap, observation and BinaryCell retainers destroyed; GC timing UNKNOWN',
        'receiver length/digest bounds precede allocation, not whole-engine proof',
        'Distinct source and receiver coexist; allocator/V8/GC overhead UNKNOWN'),
      site('ComparatorWorkspace',anchor('boundedComparator.node.ts','compareBoundedV2',
        'const digest=o.digest,bits=new Uint16Array(86),seen=new Uint8Array(64),groups=new Uint8Array(64),seqSeen=new Uint8Array(64);'),
        'WORKER_OR_SUPERVISOR',86*2+64*3,1,'PER_COMPARISON_TYPED_PAYLOAD_ONLY',
        'After assertBoundedObservation',
        'Comparison callbacks, BinaryCell wrappers and result retainers destroyed',
        'Branded observation validation precedes typed buffers; not allocation admission',
        'Static expected cache, BinaryCell/closures/strings/object/header/allocator overhead UNKNOWN'),
    ];
    const overlap=[
      ['CatalogArena','PrivateReceiver','Distinct backing stores during sink.write/end and comparison'],
      ['ReaderRowStatic','SQLiteResultCopy','SQLITE_TRANSIENT explicitly copies while permanent row exists'],
      ['SQLiteResultCopy','ScalarJSChunk','Conservative native/binding overlap; no destruction receipt'],
      ['CatalogArena','ScalarJSChunk','arena.set copies chunk; prior GC reclamation not proved'],
      ['PrivateReceiver','ComparatorWorkspace','Comparator consumes retained branded receiver'],
      ['CatalogArena','ReaderRowStatic','Permanent row image remains through JS cleanup and transport'],
    ].map(([from,to,basis])=>({from,to,basis,exclusivityProved:false}));
    return freezeData({
      format:'RAHAL_CATALOG_SEMANTIC_ALLOCATION_V1',bindings,callers,sites,overlap,
      cleanup:{source:cleanup,armedBeforeBegin:true,
        statement:'scalar uses withInspectionCleanup and exact statement.close on use success/failure',
        native:'cleanup28 aborts on failure; finalize_statement28 consumes stmt pointer once; destroy resets static image only',
        ownership:'nativeWire28 and owned WeakMaps retain different backing stores; no release inferred from statement close',
        terminalReleaseProved:false},
      ledger:{
        worker:{selectedWirePayloadMaximum:2*wire,selectedTypedComparatorPayload:86*2+64*3,
          previousChunksRetainedMaximum:null,totalMaximum:null},
        supervisor:{receiverIsDistinctFromWorker:true,totalMaximum:null},
        crossProcess:{globalActors:null,globalInvocations:null,totalMaximum:null},
        teardown:{coexistsWithAllRetainedSites:true,maximum:null},
        nextFrameCallsPerSuccessfulInvocation:CATALOG_BOUNDS28.rows+CATALOG_BOUNDS28.projections+1,
        countMeaning:'Successful frames plus EOF; not all-path call count, physical retained count or global multiplicity',
      },
      runtime:{node:'26.13.0',sqlite:'3.54.0',observedRuntime:false,
        meaning:'Referenced pinned producer versions; this pure source model does not verify a loaded image'},
      maximumEngineBytes:null,accountingComplete:false,admission:'REFUSED',
      applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
      U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED',
    } as const);
  }
}
