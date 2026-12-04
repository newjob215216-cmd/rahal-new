/** Execute existing real consumer/exporter against current sources, not a fixture. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),O='generated-artifacts/p212-u2-integrated-l1-l6-20261129/';
const previous=path.resolve('generated-artifacts/p212-u2-production-continuation-20261129/export-evidence.mjs');
// Source-only exporter reused in memory. Original helper and outputs untouched.
let text=fs.readFileSync(previous,'utf8');
text=text.replace(/from\s+(['"])(\.\.?\/[^'"]+)\1/g,(_,q,s)=>'from '+q+new URL(s,pathToFileURL(previous)).href+q);
text=text.replace('101 manually reviewed sites; 1087 outside this review.',
 '104 manually reviewed sites; 1084 outside this runtime review.');
process.argv[2]=O+'model/';
await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
const P='artifacts/rahal/lib/rawEvidence/persistence/';
const at=(file,anchor)=>{
 const bytes=fs.readFileSync(P+file),source=bytes.toString(),offset=source.indexOf(anchor);
 if(offset<0)throw Error('MISSING_ACTUAL_SOURCE:'+file+':'+anchor);
 return {path:P+file,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),
  anchor,offset,line:source.slice(0,offset).split('\n').length};
};
const put=(n,x)=>fs.writeFileSync(O+n,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const holderGraph={
 kind:'SOURCE_TRANSITIONS_NOT_KERNEL_ACCEPTANCE',
 caller:at('guardianSharedA420.node.h','static int r420_shared_service'),
 sharedBacking:at('guardianSharedA420.node.h','static int r420_shared_identity'),
 allHolderTraversal:at('guardianSharedA420.node.h','static int r421_shared_graph'),
 namespaceMainParent:at('guardianSharedA420.node.h','static int r421_shared_parent'),
 actorDeath:at('guardianServiceA415.node.h','static int r417_service_maintenance'),
 transfer:at('guardianSharedA420.node.h','*right=b->fd;'),
 maps:'OFFERED -> CONFIRMED -> UNMAPPING -> TERMINAL; uncertain -> QUARANTINED',
 edges:['Guardian backing FD -> offered typed rights','session + connection + OFD-generation -> MAIN reservation',
  'SHM reservation/generation -> MAIN epoch/namespace','pending offer -> page bitmap and lock ownership',
  'unmap acknowledgement -> local SHM close -> metadata retirement, not provider release',
  'owner death -> exact pidfd reap -> retained/quarantined obligations'],
 refused:['malformed empty-state holder','duplicate session connection','wrong parent identity',
  'unbound/poisoned/dead session','active SHM with closed MAIN FD','page beyond visibility',
  'conflicting/out-of-range locks','terminal record with mapping/pending locks','bad backing capacity/FD state'],
 remainingLocal:'Reconcile all external aliases, inherited FD/OFDs, Loader/Worker/Broker coverage and exact post-death recovery',
 kernelBackingIdentity:'UNPROVED; current device mismatch/COW refusal retained',allHolderClosure:false};
put('l4-shm-all-holder-graph.json',holderGraph);
const inspector={
 kind:'TRUSTED_PRODUCTION_SOURCE_COMPOSITION_NOT_SESSION_RECEIPT',
 entry:at('productionInspectionSession.node.ts','export function beginProductionInspectionSession'),
 authenticatedLease:at('inspectionLeaseA27.node.c','static napi_value production_acquire_r4'),
 correlatedGuardian:at('inspectionLeaseA27.node.c','static napi_value production_preflight_r4'),
 consumedTransition:at('productionInspectionSession.node.ts',"state.phase='PREFLIGHT_RUNNING'"),
 sameEngineReader:at('catalogReaderA28.node.c','int sqlite3_catalogreader28_init'),
 actualAuthorizer:at('catalogReaderA28.node.c','sqlite3_set_authorizer(db,inspector_authorizer421,s)'),
 readSurface:at('catalogReaderA28.node.c','static int inspector_read421'),
 functionSurface:at('catalogReaderA28.node.c','static int inspector_function421'),
 boundedWorker:at('inspectionWorker.node.ts','export async function runA22ScratchWorker'),
 preventiveGate:at('inspectionAdmissionA29.node.ts','requireWholeInspectionMaterialization29'),
 sourceRoot:'Actual native root/lease checks exist; exact original MAIN/WAL/typed SHM authenticated handoff to positive Inspector still incomplete',
 failure:'Reentrant preflight consumes state first; uncertainty retains session; failed Reader permits cleanup/ROLLBACK only',
 descriptorCustody:'Actual Guardian and inherited descriptor pins remain; no fixture capability replaces them',
 cleanup:'No raw DB handed out. Direct production path remains refused before lease/Store while A22 is unproved',
 operational:false,productionSessionLaunched:false,sourceComplete:false};
put('l5-trusted-inspector-composition.json',inspector);
const backup={
 kind:'ACTUAL_L6_SOURCE_GAP_NOT_IMPLEMENTED_BACKUP',
 productionEntry:at('productionInspectionSession.node.ts','export function prepareProductionInspection'),
 storeRefusal:at('privateConnectionA29.node.ts','function throwBeforeOpening29'),
 existingFixtureOnly:at('storeOwnership.node.ts','const stageDb = new Database'),
 fixtureOnlyBackup:at('storeOwnership.node.ts','const pages = await backup'),
 guardianCopy:at('inspectionGuardianA27.node.c','static int engine_copy_intent402'),
 uniqueExtentOwnership:at('inspectionGuardianA27.node.c','{if(native)return 0;native=&local40.objects[i];}'),
 actualProducerCompletion:at('inspectionGuardianA27.node.c','static int engine_created402'),
 pool:at('localPoolA405.node.h','static inline int r405_pool_candidate413'),
 profile:at('catalogReaderA28.node.c','catalog_limits38_profile(db,1,mainSchema?0:1)'),
 metadataRetirement:at('metadataLifecycleWave2.node.h','static int r422_retired'),
 originalReadOnlyHandle:'NOT CONNECTED to admitted production Inspector/Backup',
 separatelyAuthorizedWritableScratchHandle:'NOT CONNECTED to same-engine production Backup',
 sameEngineCoherentBackup:'NOT IMPLEMENTED in production path; qualification route not promoted',
 sourceWalCheckpoint:'Source identity, WAL/SHM continuity and accepted checkpoint must bind original read-only source; no fabricated completed witness',
 closeRecovery:'Guardian copy checkpoint failures now quarantine both local/canonical state; destination/Owner death and terminal dual-handle release remain local work',
 requiredFlow:['authenticated original source + exact topology','same-engine readonly source open',
  'separate Guardian authorized writable Scratch open','exact profile/SQLite limit readback on both',
  'native same-engine Backup with both handles retained','close both with ambiguity retained',
  'reap every holder','Guardian cleanup + exact metadata retirement','all-holder/provider terminal proof before reuse'],
 sourceComplete:false,backupRun:false,qualification:false};
put('l6-dual-handle-backup-scratch-flow.json',backup);
const remaining=JSON.parse(fs.readFileSync(O+'model/remaining-dependency-matrix.json','utf8'));
const updates={
 L1:'104 exact-source runtime sites reviewed. Full reachable/implicit Node/V8/SQLite/native/actor maximum-live proof remains incomplete; unknown maxima null and A22 REFUSED.',
 Receipt:'Both read-only recovery descriptors now consumed once and independently closed; any close uncertainty returns unverified quarantine. Finite production receipt policy and native reserved producer still missing.',
 L2:'Actual copy and extent checkpoints quarantine local/canonical state before success publication; duplicate physical extent owners refused. Full ten-category chain still incomplete.',
 L3:'All dynamic metadata slots rechecked against canonical charges before any category admission; released derivative state cannot skip HELD charge. Full aliases/recovery/terminal reuse still incomplete.',
 L4:holderGraph.remainingLocal,
 L5:inspector.sourceRoot,
 L6:backup.sameEngineCoherentBackup,
};
for(const row of remaining)if(updates[row.item])row.remaining=updates[row.item];
put('remaining-dependency-matrix.json',remaining);
put('production-caller-crosswalk.json',[
 {work:'L1',caller:at('runtimeObserverBudget.node.ts','constructor(limits:'),
  effect:'callback-free numeric policy, pre-build attempt reservation, reentrant snapshot/capture refusal; global maxima UNKNOWN'},
 {work:'L2/L3/L6-copy',caller:backup.guardianCopy,effect:'actual copy transition and durable checkpoint precede success; failure retains local + canonical charge'},
 {work:'L2/L3-pool',caller:backup.pool,effect:'actual pool insert/claim checks canonical source/category/namespace before identity syscalls'},
 {work:'L3',caller:at('metadataLifecycleWave2.node.h','static int r422_dimensions_used'),
  effect:'all-category canonical hold and independent charge reconciliation before next dimensional admission'},
 {work:'L4',caller:holderGraph.caller,effect:'real SHM service traverses exact existing live holder graph before map/lock/unmap actions'},
 {work:'L5',caller:inspector.actualAuthorizer,effect:'actual same-engine Reader installs exact role-specific authorizer and cleanup restrictions'},
 {work:'L5-entry',caller:inspector.consumedTransition,effect:'real authenticated preflight consumes state before native callbacks, cannot retry uncertainty'},
 {work:'L6',caller:backup.productionEntry,effect:'production dual-handle route remains unimplemented and unadmitted; fixture Backup is separate'},
 {work:'Receipt-recovery',caller:at('runtimeReceiptCustody.node.ts','const owned=[dir,parent];dir=parent=-1;'),
  effect:'both inspection FD closes attempted once; close uncertainty cannot escape as identified quarantine or delete permission'},
]);
put('export-provenance.json',{actualExporter:previous,sha256:crypto.createHash('sha256').update(fs.readFileSync(previous)).digest('hex'),
 operation:'Read/transform import URLs and old count label in memory; original source/evidence untouched',
 qualifiedRuntimeExecuted:false,sqliteOpened:false,providerAuthorityIssued:false});
