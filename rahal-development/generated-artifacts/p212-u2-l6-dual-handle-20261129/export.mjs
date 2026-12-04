import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const O='generated-artifacts/p212-u2-l6-dual-handle-20261129/';
const old=path.resolve('generated-artifacts/p212-u2-production-continuation-20261129/export-evidence.mjs');
const text=fs.readFileSync(old,'utf8').replace(/from\s+(['"])(\.\.?\/[^'"]+)\1/g,
 (_,q,s)=>'from '+q+new URL(s,pathToFileURL(old)).href+q);
process.argv[2]=O+'model/';
await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
const P='artifacts/rahal/lib/rawEvidence/persistence/';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const at=(file,anchor)=>{
 const b=fs.readFileSync(P+file),s=b.toString(),offset=s.indexOf(anchor);
 if(offset<0)throw Error('ACTUAL_SOURCE_ANCHOR_MISSING:'+file+':'+anchor);
 return{path:P+file,sha256:hash(b),anchor,offset,line:s.slice(0,offset).split('\n').length};
};
const put=(name,x)=>fs.writeFileSync(O+name,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const B='productionBackupA426.node.h';
const locations={
 owner:at('privateConnectionA29.node.ts','export async function prepareProductionStoreInspection29'),
 ownerSession:at('productionInspectionSession.node.ts','export function prepareProductionInspection'),
 reader:at('catalogReaderA28.node.c','int copied=r426_backup426(s->original426);'),
 sourceAuthority:at(B,'static int r426_native_binding426'),
 scope:at(B,'static int r426_pair426'),
 continuity:at(B,'static int r426_source_same426'),
 scratchGrant:at(B,'static int r426_target_file426'),
 copy:at(B,'static int r426_backup426'),
 profile:at(B,'static int r426_profile426'),
 scalar:at(B,'static int r426_scalar426'),
 statementClose:at(B,'static int r426_finalize426'),
 backupFinish:at(B,'static int r426_finish426'),
 cleanup:at(B,'static int r426_retire426'),
 terminal:at(B,'static int r426_terminal426'),
 sourceDestructor:at(B,'static void r426_source_destructor426'),
 capture:at('catalogReaderA28.node.c','s->db=r426_catalog426(s->original426);'),
 guardianProducer:at('inspectionGuardianA27.node.c','static int engine_created402'),
 vfs:at('guardianVfsA405.node.h','static int r405_vfs_open'),
};
const flow=[
 ['Owner entry',locations.owner,'Canonical A22 refuses before importing/creating source session. Actual existing entry, not qualification route.','REFUSED_NO_OPEN'],
 ['Authenticated R4 preflight',locations.ownerSession,'Native retained lease and correlated Guardian controls; still no admitted original database opener.','ORIGINAL_OPEN_HANDOFF_INCOMPLETE'],
 ['Native direct-MAIN Reader',locations.reader,'Actual Reader startup invokes Backup before catalog inventory; legacy ATTACH fixture branch remains separate.','SOURCE_WIRED'],
 ['Separate original role',locations.sourceAuthority,'Native supplier currently authenticates only Scratch; it cannot issue original topology/checkpoint or whole-engine admission.','EXACT_CAPABILITY_REFUSED'],
 ['Dual identities',locations.scope,'Native-only ORIGINAL/SCRATCH roles, epoch, distinct namespaces/objects/reservations, API pointer and known source MAIN/WAL/SHM.','PREDICATE_TESTED_NOT_AUTHENTICATION'],
 ['Scratch target creation',locations.copy,'Fixed Guardian namespace/catalog.sqlite; native sqlite3_open_v2 READWRITE|CREATE, Guardian VFS, existing actual producer/grant.','SOURCE_BUILT_NOT_OPENED'],
 ['Actual grant readback',locations.scratchGrant,'Exact owned VFS slot, category, source token, connection, reservation/generation and namespace/epoch binding.','COMPILED_NOT_POSITIVE_TESTED'],
 ['Profiles on both',locations.profile,'Exact limits + native configs, mmap/VFS and scalar PRAGMA readbacks; source RO, destination separate RW then query-only.','UNIT_API_DOUBLE_READBACK_TESTED'],
 ['Same engine coherent copy',locations.copy,'sqlite3_backup_init(destination,main,source,main); one backup_step(-1), finish once, require DONE and finish OK. Source remains in its own original read transaction.','COMPILED_NOT_EXECUTED'],
 ['Checkpoint/source continuity',locations.continuity,'Rebind exact source role and compare every MAIN/WAL/SHM part + accepted checkpoint; target grant unchanged.','PREDICATE_TESTED_NATIVE_SUPPLIER_MISSING'],
 ['Scratch catalog handoff',locations.capture,'Reader fixed queries switch to private query-only destination in native read transaction; source stays borrowed.','SOURCE_WIRED_NOT_POSITIVE_TESTED'],
 ['Independent retirement',locations.cleanup,'Statement, Backup and destination retirement attempted independently, no close_v2/zombie success, no retry of uncertain close; primary error retained.','INERT_API_FAULT_TESTED'],
 ['Borrowed source ownership',locations.sourceDestructor,'Source closed by owning Node wrapper, not double-closed natively. Destructor retains source-close uncertainty; no all-holder proof inferred.','DESTRUCTOR_STATE_TESTED_WRAPPER_CONFIRMATION_MISSING'],
 ['Guardian cleanup/metadata',locations.guardianProducer,'Existing acquire/producer/I/O/settlement route owns physical Scratch and metadata. No local unlink/reuse/provider release is added.','LIFECYCLE_NOT_PHYSICALLY_QUALIFIED'],
 ['All-holder terminal',locations.terminal,'Always refuses without native Guardian terminal acknowledgement. No local close or simulated value makes a slot reusable.','LOCAL_SERVICE_INTEGRATION_MISSING'],
];
put('production-caller-crosswalk.json',flow.map(([stage,source,behavior,status])=>({stage,source,behavior,status})));
put('main-scratch-dual-handle-flow.json',{
 states:['UNUSED','BOUND','OPEN','COPYING','COPIED','READING','CLOSING','RETAINED','CLOSED_LOCAL'],
 actualReachableNow:'UNUSED -> exact original-role/whole-engine supplier refusal; zero new handle/allocation effect',
 intendedAfterGenuineAuthority:'BOUND -> Guardian Scratch OPEN -> COPYING -> COPIED -> READBACK -> query-only READING -> independent retirement -> RETAINED pending all-holder acknowledgement',
 original:'BORROWED actual Reader connection; readonly MAIN + fixed existing read transaction, same frozen engine',
 scratch:'OWNED native connection through exact registered Guardian VFS, actual producer/reservation; never ATTACH/path-copy',
 sourceClosure:'Owning wrapper responsible; destructor is not successful wrapper/VFS/all-holder closure',
 uncertainClosure:'Sticky pointers/charges retained; no automatic retry, reacquire or reuse',
 sourceComplete:false,qualified:false,locations});
const faults=[
 ['MAIN identity replacement','MAIN device/inode/mount/bytes/presence/known topology comparison','NATIVE_PREDICATE_TESTED'],
 ['WAL identity replacement','Same full native topology + accepted checkpoint compare','NATIVE_PREDICATE_TESTED'],
 ['SHM identity replacement','Same exact native topology compare; kernel mapping identity remains separate','NATIVE_PREDICATE_TESTED'],
 ['Wrong namespace/epoch','Distinct bound role tuple and epoch, namespace generation checks','NATIVE_PREDICATE_TESTED'],
 ['Unauthorized Scratch producer','Canonical source token/Guardian-owned VFS slot; source role cannot be relabeled from Scratch','PREDICATE_AND_SOURCE_WIRING_ONLY'],
 ['Reservation mismatch','Target unchanged and exact native slot reservation generation','PREDICATE_AND_COMPILE_ONLY'],
 ['Different engine/runtime','Exact API table equality, existing loaded-image + frozen SQLite source checks','PREDICATE_AND_SOURCE_WIRING_NOT_RUNTIME_QUALIFICATION'],
 ['Profile/limit mismatch','Exact actual profile code executed against inert API readback mismatch values','NATIVE_API_DOUBLE_TESTED'],
 ['Backup interruption','Native non-DONE -> finish once -> quarantine/retire, no retries','SOURCE_TRANSITION_AND_FAULT_CLASSIFICATION_ONLY'],
 ['Partial destination','Any failed init/step/finish retains source and destination obligations','SOURCE_TRANSITION_AND_FAULT_CLASSIFICATION_ONLY'],
 ['Short write/storage exhaustion','Guardian I/O FULL/IOERR result -> retained primary; no local success','FAULT_CLASSIFICATION_AND_CLEANUP_DOUBLE_ONLY'],
 ['Statement close failure','Consume statement once; sticky uncertainty; finish and destination close still attempted','NATIVE_API_DOUBLE_TESTED'],
 ['Scratch close uncertainty','Retain live connection pointer, no close_v2, no retry after BUSY/error','NATIVE_API_DOUBLE_TESTED'],
 ['Source close uncertainty','Borrowed source never closed here; wrapper outcome and all holders remain unknown','NATIVE_DESTRUCTOR_STATE_TESTED'],
 ['Owner/Worker death','Process callback and retained-state fault coverage only; existing Guardian death/reap custody not newly qualified','FULL_ACTOR_DEATH_INTEGRATION_NOT_RUN'],
 ['Quarantine recovery','Fixed retained slot refuses a new attempt; actual authenticated recovery service still required','REFUSAL_PREDICATE_TESTED_RECOVERY_INCOMPLETE'],
 ['Duplicate ownership/reuse','Distinct namespace/object/reservation, exact native slot, atomic claim and retained-state veto','PREDICATE_SOURCE_AND_INERT_CLEANUP_TESTED'],
];
put('backup-failure-recovery-terminal-matrix.json',faults.map(([fault,behavior,evidence])=>({
 fault,behavior,evidence,source:locations.copy,cleanup:locations.cleanup,terminalReuse:false,
 productionFaultInjection:'NOT_RUN',unitAcceptance:false
})));
put('remaining-dependencies.json',[
 {id:'L6-ORIGINAL-ROLE',kind:'LOCAL_NATIVE_SUPPLIER',source:locations.sourceAuthority,
 missing:'Actual authenticated original MAIN/WAL/typed SHM role, exact namespace/epoch/current checkpoint and retained source descriptor/engine handoff, separate from Scratch A413 binding',
 consequence:'Returns SQLITE_AUTH before profile/open/backup; source composition NOT end-to-end complete'},
 {id:'L6-PER-EFFECT-ADMISSION',kind:'LOCAL_AND_AUTHORITY',source:locations.sourceAuthority,
 missing:'Admissible whole-engine and pre-effect memory proof plus real target-freshness grant; cannot derive them from local scope numbers',
 consequence:'No source/destination may be opened independently of A22/R4/Guardian'},
 {id:'L6-ALL-HOLDER',kind:'LOCAL_NATIVE_SERVICE',source:locations.terminal,
 missing:'Authenticated all-holder terminal/recovery acknowledgement spanning source wrapper + statements + connections + FDs/OFDs/SHM/VMA + Owner/Worker + Guardian metadata aliases',
 consequence:'terminal predicate remains false and retained fixed slot cannot be reused; local close is not physical release'},
 {id:'L6-WRAPPER-CLOSE',kind:'LOCAL_CALLER_INTEGRATION',source:locations.sourceDestructor,
 missing:'Real positive Owner/Worker source wrapper close confirmation tied to native Guardian references and reap outcome',
 consequence:'Source-destructor callback leaves sourceCloseUnknown; no global release claim'},
 {id:'EXTERNAL-PROVIDER',kind:'EXTERNAL_CONTRACT',source:locations.guardianProducer,
 missing:'Authenticated reserve/verify/release/recovery contract, finite approved dimensions and receipt policy, trust provenance and actual volume binding',
 consequence:'UNKNOWN/NOT_RESERVED; no provider evidence fabricated'},
 {id:'RUNTIME-MAPPING',kind:'QUALIFICATION',source:locations.reader,
 missing:'Approved executable/support/SQLite/N-API/runtime/DSO + exact backing/device/COW qualification under admitted authority',
 consequence:'All positive runtime opens/tests deferred; current mapping refusal preserved'},
 {id:'L1',kind:'LOCAL_PROOF',source:at('runtimeAllocationProof.node.ts','implicitObligations:'),
 missing:'Remaining 1084 sites outside runtime semantic review and all implicit/allocator/actor/descriptor/IPC/mapping/receipt/teardown maximum-live proofs',
 consequence:'107 reviewed, zero newly admitted; six categories null, A22 REFUSED'},
 {id:'OTHER-U2',kind:'CONTROLLING_PLAN',source:locations.ownerSession,
 missing:'Remaining L2-L5 lifecycle/physical catalog scope, original Owner handoff, R3 exact Guard decisions, mandatory U2 acceptance',
 consequence:'Not completed by this Backup increment; no U3/U4 activation'},
]);
const oldSites=JSON.parse(fs.readFileSync('generated-artifacts/p212-u2-integrated-l1-l6-20261129/model/semantic-inventory.json','utf8'));
const now=JSON.parse(fs.readFileSync(O+'model/semantic-inventory.json','utf8'));
// Preserve original semantic IDs, not a claim that fixed allocation approval grew.
if(oldSites.semantic.sites.length!==104||now.semantic.sites.length!==107)
 throw Error('REVIEW_COUNTS_CHANGED');
const next=new Map(now.semantic.sites.map(s=>[s.site,s]));
for(const site of oldSites.semantic.sites){
 if(JSON.stringify(site)!==JSON.stringify(next.get(site.site)))throw Error('ORIGINAL_REVIEW_CHANGED:'+site.site);
}
put('l1-preservation.json',{originalSiteCount:104,currentSiteCount:107,
 original104ExactlyPreserved:true,additionalSites:now.semantic.sites.filter(s=>
 s.producer.path.endsWith(B)),sixMaximumBytes:now.semantic.categories.map(c=>c.maximumBytes),
 remainingRuntimeReview:now.semanticCounts.outsideRuntimeReview,admissible:0});
put('export-provenance.json',{baseExporter:old,sha256:hash(fs.readFileSync(old)),
 operation:'Absolute import rewrite and new output directory only; real populated accounting consumer, not an admission fixture',
 original104Preserved:true,newReviewed:3,totalReviewed:107,sourceConstructionComplete:false});
