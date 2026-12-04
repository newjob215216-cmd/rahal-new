import type { CaptureEvent, RawObservation, RawScope } from './contracts.ts';

/** Semantics only. No repository, queue, persistence or receipt issuer exists here. */
export type DurableReceipt = Readonly<{
  recordId: string;
  repositoryCommitId: string;
  rideAppendOrdinal: number;
  encodedByteLength: number;
}>;
export type RejectionCode = 'STALE_SCOPE' | 'SESSION_CLOSED' | 'IDENTITY_COLLISION'
  | 'QUOTA_EXCEEDED' | 'QUEUE_FULL' | 'STORAGE_UNAVAILABLE' | 'UNSUPPORTED_VERSION';
export type SinkResult =
  /** Only after the future repository's documented commit boundary succeeds. */
  | Readonly<{ status: 'DURABLY_COMMITTED'; receipt: DurableReceipt }>
  /** Same identity AND same encoded content previously committed; never overwrite. */
  | Readonly<{ status: 'ALREADY_DURABLY_COMMITTED'; receipt: DurableReceipt }>
  /** Volatile acceptance is not persisted evidence and carries no durable receipt. */
  | Readonly<{ status: 'ACCEPTED_NOT_DURABLE'; recordId: string }>
  | Readonly<{ status: 'REJECTED'; recordId: string; code: RejectionCode }>;
export type CaptureLease = Readonly<{
  scope: RawScope;
  acquisitionSessionId: string;
  streamId: string;
}>;
export interface RawEvidenceSink {
  /** A future implementation must fence scope/session and reject ID/content collisions. */
  appendObservation(lease: CaptureLease, observation: RawObservation): Promise<SinkResult>;
  appendCaptureEvent(lease: CaptureLease, event: CaptureEvent): Promise<SinkResult>;
}
