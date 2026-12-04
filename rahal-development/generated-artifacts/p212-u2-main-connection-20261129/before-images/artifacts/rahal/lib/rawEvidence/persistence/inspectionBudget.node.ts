/** Distinct resource domains. This ledger is NOT an admission credential.
 * A22's unconditional gate remains until all integration obligations close. */
import { A23_HEADROOM,A23_CGROUP_BYTES,type AddressReceipt } from './inspectionAddressSpace.node.ts';
import { A23_REGISTRY_TOTALS } from './boundedObservation.node.ts';
import { A23_COMPARATOR_WORKSPACE } from './boundedComparator.node.ts';
import { insist } from './model.ts';
const phases=Object.freeze([
  'A_NODE_BOOTSTRAP','B_RLIMIT_INSTALLATION','C_EXTENSION_LOAD','D_SQLITE_CONNECTION',
  'E_ATTACH_PARSER','F_NATIVE_PREFLIGHT','G_NATIVE_CAPTURE','H_BINARY_TRANSFER',
  'I_BINARY_VALIDATION','J_STREAMING_COMPARISON','K_TEARDOWN',
]);
export const A23_OPEN_INTEGRATION_OBLIGATIONS=Object.freeze([
  'Supervisor-wide enforced allocation ceiling and exact native IPC admission/receive protocol',
  'Successful inspector/SHM reconstruction wired through the newly reserved A16 lease-held capture',
  'All-path close/cleanup/lease-release qualification, including abnormal or lost supervisor',
  'Immutable worker entry/dependency delivery and revalidation through teardown',
  'Cross-adapter strictness parity decision for the generated-column nullability counterexample',
]);
export function a23ResourceLedger(address:AddressReceipt,actualEncodedBytes:number){
  insist(address.headroom===BigInt(A23_HEADROOM)&&address.soft===address.hard
    &&address.ceiling===address.baseline+address.headroom&&address.after<=address.ceiling,'A23_ADDRESS_LEDGER');
  insist(Number.isSafeInteger(actualEncodedBytes)&&actualEncodedBytes>=32&&actualEncodedBytes<=0xffffffff,'A23_BINARY_LEDGER');
  const payloadOverhead=32+86*12+A23_REGISTRY_TOTALS.cells*5;
  insist(actualEncodedBytes>=payloadOverhead,'A23_BINARY_LEDGER');
  return Object.freeze({
    formula:'peakVAS(B..K) <= installed baselineVAS + 268435456; A is the recorded pre-limit bootstrap',
    phases,
    workerVirtualAddressSpace:Object.freeze({...address,scope:'process VAS, including allocator overhead/alignment and every later mapping'}),
    workerResidentAndKernel:Object.freeze({memoryMax:A23_CGROUP_BYTES,swapMax:0,oomGroup:1,pidsMax:16,
      scope:'cgroup charged resident/kernel pages, not interchangeable with virtual address growth'}),
    encodedObservation:Object.freeze({...A23_REGISTRY_TOTALS,actualEncodedBytes,logicalPayloadBytes:actualEncodedBytes-payloadOverhead,
      fixedOverheadBytes:payloadOverhead,universalAcceptedMaximum:null}),
    comparator:Object.freeze({typedWorkspace:A23_COMPARATOR_WORKSPACE,
      runtimeObjectOverhead:'contained by RLIMIT_AS; not claimed equal to typed workspace bytes'}),
    supervisor:Object.freeze({allocationCeiling:null,prelaunchConservativeReserve:268435456,
      reserveMeaning:'headroom check only, not an enforced supervisor allocation limit'}),
    disk:Object.freeze({primitive:'posix_fallocate + fstat size/allocated-block verification',
      reservedCopyAndNoSpawnReleaseImplemented:true,fullWorkerLifecycleQualified:false}),
    simultaneousCopies:Object.freeze({
      nativeCapture:'native output + SQLite result ownership + Node Buffer; all inside worker limits',
      focusedFixture:'native input plus one private owned fixture copy; not the production direct-receive path',
      directReceive:'one exact private payload Buffer plus fixed header; integration pending',
    }),
    unresolved:A23_OPEN_INTEGRATION_OBLIGATIONS,
    complete:false,nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accountingComplete:false,
  } as const);
}
