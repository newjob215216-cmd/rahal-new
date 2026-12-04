/** Source-to-existing-authority joins, NOT another inventory or allocator.
 * Runtime identities/holds must still be resolved inside the native issuer.
 * No JS record, site label or static multiplicity is a reservation. */
import {freezeData} from '../serialization.ts';
const guardian=new Set(['guardianServiceA415.node.h','guardianHoldersA428.node.h',
  'guardianSharedA420.node.h','localStorageA40.node.h','localPoolA405.node.h',
  'metadataLifecycleWave2.node.h']);
const owner=new Set(['connectionHostA29.node.c','privateConnectionA29.node.ts',
  'pinnedImageA415.node.ts','ownedReadStatement.node.ts']);
const observer=new Set(['runtimeClosureA28.node.ts','mappingEvidenceA33.node.ts',
  'causalTransportA39.node.ts','runtimeEvidenceA40.node.ts','runtimeReceiptA29.node.ts',
  'runtimeReceiptIO.node.ts','runtimeReceiptCustody.node.ts','runtimeObserverBudget.node.ts',
  'readinessEvidenceA24.node.ts','jsonParser.ts','runtimeTraceA28.node.c','inspectionMemory.node.ts']);
export function resourceOwnershipJoin(file:string,symbol:string,family:string,call:string){
  const native=guardian.has(file),privateOwner=owner.has(file),
    reader=file==='catalogReaderA28.node.c'||file==='productionBackupA426.node.h',
    fixture=file==='inspectionSupervisor.node.ts',post=observer.has(file);
  if(!native&&!privateOwner&&!reader&&!fixture&&!post)
    throw Error('RESOURCE_OWNERSHIP_UNCLASSIFIED_SOURCE:'+file);
  const cleanup=['close','finalize','delete_reference','retire','settle','cleanup','destroy']
    .some(s=>symbol.toLowerCase().includes(s)||call.toLowerCase().includes(s));
  const shared=file==='guardianSharedA420.node.h';
  return freezeData({
    source:{file,symbol,actualEffect:call},family,
    actor:native?'GUARDIAN_BROKER':privateOwner?'OWNER_OR_INHERITED_NATIVE_HOST':
      reader?'OWNER_OR_TRUSTED_INSPECTOR':fixture?'DEVELOPMENT_SUPERVISOR_AND_CHILD':'POST_TRACE_EVIDENCE_CONSUMER',
    role:native?'native Guardian; RPC child role resolved from launch custody':
      privateOwner||reader?'exact authenticated Owner/Inspector role required; not issued by source proof':
      'not an admitted Store/Worker resource role',
    actualCaller:native?'inspectionGuardianA27.node.c; existing native metadata/storage/RPC dispatch':
      privateOwner?'privateConnectionA29.node.ts; existing pinned host/private read/inherited image boundary':
      reader?'catalogAcquireA28.node.ts -> existing native Reader/Backup in the same engine':
      fixture?'inspectionSupervisor.node.ts dedicated development fixture':
      'runtimeReceiptA29.node.ts -> collectCurrentRuntime28 and its shared-budget consumers',
    operationPhase:cleanup?'RETIRE_OR_CLEANUP_NOT_CAPACITY_RELEASE':
      family==='LOADER'?'PIN_AND_LOAD':family==='SQLITE'?'PREPARE_OR_EXECUTE':
      family==='FD'||family==='FILESYSTEM'?'ACQUIRE_OR_EFFECT':'CONSTRUCT_OBSERVE_OR_SERIALIZE',
    resourceCategory:{a22:'site a22Categories; distinct from storage categories',
      storage:native?(shared?'R39_SHM':'actual native plan.category / object.category'):
        reader?'original MAIN and private destination/temporary categories from native role':
        'no admitted storage category is inferred from a JS allocation'},
    multiplicity:{perSourceEffect:1,scope:native?'existing fixed native tables and reservation, not process-global':
      'caller invocation; actual retained snapshots/children/engines can overlap',
      processGlobal:null,simultaneousPhysicalBytes:null},
    existingReservation:native?{
      memory:shared?'R420NativeShared.record.reservation -> same R39 ledger':
        'Existing producer R39 hold; fixed Guardian workspace uses root_reservation39 once, object/metadata holds stay distinct',
      storage:'actual canonical object.reservation; never re-reserve for an alias',
      actorJoin:'r415_service_dispatch -> r438_session_role before any bound RPC/BIND effects; native Guardian callbacks otherwise',
      effectJoin:file==='guardianServiceA415.node.h'?
        'r438_effect_reference -> r438_object_hold -> existing r39_authorize_effect':
        file==='guardianHoldersA428.node.h'?'r428_local_holders -> canonical R39/parent/reference reconciliation':
        shared?'r420_shared_identity -> exact SHM R39 hold and r421_shared_graph':
        file==='metadataLifecycleWave2.node.h'?'Existing R39 lifecycle/metadata callbacks; not an RPC child grant':
        'Existing native source-plan R39 reserve/verify and local pool callbacks; not an RPC child grant',
      terminalJoin:'r428_local_holders -> existing independent native/provider terminal controller',
    }:privateOwner?{
      memory:'connectionHostA29 Host29.custody.identity.reservation; typed native R29Supplier.effect authenticates the EXISTING Guardian R39 hold',
      actorJoin:'native-only source/actor/session/runtime/engine capability; same reference retained through prepare, step, finalize and connection close',
      effectJoin:'private Owner -> native prepare/step/reference/control adapters for supported Core effects; not blanket coverage of pre-host loader/FD/V8 effects',
      terminalJoin:'retire_operation/retire_connection provide local retirement only; physical destruction remains native Guardian authority',
    }:reader?{
      memory:'nativeResourceBoundary resource439.reservation; exact source R436Grant is distinct from its memory hold',
      actorJoin:'actual native same-engine/Owner-or-Inspector binding and original source, not a JS SQL/UDF grant',
      effectJoin:'Reader prepare/step/cell/result and production Backup open/profile/init/step -> r439_effect before supported effects',
      terminalJoin:'actual finalize/Backup finish/connection close precedes r439_retire; unknown and parent custody retained',
    }:null,
    missingReservation:native?null:privateOwner||reader?
      'Supported native call-site adapters are connected; real governed supplier and finite role hold are absent. Pre-host loader/FD/VM and internal SQLite costs remain in the closed whole-engine group':
      'No native R39 role grant is manufactured here; production materialization remains refused until the real supplier is qualified',
    concurrentLifetime:'Parent native reservation, child refs, FD/OFD/mapping/result aliases, recovery and teardown overlap; no inferred subtraction',
    releaseOwner:native?'Existing Guardian native all-holder/provider terminal authority ONLY':
      'Actual caller cleanup consumes its local ownership; canonical native/provider destruction remains separate',
    nativeGrowthAuthority:native?'EXISTING_ISSUER_REQUIRED':privateOwner||reader?'EXISTING_ISSUER_TYPED_ADAPTER_REQUIRED':'NOT_ISSUED',
    sourceRoleClassified:true,runtimePhysicalJoinComplete:false,
    physicalAccountingComplete:false,allocationApproved:false,
  });
}
