/** Adapter to the actual retained copier; no alternative file copy/open path. */
import { inspectV2A24OwnershipFixture } from './storeOwnership.node.ts';
import { a24CleanupProved,type A24RunConfig } from './inspectionSupervisorA24.node.ts';
import { insist,type Policy } from './model.ts';
import { assertU2Phase28,U2_CATALOG_PHASE28 } from './catalogPhaseA28.node.ts';
import { requireA22MemoryAdmission } from './inspectionMemory.node.ts';
type Fixture28=Parameters<typeof inspectV2A24OwnershipFixture>[0];
export const SCRATCH_LIFECYCLE28=Object.freeze([
  'EXCLUSIVE_LEASE','EARLY_INDEPENDENT_GUARDIAN','EXACT_SOURCE_PINS','SEALED_BASELINE',
  'BOUNDED_EXTENT_RESERVATION','RETAINED_A24_MAIN_WAL_COPY','PERMITTED_SCRATCH_SHM',
  'NATIVE_CATALOG_STEPPER','ALL_STATEMENTS_CLOSED','CONNECTION_CLOSED','WORKERS_REAPED',
  'REGISTERED_SCRATCH_REMOVED','INDEPENDENT_SOURCE_REHASH','MARKER_AND_LEASE_PROOF','RELEASE',
] as const);
export async function inspectRetainedScratch28(binding:Fixture28,policy:Policy,config:A24RunConfig){
  assertU2Phase28(U2_CATALOG_PHASE28);
  const result=await inspectV2A24OwnershipFixture(binding,policy,config);
  insist(a24CleanupProved(result)||result.scratchCleaned===true,'A28_RETAINED_CLEANUP_PROOF_REQUIRED');
  const evidence=result.report.workerEvidence as Record<string,unknown>|undefined;
  insist(evidence?.nativeRowReader29==='A29_INTEGRATED_ROW_READER','A29_ACTUAL_ROW_WORKER_RECEIPT_REQUIRED');
  const admission=evidence.inspectionAdmission29 as Record<string,unknown>|undefined;
  insist(admission?.capacityStatus==='NOT_RESERVED'&&admission.accountingComplete===false,'A29_ADMISSION_RECEIPT_REQUIRED');
  return Object.freeze({retained:result,sourcePreserved:result.preserved,
    rowStepperIntegrated:true as const,admission,applicationAdmission:'CLOSED' as const});
}
export function requireA28AcceptedScratch(memoryBudget:number):never{
  requireA22MemoryAdmission(memoryBudget);
  throw new Error('A28_NEW_ROW_WORKER_SEALED_BUNDLE_AND_RUNTIME_CLOSURE_REQUIRED');
}
