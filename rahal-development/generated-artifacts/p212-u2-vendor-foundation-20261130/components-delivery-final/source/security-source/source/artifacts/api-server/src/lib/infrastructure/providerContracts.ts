/** Reuse existing product ports rather than duplicate authentication, maps or
 * AI policy. SDK clients and external subject IDs stay in infrastructure. */
export type { MapProvider as MapsPort } from '../mapProviders';
export type { AIProvider as GroundedExtractionPort } from '../aiGrounding';

export interface IdentitySessionPort {
  /** An already resolved RAHAL owner ID, never an external subject ID. Existing
   * Clerk authentication and identity/history remain authoritative and intact. */
  resolveOwner(sessionProof: string): Promise<{ ownerId: string } | null>;
  revokeSessions(ownerId: string, operationId: string): Promise<'CONFIRMED' | 'UNKNOWN'>;
}
export interface NotificationPort {
  send(input: { operationId: string; recipientOwnerId: string; templateId: string;
    parameters: Readonly<Record<string, string>> }): Promise<{
      status: 'ACCEPTED' | 'CONFIRMED' | 'UNKNOWN'; evidenceId: string | null;
    }>;
  lookup(operationId: string): Promise<{ status: 'CONFIRMED' | 'UNKNOWN'; evidenceId: string | null }>;
}
export interface ConsistentBackupPort {
  readonly engine: 'POSTGRESQL' | 'SQLITE_SAME_ENGINE';
  export(operationId: string): Promise<{
    manifestSHA256: string; logicalBackupId: string; consistencyEvidenceId: string;
  }>;
  restoreDrill(logicalBackupId: string, isolatedTargetId: string): Promise<{
    status: 'VERIFIED' | 'UNKNOWN'; parityEvidenceId: string | null;
  }>;
}
/** Declarative preparation, NOT cloud conformance results or enabled adapters. */
export const PROVIDER_EVALUATION = Object.freeze({
  relational: {
    cloudSql: 'POSTGRESQL_TRANSPORT_SEPARATE_FROM_POOL',
    supabaseDirect: 'DIRECT', supabaseSession: 'SESSION_POOLER',
    supabaseTransaction: 'TRANSACTION_POOLER_NO_SESSION_OR_PREPARED_REQUIREMENTS',
    awsRds: 'POSTGRESQL_WITH_EXPLICIT_PROXY_MODE',
  },
  objects: {
    r2: 'EXISTING_ADAPTER_ONLY_NO_S3_OBJECT_LOCK_ASSUMPTION',
    s3: 'INTERFACE_READY_CONFORMANCE_REQUIRED',
    gcs: 'EXISTING_REPLIT_GCS_HANDLE_NOT_CLOUD_DEPLOYMENT_APPROVAL',
    supabase: 'INTERFACE_READY_CONFORMANCE_REQUIRED',
  },
  block: { gcpPersistentDisk: 'EXTERNAL_AUTHORITY_REQUIRED', awsEbs: 'EXTERNAL_AUTHORITY_REQUIRED' },
  evidence: { gcs: 'RETENTION_AND_CAS_CONFORMANCE_REQUIRED', s3: 'RETENTION_AND_CAS_CONFORMANCE_REQUIRED',
    r2: 'NATIVE_RETENTION_API_EVALUATION_REQUIRED' },
});
