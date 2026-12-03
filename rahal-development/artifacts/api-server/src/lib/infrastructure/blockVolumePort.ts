import type { PortResult } from './capabilities';

/** B03 is NOT PostgreSQL, object storage or ephemeral container disk.
 * No implementation, credential lookup, provision or release is installed. */
export interface VolumeReference {
  rahalRootId: string; reservationId: string; operationId: string;
}
export interface VolumeEvidence {
  operationId: string; evidenceId: string; evidenceSHA256: string;
  authenticationReference: string; resourceIdentitySHA256: string;
  outcome: 'RESERVED' | 'ATTACHED' | 'DETACHED' | 'SNAPSHOT_READY' | 'RELEASED' | 'UNKNOWN';
}
export interface BlockVolumeCapabilities {
  stableBackingIdentity: boolean; idempotentReserve: boolean;
  authenticatedLookup: boolean; leaseFencing: boolean;
  independentAudit: boolean; verifiedRelease: boolean;
  snapshot: boolean; kernelHolderWitness: boolean;
}
export interface BlockVolumeLeasePort {
  readonly capabilities: Readonly<BlockVolumeCapabilities>;
  reserve(input: VolumeReference & { requestedBytes: string }): Promise<PortResult<VolumeEvidence>>;
  describe(ref: VolumeReference): Promise<PortResult<VolumeEvidence>>;
  verify(ref: VolumeReference, evidence: VolumeEvidence): Promise<PortResult<VolumeEvidence>>;
  attach(ref: VolumeReference, actorId: string): Promise<PortResult<VolumeEvidence>>;
  detach(ref: VolumeReference, actorId: string): Promise<PortResult<VolumeEvidence>>;
  snapshot(ref: VolumeReference): Promise<PortResult<VolumeEvidence>>;
  lease(ref: VolumeReference, expectedFence: string): Promise<PortResult<VolumeEvidence>>;
  release(ref: VolumeReference, localWitnessHash: string): Promise<PortResult<VolumeEvidence>>;
  lookup(operationId: string): Promise<PortResult<VolumeEvidence>>;
  audit(evidenceId: string): Promise<PortResult<Uint8Array>>;
}
export function requireB03Capabilities(c: Readonly<BlockVolumeCapabilities>): void {
  for (const key of ['stableBackingIdentity', 'idempotentReserve', 'authenticatedLookup',
    'leaseFencing', 'independentAudit', 'verifiedRelease', 'kernelHolderWitness'] as const) {
    if (c[key] !== true) throw new Error('B03_UNPROVEN_CAPABILITY:' + key);
  }
}
