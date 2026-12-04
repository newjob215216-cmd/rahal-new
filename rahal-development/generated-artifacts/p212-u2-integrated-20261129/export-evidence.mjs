/** Pure accounting/source extraction only, no producer/SQLite/actor imports. */
import fs from 'node:fs';
import crypto from 'node:crypto';
import {resourceProof34,phaseResourceMatrix35,diskObligationMatrix35} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {CATALOG_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
import {CATALOG_PAYLOAD_SOURCES34,PROCESS_PAYLOAD_SOURCES34,READINESS_PAYLOAD_SOURCES34,COMPARATOR_PAYLOAD_SOURCES34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts';
import {RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
import {runtimeSemanticInventory} from '../../scripts/p212/runtime-semantic-inventory.mjs';
const out='generated-artifacts/p212-u2-integrated-20261129/',P='artifacts/rahal/lib/rawEvidence/persistence/';
const put=(n,v)=>{
 const bytes=JSON.stringify(v,null,2)+'\n';
 if(fs.existsSync(out+n)){
  if(fs.readFileSync(out+n,'utf8')!==bytes)throw Error('REFUSE_OVERWRITE_DIFFERENT_EVIDENCE:'+n);
  return;
 }
 fs.writeFileSync(out+n,bytes,{flag:'wx'});
};
const load=obj=>Object.fromEntries(Object.keys(obj).map(n=>[n,fs.readFileSync(P+n,'utf8')]));
const proof=resourceProof34(load({...CATALOG_PAYLOAD_SOURCES34,...PROCESS_PAYLOAD_SOURCES34,
 ...READINESS_PAYLOAD_SOURCES34,...COMPARATOR_PAYLOAD_SOURCES34}),load(CATALOG_ALLOCATION_BINDINGS),load(RUNTIME_ALLOCATION_BINDINGS));
put('source-bound-resource-ledger.json',proof);
put('six-category-maximum-live-graph.json',proof.wholeEngineSixCategoryGraph);
put('phase-resource-matrix.json',phaseResourceMatrix35());
put('disk-obligation-matrix.json',diskObligationMatrix35());
const inventory=runtimeSemanticInventory();
put('semantic-inventory.json',inventory);
put('reachability-source-graph.json',inventory.reachability);
const countBy=(list,key)=>Object.fromEntries([...new Set(list.map(key))].map(k=>[k,list.filter(v=>key(v)===k).length]));
put('inventory-summary.json',{
 sites:inventory.sites.length,semantic:inventory.semanticCounts,
 files:Object.keys(inventory.files).length,sourceSHA256:inventory.sourceSHA256,
 sourceBindings:inventory.bindings.length,errors:inventory.errors,
 byReachability:countBy(inventory.sites,s=>s.reachability.classification),
 byLexicalContext:countBy(inventory.sites,s=>s.lexicalContext),
 byRole:Object.fromEntries(Object.keys(inventory.reachability.roots).map(role=>[role,
  inventory.sites.filter(s=>s.reachability.roles.includes(role)).length])),
 unresolvedGraphEdges:inventory.reachability.unresolved.length,
 actualApplicationWiringProved:false,unreachableOrObsoleteProved:[],
 admission:'REFUSED',inventoryComplete:false,
});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function span(file,needle){
 const text=fs.readFileSync(file,'utf8'),offset=text.indexOf(needle);
 if(offset<0)throw Error('MISSING_SOURCE_ANCHOR:'+file+':'+needle);
 return {path:file,sha256:sha(text),line:text.slice(0,offset).split('\n').length,offset,anchor:needle};
}
const previous=JSON.parse(fs.readFileSync('generated-artifacts/p212-u2-l1-runtime-20261129/ten-category-catalog-matrix.json','utf8'));
const common={
 canonicalGate:span(P+'storageSitesA403.node.h','r403_site_request'),
 reservation:span(P+'metadataLifecycleWave2.node.h','static int r422_plan'),
 nativeCreate:span(P+'localStorageA40.node.h','static inline int r420_local_create_kind'),
 copy:span(P+'storageTransitionA405.node.h','static inline int r405_storage_transition'),
 cleanupPreflight:span(P+'localStorageA40.node.h','static inline int r420_release_state'),
 cleanup:span(P+'localStorageA40.node.h','static inline int r420_local_release_ticket'),
 recovery:span(P+'metadataLifecycleWave2.node.h','static int r422_recover_inventory'),
 terminal:span(P+'metadataLifecycleWave2.node.h','static int r422_terminal_eligible'),
};
const categories=previous.map(row=>{
 const descriptor=row.actualCanonicalDescriptor;
 const m=descriptor.match(/"(artifacts\/[^"]+)"\s*,\s*"([^"]+)"/);
 if(!m)throw Error('CATEGORY_PRODUCER_DESCRIPTOR');
 const actual=span(m[1],m[2]==='<module>'?'emitRuntimeReceipt29':m[2]);
 return {...row,source:span(row.source.path,row.source.symbol),crossReferencedBoundaries:common,producer:actual,
  boundaryApplicability:'Shared dynamic-object predicates are cross-references, NOT a claim that every bootstrap or anonymous SHM producer traverses local named-file creation/copy/cleanup. Those distinct routes require their own complete call evidence.',
  namespace:/R403_SCOPE_SOURCE/.test(descriptor)?'SOURCE':/R403_SCOPE_BOOTSTRAP/.test(descriptor)?'BOOTSTRAP':'SCRATCH',
  firstEffect:'Canonical category/source/namespace and dimensions must pass before physical create; no local predicate fixture attests production admission',
  holders:'Actual authenticated OFD/VMA/SHM/COW/all-actor graph required; terminal UNKNOWN without exact evidence',
  ownershipTransfer:'Existing authenticated native references only; no ownership fabricated here',
  cleanupRecovery:'Changed shared local release preflight plus exact metadata relation; native SHM/bootstrap retain their distinct actual paths',
  providerReservation:'UNKNOWN',providerRelease:'UNKNOWN',capacityStatus:'NOT_RESERVED',accepted:false,
  specificGap:['WorkerFiles','OtherBoundedArtifacts','Other'].includes(row.category)?
   'Canonical descriptor still identifies retained receipt module; bounded filesystem evidence writer is NOT a Guardian-routed reserved producer. CLI lacks approved policy and refuses. Trusted storage/controller integration remains local source work.':
   'End-to-end authenticated producer/holder/recovery/terminal evidence and remaining integration audit not complete',
  newEvidence:['native-predicates-current.stdout','storage-policy-current.stdout'],
  evidenceScope:'PURE_PREDICATES_AND_COMPILE_ONLY_NOT_TEN_CATEGORY_PRODUCTION_ACCEPTANCE'};
});
put('ten-category-catalog-matrix.json',categories);
put('l3-metadata-recovery-reuse-matrix.json',[
 ['Quantity intent','r422_candidate','Anonymous mode must be 0/1; exact ten-category dimension request; no provider capacity invented'],
 ['Physical object relation','r422_object_matches','Exact reservation/object/epoch/category/token/parent/namespace/bytes/rounded/dimension evidence'],
 ['Creation registration','r422_object_physical','Shared exact relation before physical metadata state transition; SOURCE anonymous recovery remains distinct'],
 ['Journal checkpoint','r422_checkpoint_with','Same exact relation, durable accepted checkpoint and physical/reference preconditions'],
 ['Local retirement','r422_retirement_state','Only LOCAL_RETIRED plus closed object/metadata FDs and LOCAL_RELEASED phase; RELEASED cannot regress'],
 ['Anonymous SHM retirement','r422_anonymous_retired','Only SHM role can consume anonymous shared-holder retirement proof'],
 ['Cold inventory','r422_recover_inventory','Unknown dimensions/category quarantined, never reconstructed as zero capacity'],
 ['Terminal reuse','r422_terminal_eligible','Existing exact accepted checkpoints, terminal holder absence and provider release required; UNKNOWN stays charged'],
].map(([item,symbol,change])=>({item,source:span(P+'metadataLifecycleWave2.node.h',symbol),change,
 currentEvidence:'native-predicates-current.stdout; syntax-guardian-current.stderr',
 positiveRecoveryAndReuseAccepted:false,provider:'UNKNOWN',persistedLayoutChanged:false,
 remaining:'All-path authenticated execution, exact journal/reference identity and real terminal provider evidence deferred'})));
const old=JSON.parse(fs.readFileSync('generated-artifacts/p212-u2-l1-runtime-20261129/remaining-dependency-matrix.json','utf8'));
for(const row of old){
 row.sources=row.sources.map(s=>span(s.path,s.symbol));
 row.gateAccepted=false;
 if(row.item==='L1'){
  row.status='INTEGRATED_SOURCE_INCREMENT_NOT_COMPLETE';
  row.remaining=`${inventory.sites.length} inventoried sites have source reachability/context dispositions; ${inventory.semanticCounts.examined} manually reviewed runtime sites remain unbounded; ${inventory.semanticCounts.outsideRuntimeReview} outside that runtime review (not all dead/unreachable). Existing catalog review is separate. Global actor/collector multiplicity, allocator/alignment, implicit V8/native/SQLite conversion/parser effects and physical retainers remain unresolved. Actual CLI lacks approved finite receipt policy.`;
 }else if(row.item==='L2'){
  row.status='CONNECTED_CLEANUP_SOURCE_INCREMENT_NOT_COMPLETE';
  row.remaining='Bounded temp aliases, category/copy/FD cleanup preflight connected; complete ten-category actual producer/holder/Guardian output integration and real provider contracts remain unresolved. WorkerFiles/Other receipt filesystem output is not certified Guardian storage.';
 }else if(row.item==='L3'){
  row.status='CONNECTED_METADATA_SOURCE_INCREMENT_NOT_COMPLETE';
  row.remaining='Exact metadata object/namespace/category/quantity relation and monotonic local retirement connected. Positive recovery/reuse, all-holder disappearance, authenticated reservation/release and persisted-control decisions not established.';
 }
}
put('remaining-dependency-matrix.json',old);
put('production-source-to-evidence-crosswalk.json',[
 ['Observer entry/snapshot custody','runtimeObserverBudget.node.ts','export class RuntimeObserverBudget','integrated-runtime-boundaries.test.mjs'],
 ['Mapping/descriptor ordering','mappingEvidenceA33.node.ts','export class MappingEvidence33','focused-current.stdout; source-check-a34-current.stdout'],
 ['Transport input ownership','causalTransportA39.node.ts','export class CausalTransportEvidence39','focused-current.stdout'],
 ['Supplemental runtime input ownership','runtimeEvidenceA40.node.ts','export class RuntimeEvidence40','focused-current.stdout'],
 ['Collector cleanup/topology','runtimeClosureA28.node.ts','export function collectCurrentRuntime28','focused-current.stdout; source-check-a34-current.stdout'],
 ['Actual receipt caller','runtimeReceiptA29.node.ts','export function emitRuntimeReceipt29','receipt-dependencies-corrected.stdout'],
 ['Bounded receipt input/output','runtimeReceiptIO.node.ts','export function requireRuntimeReceiptPolicy','receipt-dependencies-corrected.stdout; compile-corrected.stdout'],
 ['Exact semantic bindings','runtimeAllocationProof.node.ts','export function runtimeAllocationProof','receipt-dependencies-corrected.stdout; source-bound-resource-ledger.json'],
 ['Six-category global graph','resourceProofA34.node.ts','export function resourceProof34','source-bound-resource-ledger.json; source-check-a34-current.stdout'],
 ['Temp identities','sqliteFilePolicyA420.node.h','r420_temp_kind','native-predicates-current.stdout; syntax-host-current.stderr'],
 ['Cleanup lifecycle','localStorageA40.node.h','r420_release_state','native-predicates-current.stdout; syntax-guardian-current.stderr'],
 ['Metadata recovery/retirement','metadataLifecycleWave2.node.h','r422_object_matches','native-predicates-current.stdout; syntax-guardian-current.stderr'],
].map(([item,file,anchor,evidence])=>({item,source:span(P+file,anchor),evidence,
 productionAuthorityProved:false,qualification:'NOT_ACCEPTED'})));
console.log(JSON.stringify({kind:'PURE_CURRENT_SOURCE_BOUND_RESOURCE_PROOF_AND_MATRICES',
 memoryTerms:proof.memory.terms.length,phases:proof.memory.phases.length,
 runtimeReviewedSites:inventory.semanticCounts.examined,inventorySites:inventory.sites.length,
 maximumBytes:proof.memory.maximumBytes,inventorySourceSHA256:inventory.sourceSHA256,
 categories:categories.length,U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED'}));
