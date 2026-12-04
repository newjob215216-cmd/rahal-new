/**
 * Inspection-only Owner boundary. No FixtureBinding, raw connection, caller
 * authority callback or release API escapes. The SAME native lock is issued
 * only after the existing private Supervisor/Guardian prelease + HELLO/ACK.
 */
import {inheritedProductionLease415} from './pinnedImageA415.node.ts';
import {requireWholeInspectionMaterialization29} from './inspectionAdmissionA29.node.ts';
import {insist} from './model.ts';
import {inspectOriginalMain436} from './privateConnectionA29.node.ts';
import {join} from 'node:path';
import {withInspectionCleanup} from './inspectionCleanup.node.ts';

export type ProductionInspectionSession = Readonly<{kind:'R4_PRODUCTION_INSPECTION_SESSION'}>;
type State = {
  native:ReturnType<typeof inheritedProductionLease415>;handle:unknown;root:string;
  phase:'ACQUIRING'|'LEASE_HELD'|'PREFLIGHT_RUNNING'|'GUARDIAN_CONTROL_CHECKED'|'SOURCE_INSPECTING'|'SOURCE_CLOSED_LOCAL'|'FINAL_REQUESTED'|'CLOSED_AUTHENTICATED'|'RETAINED_UNCERTAIN';
};
const sessions=new WeakMap<ProductionInspectionSession,State>();
// A dropped JS token, failed acquire, callback return or local close must not
// collect a live lease. One process-lifetime slot, not another resource ledger.
let retained:Readonly<{token:ProductionInspectionSession;state:State}>|undefined;
function stateFor(token:ProductionInspectionSession){
  const state=sessions.get(token);
  insist(state&&retained?.token===token,'R4_AUTHENTIC_PRODUCTION_SESSION_REQUIRED');
  return state;
}
function current(state:State){
  insist(inheritedProductionLease415()===state.native,'R4_LEASE_IMAGE_SUBSTITUTION');
  state.native.productionVerifyR4(state.handle);
  insist(state.native.productionRootR4(state.handle)===state.root,'R4_SOURCE_ROOT_SUBSTITUTION');
}
export function beginProductionInspectionSession(root:string,waitMs:number,memoryBudget:number):ProductionInspectionSession{
  // Direct callers cannot bypass canonical admission. Leave this outside the
  // post-acquisition catch: refusal here owns no lease and retains no token.
  requireWholeInspectionMaterialization29(memoryBudget);
  // Authenticate the image BEFORE path work. A FixtureBinding, path switch,
  // arbitrary host object or runtime configuration cannot issue this session.
  const native=inheritedProductionLease415();
  insist(typeof root==='string'&&root.startsWith('/')&&!root.includes('\0')&&
    Number.isInteger(waitMs)&&waitMs>=0&&waitMs<=0x7fffffff,'R4_INSPECTION_SELECTOR');
  insist(!retained,'R4_INSPECTION_SESSION_RETAINED');
  const token=Object.freeze({kind:'R4_PRODUCTION_INSPECTION_SESSION' as const});
  const state:State={native,handle:undefined,root,phase:'ACQUIRING'};
  retained=Object.freeze({token,state});sessions.set(token,state);
  try{
    state.handle=native.productionAcquireR4(root,waitMs);
    current(state);state.phase='LEASE_HELD';
    return token;
  }catch(error){
    // Native acquire can fail AFTER flock/HELLO. Never infer no ownership
    // merely because JS received no external. Its native reference also pins.
    state.phase='RETAINED_UNCERTAIN';throw error;
  }
}
export function productionInspectionState(token:ProductionInspectionSession){
  const state=stateFor(token);
  const locallyClosed=state.phase==='SOURCE_CLOSED_LOCAL'||state.phase==='CLOSED_AUTHENTICATED';
  return Object.freeze({phase:state.phase,
    leaseDisposition:state.phase==='CLOSED_AUTHENTICATED'?'CLOSED_AFTER_GUARDIAN_FINAL_ACK':'RETAINED',
    ownerSourceOpened:locallyClosed?true:
      state.phase==='SOURCE_INSPECTING'||state.phase==='RETAINED_UNCERTAIN'?null:false,
    physicalCatalogInspected:locallyClosed,
    scratchCreated:locallyClosed?true:null,
    sqliteOpened:locallyClosed?true:null,
    applicationAdmission:'CLOSED' as const,capacityStatus:'NOT_RESERVED' as const,
    accountingComplete:false as const,inspectionComplete:false as const});
}
/** Connected production preflight, not acceptance or an alternative copier.
 * Reverify admission after authentic lease and correlated Guardian controls,
 * even if future canonical evidence permits the early check. No source open,
 * Backup or Scratch open is reachable while whole
 * engine memory, close-effects and runtime authority remain unproved. */
export function prepareProductionInspection(token:ProductionInspectionSession,memoryBudget:number){
  const state=stateFor(token);
  insist(state.phase==='LEASE_HELD','R4_INSPECTION_RETRY_REQUIRES_RECOVERY');
  // Consume the transition before calling native verification/transport.
  // Even a nested call during those boundaries cannot reuse LEASE_HELD.
  state.phase='PREFLIGHT_RUNNING';
  try{
    current(state);
    // Existing canonical policy, not a caller's complete/ready/reserved flag.
    requireWholeInspectionMaterialization29(memoryBudget);
    // Arm cleanup before creation: loss after a successful native effect must
    // still enter the real Guardian cleanup path, never drop the lease.
    const work=async()=>{
      state.native.productionScratchR4(state.handle);
      state.native.productionPreflightR4(state.handle);
      state.phase='GUARDIAN_CONTROL_CHECKED';
      state.phase='SOURCE_INSPECTING';
      const result=await inspectOriginalMain436(join(state.root,'catalog.sqlite'),memoryBudget);
      // sqlite3_close can discard an xClose error. Require the real correlated
      // native wrapper/fd observations, not just a successful JS close().
      state.native.productionLocalSourceClosedR4(state.handle);
      state.phase='SOURCE_CLOSED_LOCAL';
      return result;
    };
    const cleanup=()=>state.native.productionCleanupR4(state.handle);
    return work().then(
      result=>withInspectionCleanup(()=>result,cleanup),
      error=>withInspectionCleanup(()=>{throw error;},cleanup),
    ).then(result=>{
      state.phase='FINAL_REQUESTED';
      state.native.productionFinalizeR4(state.handle);
      state.phase='CLOSED_AUTHENTICATED';
      return result; // inspection only, NEVER U2 or application acceptance
    }).catch(error=>{
      state.phase='RETAINED_UNCERTAIN';
      throw new AggregateError([error],'R4_INSPECTION_REFUSED_LEASE_RETAINED');
    });
  }catch(error){
    state.phase='RETAINED_UNCERTAIN';
    // A fixture A22Refusal.safeToCleanup must never escape as permission to
    // clean/release this production lease. Preserve it as the primary cause.
    throw new AggregateError([error],'R4_INSPECTION_REFUSED_LEASE_RETAINED');
  }
}
