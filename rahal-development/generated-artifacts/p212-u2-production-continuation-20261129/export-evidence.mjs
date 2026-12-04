/** Executes the actual accounting consumer and current scanner, never producers. */
import fs from 'node:fs';
import crypto from 'node:crypto';
import {resourceProof34,phaseResourceMatrix35,diskObligationMatrix35} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {CATALOG_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
import {CATALOG_PAYLOAD_SOURCES34,PROCESS_PAYLOAD_SOURCES34,READINESS_PAYLOAD_SOURCES34,COMPARATOR_PAYLOAD_SOURCES34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts';
import {RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
import {runtimeSemanticInventory} from '../../scripts/p212/runtime-semantic-inventory.mjs';
const O=process.argv[2]??'generated-artifacts/p212-u2-production-continuation-20261129/',P='artifacts/rahal/lib/rawEvidence/persistence/';
if(!O.startsWith('generated-artifacts/')||!O.endsWith('/'))throw Error('EVIDENCE_OUTPUT_BOUNDARY');
fs.mkdirSync(O,{recursive:true});
const put=(n,x)=>fs.writeFileSync(O+n,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const load=o=>Object.fromEntries(Object.keys(o).map(n=>[n,fs.readFileSync(P+n,'utf8')]));
const proof=resourceProof34(load({...CATALOG_PAYLOAD_SOURCES34,...PROCESS_PAYLOAD_SOURCES34,
 ...READINESS_PAYLOAD_SOURCES34,...COMPARATOR_PAYLOAD_SOURCES34}),load(CATALOG_ALLOCATION_BINDINGS),load(RUNTIME_ALLOCATION_BINDINGS));
const inventory=runtimeSemanticInventory();
put('source-bound-resource-ledger.json',proof);
put('six-category-maximum-live-graph.json',proof.wholeEngineSixCategoryGraph);
put('phase-resource-matrix.json',phaseResourceMatrix35());
put('disk-obligation-matrix.json',diskObligationMatrix35());
put('semantic-inventory.json',inventory);
put('reachability-source-graph.json',inventory.reachability);
const countBy=(list,key)=>Object.fromEntries([...new Set(list.map(key))].map(k=>[k,list.filter(v=>key(v)===k).length]));
put('inventory-summary.json',{sites:inventory.sites.length,semantic:inventory.semanticCounts,
 sourceSHA256:inventory.sourceSHA256,files:Object.keys(inventory.files).length,
 byReachability:countBy(inventory.sites,s=>s.reachability.classification),
 byRole:Object.fromEntries(Object.keys(inventory.reachability.roots).map(role=>[role,
  inventory.sites.filter(s=>s.reachability.roles.includes(role)).length])),
 sourceBindings:inventory.bindings.length,errors:inventory.errors,
 graphEdges:inventory.reachability.unresolved,
 examinedDynamicBuildEdges:inventory.reachability.unresolved.filter(e=>e.semanticReview).length,
 wholeEngineMaximum:null,inventoryComplete:false,admission:'REFUSED'});
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function span(file,anchor){
 const s=fs.readFileSync(file,'utf8'),offset=s.indexOf(anchor);
 if(offset<0)throw Error('MISSING_SOURCE_ANCHOR:'+file+':'+anchor);
 return {path:file,sha256:hash(s),anchor,offset,line:s.slice(0,offset).split('\n').length};
}
const s=(file,anchor)=>span(P+file,anchor);
// The canonical ten descriptors are retained, NOT invented common producers.
const prior=JSON.parse(fs.readFileSync('generated-artifacts/p212-u2-integrated-20261129/ten-category-catalog-matrix.json','utf8'));
const common={
 reservation:s('metadataLifecycleWave2.node.h','static int r422_plan'),
 identity:s('metadataLifecycleWave2.node.h','static int r422_object_matches'),
 copy:s('storageTransitionA405.node.h','static inline int r405_storage_transition'),
 cleanup:s('localStorageA40.node.h','static inline int r420_local_release_ticket'),
 deathRecovery:s('recoveryHandoffWave4.node.h','r424_recovery_pair'),
 coldRecovery:s('metadataLifecycleWave2.node.h','static int r422_recover_inventory'),
 terminal:s('metadataLifecycleWave2.node.h','static int r422_terminal_eligible'),
};
const categories=prior.map((row,index)=>{
 const m=row.actualCanonicalDescriptor.match(/"(artifacts\/[^"]+)"\s*,\s*"([^"]+)"/);
 if(!m)throw Error('CANONICAL_CATEGORY_DESCRIPTOR');
 const refused=m[2]==='<module>';
 const producer=span(m[1],refused?'emitRuntimeReceipt29':m[2]);
 const flow=index===2?[
  s('guardianSharedA420.node.h','static int r420_shared_create'),
  s('guardianSharedA420.node.h','static int r421_shared_parent'),
  s('guardianSharedA420.node.h','static int r421_shared_graph'),
  s('metadataLifecycleWave2.node.h','static int r422_anonymous_retired')]:
  index<=3?[
   s('inspectionGuardianA27.node.c',index===3?'static int engine_native_temp420(unsigned kind':'static int engine_native_create402(const A27Message *m'),
   s('inspectionGuardianA27.node.c','static int engine_created402'),
   s('guardianServiceA415.node.h','static int r415_physical'),
   s('guardianServiceA415.node.h','static int r420_delete_physical')]:
  refused?[s('runtimeReceiptCustody.node.ts','export function publishRuntimeReceipt')]:[producer];
 return {category:row.category,index,canonicalDescriptor:row.actualCanonicalDescriptor,producer,
  producerDisposition:refused?'NO_NATIVE_GUARDIAN_PRODUCER_REFUSED':'EXISTING_DISTINCT_CANONICAL_PRODUCER',
  productionFlow:flow,
  identity:'Canonical source/category/token; epoch/namespace/generation/reservation/object; inode/device/mount and parent relation required',
  reservationAndPreEffect:common.reservation,
  firstEffect:index===2?'memfd_create after canonical reserve and durable intent':
   index<=3?'exclusive native openat after canonical reserve and durable intent':
   refused?'Receipt local stage is NOT Guardian-authorized; canonical WorkerFiles/Other paths remain refused':
   'Distinct bootstrap/SOURCE control path; shared dynamic named-file path is not asserted for this category',
  holders:index===2?'Exact per-session page/FD/lock graph plus parent MAIN namespace; complete kernel/all-actor backing proof still missing':
   'Actual independent session/OFD references, pooled borrowed FD and namespace metadata; external/native all-holder closure not established',
  ownershipTransfer:'Native authenticated ticket/reference transfer only; no JS boolean or fixture receipt is authority',
  cleanup:flow.concat(common.cleanup),
  ownerDeathRecovery:common.deathRecovery,coldRecovery:common.coldRecovery,
  terminalSettlement:common.terminal,
  reuseEligibility:'No reuse from LOCAL_RELEASED/LOCAL_RETIRED. Exact all-holder/provider terminal evidence mandatory; unknown quantities quarantined',
  crossReferences:common,
  applicability:'Shared boundaries are cross-references only, not a claim that bootstrap, anonymous SHM and SOURCE controls use named Scratch routes',
  providerReservation:'UNKNOWN',providerRelease:'UNKNOWN',sourceComplete:false,accepted:false,
  missingInput:refused?'Legitimate category-specific native producer, authenticated custody plan and approved finite production receipt policy':
   'Complete category/actor positive lifecycle integration and admissible dimensional/holder/provider evidence',
 };
});
put('ten-category-lifecycle-matrix.json',categories);
const metadata=[
 ['Intent/reservation','static int r422_plan','Exact dimensional plan before canonical reserve; unissued intent cancellation is not charge rollback'],
 ['Physical creation','static int r422_object_physical','Physical inode/mount/FD bound only after exact reservation and parent match'],
 ['Backing checkpoint','static int r422_physical_relation','Changed dev/inode/mount/FD refuses before durable callback'],
 ['Checkpoint chain','static int r422_checkpoint_with','Only actual durable accepted object/reference images can advance state'],
 ['Retirement','static int r422_retired','Actual DELETE now calls metadata retirement; local retirement retains R39 charge'],
 ['Anonymous SHM','static int r422_anonymous_retired','SHM page/FD terminal graph remains separate from named files and provider release'],
 ['Cold recovery','static int r422_recover_inventory','Accepted reservation/object/epoch/physical identity and every memory/storage category charge checked; missing dimensions quarantined'],
 ['Provider terminal/reuse','static int r422_terminal_eligible','No local RETIRED -> free shortcut; authenticated provider/all-holder authority required'],
];
put('l3-metadata-recovery-matrix.json',metadata.map(([item,anchor,implementation])=>({
 item,source:s('metadataLifecycleWave2.node.h',anchor),implementation,
  relatedBoundary:item==='Retirement'?s('guardianServiceA415.node.h','if(!r422_retired'):common.reservation,
 persistedLayoutChanged:false,positiveRecoveryAndReuseAccepted:false,provider:'UNKNOWN',
 residual:'Full admitted production lifecycle/holder/recovery evidence remains unestablished; no provider/Owner fact invented',
})));
const blockers=[
 ['L1','LOCAL_IMPLEMENTATION_AND_POLICY','runtimeAllocationProof.node.ts','const SPECS',
  `${inventory.semanticCounts.examined} manually reviewed sites; ${inventory.semanticCounts.outsideRuntimeReview} outside this review. Complete reachable production/implicit V8, SQLite/N-API, allocator, actor and teardown accounting still missing`,
  'Source-bound multiplicity/payload/lifetime proofs and approved limits for actual routes; unknown global maxima remain null'],
 ['Receipt','LOCAL_INTEGRATION_AND_OWNER_POLICY','runtimeReceiptA29.node.ts','requireRuntimeReceiptPolicy',
  'Local staged/quarantine writer is connected; retained launcher still lacks approved finite policy and authenticated Guardian-reserved producer/custody chain',
  'Approved finite production receipt policy and actual canonical native producer/resource/namespace authority; no fixture values accepted'],
 ['L2','LOCAL_CATEGORY_INTEGRATION_AND_PROVIDER','inspectionGuardianA27.node.c','static int engine_created402',
  'Named/temp producer completion and DELETE retirement now connected, not full ten-category acceptance',
  'Complete distinct producers/holders/transfers/recovery/terminal chains; WorkerFiles/Other remain refused without legitimate native producers'],
 ['L3','LOCAL_RECOVERY_AND_PROVIDER','metadataLifecycleWave2.node.h','static int r422_recover_inventory',
  'Exact checkpoint physical relation/cold-charge reconciliation improved; complete positive dynamic pool, aliases and terminal reuse still missing',
  'Authenticated all-holder and dimensional evidence, actual provider release/recovery contract; no new A403/A402/A418 layout authority supplied'],
 ['L4','LOCAL_HOLDER_AND_KERNEL','guardianSharedA420.node.h','static int r421_shared_parent',
  'SHM all-holder traversal now rejects wrong MAIN epoch/namespace; complete kernel FD/OFD/VMA/COW identity remains unproved',
  'Exact backing/mapping device identity and kernel capabilities, not pathname/hash substitutes; mismatch refusal preserved'],
 ['L5','LOCAL_COMPOSITION_AND_ADMISSION','privateConnectionA29.node.ts','let nativeLoadPhase29',
  'Loader initializer uncertainty and export validation fixed; cached Guardian anchor pin is reverified without opening a new anchor',
  'Complete trusted positive Inspector/source/capability/launch/reap composition behind mandatory A22 and runtime proofs'],
 ['L6','LOCAL_DUAL_HANDLE_INTEGRATION','storeOwnership.node.ts','const stageDb = new Database',
  'Existing retained ownership route is still a qualification caller, not the actual dual-role production source/Scratch Backup',
  'Real original read-only MAIN plus separately authorized Guardian writable Scratch handles, same-engine Backup and exact profile/limits/cleanup evidence'],
 ['L7','DEFERRED_REQUIRED_ACCEPTANCE','boundedComparator.node.ts','export function compareBoundedV2',
  'No full historical/physical suite rerun; final R5 adversarial/catalog/deferred-COMMIT acceptance remains required',
  'Stable complete source, admitted qualified runtime, R4 trusted-chain prerequisites and exact Guard decisions'],
 ['L8','OWNER_DECISION','scripts/p212/guard-test-trace.node.ts','operationallyAccepted: false',
  'Exact operational Guard approvals/Permit DELETE name conflict remain unresolved',
  'Exact Owner G1-G10 definitions/dispositions and conflict decision; no operational Oracle approval fabricated'],
 ['B03','EXTERNAL_PROVIDER','providerReservationA40.node.h','R40_PROVIDER_UNKNOWN',
  'Authenticated reserve/verify/release/recovery/idempotency provenance unavailable',
  'Actual provider contract, trusted verification provenance, workspace/volume binding, original authenticated receipts and account/cost authority'],
 ['L9','OWNER_DESIGN_REVIEW_ONLY','localStorageA40.node.h','struct R40Local',
  'Current Head/Genesis/Recovery design authority is separate; not activated',
  'Specific Owner design review before any new registry/arbiter/persisted semantics'],
];
put('remaining-dependency-matrix.json',blockers.map(([item,type,file,anchor,remaining,input])=>{
 const location=item==='L8'?span(file,anchor):s(file,anchor);
 return {item,type,location,remaining,preciseMissingInput:input,sourceComplete:false,gateAccepted:false};
}));
put('production-caller-crosswalk.json',[
 {requirement:'Receipt custody/failure',callers:[s('runtimeReceiptA29.node.ts','writeRuntimeReceipt(output,result,policy)'),
  s('runtimeReceiptIO.node.ts','return publishRuntimeReceipt'),s('runtimeReceiptCustody.node.ts','fs.linkSync')],
  evidence:'focused.stdout; final-receipt-loader-semantic.stdout',limitation:'Ordinary local filesystem fault tests, not Guardian storage authority'},
 {requirement:'Named/temp production creation',callers:[s('inspectionGuardianA27.node.c','static int engine_native_create402(const A27Message *m'),
  s('inspectionGuardianA27.node.c','static int engine_native_temp420(unsigned kind'),s('inspectionGuardianA27.node.c','static int engine_created402')],
  evidence:'focused.stdout; native-group.stdout; syntax-guardian.stdout',limitation:'Static wiring, pure predicates and real direct-refusal callbacks only; no production actor launch'},
 {requirement:'DELETE metadata retirement',callers:[s('guardianServiceA415.node.h','static int r420_delete_physical'),
  s('metadataLifecycleWave2.node.h','static int r422_retired')],evidence:'focused.stdout; syntax-guardian.stdout',
  limitation:'No positive authenticated deletion/provider terminal operation executed'},
 {requirement:'Loader/anchor failure lifecycle',callers:[s('privateConnectionA29.node.ts','let nativeLoadPhase29'),
  s('guardianAnchorA413.node.ts',"if(state==='closed'")],evidence:'final-receipt-loader-semantic.stdout; compile-only-final.json',
  limitation:'Source-extracted negative loader tests; no actual DSO or SQLite anchor launched'},
]);
console.log(JSON.stringify({inventory:inventory.sites.length,reviewed:inventory.semanticCounts.examined,
 categories:categories.length,memoryMaximum:proof.memory.maximumBytes,accountingComplete:proof.accountingComplete}));
