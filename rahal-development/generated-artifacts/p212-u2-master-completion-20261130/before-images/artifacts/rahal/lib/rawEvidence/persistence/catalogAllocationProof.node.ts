/** Exact-source semantic accounting, not an admission issuer.
 * Reads supplied source TEXT only. Never imports producers or opens SQLite.
 * Per-call payload facts do not prove allocator, retention or actor maxima. */
import {createHash} from 'node:crypto';
import {freezeData} from '../serialization.ts';
import {CATALOG_BOUNDS28} from './inspectionLimitsA33.node.ts';

export const CATALOG_ALLOCATION_BINDINGS = Object.freeze({
  'nativeResourceContract.node.h':'79cea7fb167e8af3dbaddc175a5cb535bafc04643f789276c9853c4d71aae015',
  'guardianTerminalContract.node.h':'2cb0fb95f31f90d9b8a0f74b848d494c3a9d9e74b8d4bef54c4cda6d91dbbca0',
  // Actual connected native/owned dependencies; retained semantic sites unchanged.
  'resourceCatalogProofA34.node.ts':'e0d91291e840620c108fc65fa43628483d247ae4c648c7a7cb98c86e387095b7',
  'trustedCoreSupplier.node.h':'14d6e48511a2aef65eb7211c83f1fa4b91141208fd97ed41a879cde53d4a9687',
  'nativeResourceBoundary.node.h':'a35407e59434936fd582460616e593ed17afdacc7eea8a79365e47847928a27e',
  'guardianTerminalBoundary.node.h':'a55ee255339282ec2607064d25faecc1ed0bd514eb255a30cb83c2939430c15c',
  'ownedReadStatement.node.ts':'b861684651eb659c5c01648a3fe5bba31ac3da0103a9f9fbb09f76d53c6262f9',
  'ownedStatementLifecycle.node.ts':'4af23c63a8aefd48dac7337317ccd9fbc0eeadc747e52bee7ea73a4b044a6ab5',
  'productionBackupA426.node.h':'b24eaa4cebe53ddea1117098d9d70ac0db223701d98d6256b3df481cc2e89916',
  'catalogReaderA28.node.c':'579f3fb984d9d274c303e0ec95b290f5cc86c7717114d58a7fae7fcd264727a1',
  'catalogAcquireA28.node.ts':'14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6',
  'boundedObservation.node.ts':'867c1e70b476c00883a38a34a3849d3c67242079da8f32bf1f579b20130a1f55',
  'catalogBinary.node.ts':'db719cb546490e9fa160a7d0f9f215f03c9312d3e8735155670d0496f169fa7f',
  'inspectionMemory.node.ts':'087b3592568bc94bcfc41f3fc1dea83a6255735ac22a2a188b82d0ad6606cba3',
  'boundedComparator.node.ts':'422d9adf6595625cc58cca02151f2ad7c447cb73ffd5304f79bf27fc178fd8a3',
  'inspectionLimitsA33.node.ts':'9b642b7bd8fc589a9dc61712a04057f4a0aa8f730fabc90f0897190606e3e506',
  'workerTransformA28.node.mjs':'66d91e7d4d502a6f7b5d0fab460acaed003e608f101d28502fe8dd5a23b48486',
  'workerTransformA29.node.mjs':'0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8',
  'inspectionAdmissionA29.node.ts':'e49af79cda3fdc90753d985b62630418b208353186288c8420ab353aeaee6c1d',
  'privateConnectionA29.node.ts':'5af8adb20a009494c43a741b781469f950702ea20a776e5b28643dead87da0e7',
  'productionInspectionSession.node.ts':'3dc21837d901377fad2f5e8fc94216a3d258af80fc349c2be241f2c3b9a6544c',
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
    const structuralGate=anchor('catalogBinary.node.ts','constructA22Observation',
      'requireA22MemoryAdmission(memoryBudget);');
    const decoder=anchor('catalogBinary.node.ts','decodeAdmitted',
      "const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});");
    const decodedString=anchor('catalogBinary.node.ts','decodeAdmitted / string',
      'cell=decoder.decode(binary.subarray(offset,offset+length));');
    const decodedRow=anchor('catalogBinary.node.ts','decodeAdmitted / row',
      'const value: Record<string,string|number|null>={};');
    const cellLimit=anchor('catalogBinary.node.ts','decodeAdmitted / cell limit',
      "insist(length<=CATALOG_BOUNDS28.cellBytes,'A22_CELL_BYTE_LIMIT');");
    const rowLimit=anchor('catalogBinary.node.ts','decodeAdmitted / row limit',
      "insist(offset+length-rowStart<=CATALOG_BOUNDS28.rowBytes,'A22_ROW_BYTE_LIMIT');");
    const totalRows=anchor('catalogBinary.node.ts','decodeAdmitted / row count',
      "insist(rows<=CATALOG_BOUNDS28.rows-totalRows,'A22_ROWS_LIMIT');");
    const offsets=anchor('boundedObservation.node.ts','#scan',
      'const offsets=new Uint32Array(87);');
    const cellView=anchor('boundedObservation.node.ts','cell',
      'return new BinaryCell(s.bytes,at+5,s.view.getUint32(at+1),s.bytes[at]);');
    const retained=[
      {id:'CatalogArena',source:anchor('catalogAcquireA28.node.ts','nativeWire28',
        'nativeWire28.set(observation,bytes)'),owner:'nativeWire28 weak key -> wire view -> full arena backing'},
      {id:'PrivateReceiver',source:anchor('boundedObservation.node.ts','#own',
        'owned.set(result,{bytes,view,offsets,digest})'),owner:'owned weak key -> State.bytes/view/offsets'},
      {id:'BinaryCellView',source:anchor('boundedObservation.node.ts','BinaryCell.constructor',
        'this.#bytes=bytes;'),owner:'Escaped BinaryCell retains the entire receiver Buffer independently of observation'},
      {id:'DecodedCellString',source:anchor('catalogBinary.node.ts','decodeAdmitted / retain string',
        'value[keys[col]]=cell;'),owner:'Row property retains decoded string'},
      {id:'DecodedRowContainer',source:anchor('catalogBinary.node.ts','decodeAdmitted / retain row',
        '(target as Record<string,string|number|null>[]).push(value)'),owner:'Observation arrays retain row containers'},
    ];
    const receiveStart=sources['boundedObservation.node.ts'].indexOf('static receive(');
    const receiveBody=sources['boundedObservation.node.ts'].slice(receiveStart,
      sources['boundedObservation.node.ts'].indexOf('static receiver(',receiveStart));
    check(receiveStart>=0&&receiveBody.includes("typeof digest==='string'")&&
      receiveBody.indexOf("'A23_BINARY_BUDGET'")>=0&&
      receiveBody.indexOf("'A23_BINARY_BUDGET'")<receiveBody.indexOf('Buffer.allocUnsafeSlow('),
      'RECEIVE_PRE_EFFECT_GUARD');
    check(structuralGate.offset<decoder.offset&&totalRows.offset<decodedRow.offset&&
      cellLimit.offset<decodedString.offset&&rowLimit.offset<decodedString.offset,'DECODE_PRE_EFFECT_GUARD');
    const scanner=sources['boundedObservation.node.ts'];
    check(scanner.indexOf("'A23_BINARY_HEADER'")<offsets.offset,'OFFSETS_PRE_EFFECT_GUARD');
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
      structuralGate,
    ];
    const row=CATALOG_BOUNDS28.rowBytes,wire=CATALOG_BOUNDS28.bodyBytes+32;
    const site=(id:string,source:typeof producer,actor:string,payload:number|null,
      count:number|null,scope:string,start:string,end:string,guard:string,missing:string)=>({
      id,source,actor,maximumPayloadBytes:payload,maximumInstancesInScope:count,scope,
      globalMaximumInstances:null,allocatorAlignmentAndMetadataBytes:null,
      lifetime:{start,end,retainedThroughTeardown:true,physicalReleaseProved:false},
      producer:{actor,symbol:source.symbol,path:source.path,sha256:source.sha256},
      allocationBytesIncludingMetadata:null,
      requiredReservation:'Whole-engine A22 and exact native R39 reservation; no source proof issues a credential',
      cleanupRetainers:{known:retained.filter(r=>r.id===id||
        (id==='ObservationOffsets'&&r.id==='PrivateReceiver')),complete:false},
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
      site('ObservationOffsets',offsets,'WORKER_OR_SUPERVISOR',87*4,1,'PER_VALIDATED_FRAME',
        'After digest and complete frame-header validation',
        'State.offsets, observation and any retained scan result reclaimed; GC timing UNKNOWN',
        'Exact header and source row ceiling precede retained typed-table allocation',
        'ArrayBuffer/typed-array object headers, allocator overhead and global retained observations UNKNOWN'),
      site('BinaryCellView',cellView,'WORKER_OR_SUPERVISOR',null,null,'PER_CELL_ACCESS',
        'After branded observation and cursor checks',
        'All escaped BinaryCell wrappers and their private backing references reclaimed',
        'Cursor check bounds access, not repeated calls or retained wrapper allocations',
        'Repeated cell access and escaped wrapper multiplicity UNKNOWN; each can retain full receiver'),
      site('StructuralDecoder',decoder,'WORKER',null,1,'PER_STRUCTURAL_DECODE_INVOCATION',
        'After unconditional A22 admission gate and bounded frame-header inspection',
        'Decoder/native workspace and all exceptional exit retainers reclaimed',
        'Existing requireA22MemoryAdmission remains unconditional; no successful structural admission',
        'TextDecoder object/native workspace, actor count and allocator costs UNKNOWN'),
      site('DecodedRowContainer',decodedRow,'WORKER',null,CATALOG_BOUNDS28.rows,'PER_STRUCTURAL_DECODE_INVOCATION',
        'After cumulative row guard and exact projection shape, before cells',
        'Observation arrays, rows, values and exceptional exit retainers reclaimed',
        'Actual rows<=row ceiling minus prior rows before creating each bounded row sequence',
        'V8 property/array backing, object headers and retained invocations UNKNOWN; count is not allocation bytes'),
      site('DecodedCellString',decodedString,'WORKER',2*CATALOG_BOUNDS28.cellBytes,
        CATALOG_BOUNDS28.rows*8,'PER_STRUCTURAL_DECODE_INVOCATION_LOGICAL_UTF16',
        'After remaining-wire, cell and row byte checks; projection width<=8 and cumulative rows enforced',
        'All row properties/observation arrays and decoder/conversion retainers reclaimed',
        'Cell/row bytes are checked before decoder.decode; two bytes per UTF16 unit is logical payload only',
        'V8 string headers/representation, decoder scratch, allocator overhead and retained invocations UNKNOWN'),
    ];
    const overlap=[
      ['CatalogArena','PrivateReceiver','Distinct backing stores during sink.write/end and comparison'],
      ['ReaderRowStatic','SQLiteResultCopy','SQLITE_TRANSIENT explicitly copies while permanent row exists'],
      ['SQLiteResultCopy','ScalarJSChunk','Conservative native/binding overlap; no destruction receipt'],
      ['CatalogArena','ScalarJSChunk','arena.set copies chunk; prior GC reclamation not proved'],
      ['PrivateReceiver','ComparatorWorkspace','Comparator consumes retained branded receiver'],
      ['CatalogArena','ReaderRowStatic','Permanent row image remains through JS cleanup and transport'],
      ['PrivateReceiver','ObservationOffsets','Owned state retains both backing stores'],
      ['PrivateReceiver','BinaryCellView','Escaped wrapper owns a receiver reference after observation loss'],
      ['StructuralDecoder','DecodedCellString','Decoder workspace and retained output may coexist'],
      ['DecodedRowContainer','DecodedCellString','Row property retains output through observation teardown'],
    ].map(([from,to,basis])=>({from,to,basis,exclusivityProved:false}));
    const categoryBlock=sources['inspectionMemory.node.ts'].match(
      /export const A22_UNPROVED_TERMS = Object\.freeze\(\[([\s\S]*?)\]\);/);
    check(categoryBlock,'A22_CATEGORY_SOURCE');
    const unresolved=[...categoryBlock![1].matchAll(/^\s*'([^']*)',\s*$/gm)].map(m=>m[1]);
    check(unresolved.length===6,'A22_CATEGORY_COUNT');
    const categorySites=[
      ['CatalogArena','StructuralDecoder'],['SQLiteColumnBytesConversion','SQLiteColumnText'],
      ['ReaderRowStatic','SQLiteResultCopy'],['ScalarJSChunk','PrivateReceiver'],
      ['DecodedRowContainer','DecodedCellString','ObservationOffsets','BinaryCellView'],
      ['ComparatorWorkspace'],
    ];
    const a22Categories=unresolved.map((requiredTerm,n)=>({
      id:'A22-C'+(n+1),requiredTerm,
      source:anchor('inspectionMemory.node.ts','A22_UNPROVED_TERMS['+n+']',"'"+requiredTerm+"'"),
      reviewedSiteIds:categorySites[n],coverage:'REVIEWED_CATALOG_SLICE_NOT_WHOLE_ENGINE',
      maximumBytes:null,allocatorAndKernelEvidence:'UNAVAILABLE_OR_UNPROVED',admissible:false,
    }));
    return freezeData({
      format:'RAHAL_CATALOG_SEMANTIC_ALLOCATION_V1',bindings,callers,sites,overlap,a22Categories,
      preEffectChecks:{structuralGate,cellLimit,rowLimit,totalRows,receiverDigestBeforeAllocation:true,
        offsetTableAfterHeader:true,wholeEngineAdmissionProved:false},
      cleanup:{source:cleanup,armedBeforeBegin:true,
        statement:'scalar uses withInspectionCleanup and exact statement.close on use success/failure',
        native:'cleanup28 aborts on failure; finalize_statement28 consumes stmt pointer once; destroy resets static image only',
        ownership:'nativeWire28 and owned WeakMaps retain different backing stores; no release inferred from statement close',
        retainers:retained,chargeSurvivesStatementClose:true,chargeSurvivesObservationLossWithEscapedCells:true,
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
