/** Non-destructive migration orchestration over injected adapters. It performs
 * no data migration, cutover, provider retirement or live database access by
 * itself. A transition requires independently verified exact-manifest evidence. */
import { createHash } from 'node:crypto';
export const MIGRATION_PHASES = ['EXPORT', 'VALIDATE', 'IMPORT', 'VERIFY', 'SHADOW_READ',
  'COMPARE', 'CONTROLLED_CUTOVER', 'OLD_PROVIDER_READ_ONLY', 'RESTORE_DRILL', 'VERIFIED_RETIREMENT'] as const;
export type MigrationPhase = typeof MIGRATION_PHASES[number];
export interface MigrationItem {
  logicalObjectId: string; aggregateId: string; logicalPath: string;
  sourceProvider: string; destinationProvider: string;
  byteSize: string; contentType: string; sha256: string;
  encryption: { mode: 'PROVIDER_MANAGED' | 'CUSTOMER_MANAGED'; metadataReference: string };
  retention: { basisReference: string | null; expiresAt: string | null; legalHold: boolean };
  versionIdentity: string;
  ownershipPrivacy: { ownerId: string; classification: 'PRIVATE' | 'PUBLIC' | 'RESTRICTED' };
  exportSequence: string; migrationId: string;
  verificationStatus: 'EXPORTED' | 'VERIFIED';
  consistency: 'OBJECT' | 'POSTGRESQL_EXPORT' | 'SQLITE_NATIVE_BACKUP';
}
export interface MigrationManifest {
  format: 'RAHAL_PORTABLE_MIGRATION_V1'; migrationId: string;
  rollbackWindowEndsAt: string; items: readonly MigrationItem[];
}
export interface MigrationEvidence {
  migrationId: string; phase: MigrationPhase; manifestSHA256: string;
  previousEvidenceSHA256: string | null; evidenceSHA256: string;
  parityVerified: boolean; restoreVerified: boolean;
  oldProviderAvailable: boolean; oldProviderReadOnly: boolean;
}
const ID = /^[A-Za-z0-9._:-]{1,128}$/;
const HASH = /^[a-f0-9]{64}$/;
const date = (v: string) => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v) &&
  Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v;
function requireMigration(ok: unknown): asserts ok {
  if (!ok) throw Error('MIGRATION_INVALID_OR_UNVERIFIED');
}
function canonical(value: unknown): string {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  requireMigration(typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype);
  const obj = value as Record<string, unknown>;
  return '{' + Object.keys(obj).sort().map(k => JSON.stringify(k) + ':' + canonical(obj[k])).join(',') + '}';
}
function exact(v: object, keys: string) {
  requireMigration(Object.getPrototypeOf(v) === Object.prototype &&
    Object.keys(v).sort().join(',') === keys.split(' ').sort().join(',') &&
    Object.getOwnPropertySymbols(v).length === 0 &&
    Object.values(Object.getOwnPropertyDescriptors(v)).every(d => 'value' in d && d.enumerable));
}
export function migrationManifestHash(m: MigrationManifest): string {
  exact(m, 'format migrationId rollbackWindowEndsAt items');
  requireMigration(m.format === 'RAHAL_PORTABLE_MIGRATION_V1' && ID.test(m.migrationId) &&
    date(m.rollbackWindowEndsAt) && Array.isArray(m.items) && m.items.length > 0 && m.items.length <= 10_000);
  const ids = new Set<string>();
  for (const i of m.items) {
    exact(i, 'logicalObjectId aggregateId logicalPath sourceProvider destinationProvider byteSize contentType sha256 encryption retention versionIdentity ownershipPrivacy exportSequence migrationId verificationStatus consistency');
    requireMigration([i.logicalObjectId, i.aggregateId, i.sourceProvider, i.destinationProvider, i.versionIdentity]
      .every(v => typeof v === 'string' && ID.test(v)) && !ids.has(i.logicalObjectId) &&
      i.sourceProvider !== i.destinationProvider && i.migrationId === m.migrationId);
    ids.add(i.logicalObjectId);
    requireMigration(/^(0|[1-9][0-9]{0,19})$/.test(i.byteSize) && BigInt(i.byteSize) < (1n << 64n) &&
      /^[1-9][0-9]{0,19}$/.test(i.exportSequence) && BigInt(i.exportSequence) < (1n << 64n) &&
      HASH.test(i.sha256) && i.contentType.length <= 128 && /^[\w.+-]+\/[\w.+-]+$/.test(i.contentType));
    requireMigration(i.logicalPath.length <= 1_024 && /^\/[A-Za-z0-9._/-]+$/.test(i.logicalPath) &&
      !i.logicalPath.split('/').some((p: string) => p === '..' || p === '.') &&
      ['OBJECT', 'POSTGRESQL_EXPORT', 'SQLITE_NATIVE_BACKUP'].includes(i.consistency) &&
      ['EXPORTED', 'VERIFIED'].includes(i.verificationStatus));
    // Active SQLite files must be exported by the native consistent backup
    // contract, not copied as arbitrary independently versioned objects.
    requireMigration(!/(?:(?:\.sqlite(?:3)?|\.db)(?:-wal|-shm)?|\/(?:MAIN|WAL|SHM)|-(?:wal|shm))$/i.test(i.logicalPath) ||
      i.consistency === 'SQLITE_NATIVE_BACKUP');
    exact(i.encryption, 'mode metadataReference'); exact(i.retention, 'basisReference expiresAt legalHold');
    exact(i.ownershipPrivacy, 'ownerId classification');
    requireMigration(['PROVIDER_MANAGED', 'CUSTOMER_MANAGED'].includes(i.encryption.mode) &&
      ID.test(i.encryption.metadataReference) && ID.test(i.ownershipPrivacy.ownerId) &&
      ['PRIVATE', 'PUBLIC', 'RESTRICTED'].includes(i.ownershipPrivacy.classification) &&
      typeof i.retention.legalHold === 'boolean' &&
      (i.retention.basisReference === null || ID.test(i.retention.basisReference)) &&
      (i.retention.expiresAt === null || date(i.retention.expiresAt)));
  }
  return createHash('sha256').update(canonical(m)).digest('hex');
}
export interface MigrationJournal {
  /** Implementations need durable, authenticated CAS in production. The local
   * test adapter below this boundary is never promoted to migration authority. */
  read(migrationId: string): Promise<readonly MigrationEvidence[]>;
  append(expectedHash: string | null, evidence: MigrationEvidence): Promise<void>;
}
export interface MigrationVerifier {
  verify(evidence: MigrationEvidence): Promise<boolean>;
}
export class PortableMigration {
  private readonly manifestHash: string;
  private readonly migrationId: string;
  private readonly rollbackWindowEndsAt: string;
  constructor(manifest: MigrationManifest, private journal: MigrationJournal,
    private verifier: MigrationVerifier, private mode: 'SYNTHETIC_ONLY' | 'PRODUCTION_INTERFACE') {
    this.manifestHash = migrationManifestHash(manifest); this.migrationId = manifest.migrationId;
    this.rollbackWindowEndsAt = manifest.rollbackWindowEndsAt;
  }
  private async verify(r: MigrationEvidence, phase: number, previous: string | null) {
    exact(r, 'migrationId phase manifestSHA256 previousEvidenceSHA256 evidenceSHA256 parityVerified restoreVerified oldProviderAvailable oldProviderReadOnly');
    requireMigration(r.migrationId === this.migrationId && r.phase === MIGRATION_PHASES[phase] &&
      r.manifestSHA256 === this.manifestHash && r.previousEvidenceSHA256 === previous && HASH.test(r.evidenceSHA256) &&
      [r.parityVerified, r.restoreVerified, r.oldProviderAvailable, r.oldProviderReadOnly].every(v => typeof v === 'boolean') &&
      await this.verifier.verify(r));
    requireMigration(r.oldProviderAvailable &&
      (phase < 5 || r.parityVerified) &&
      (phase < 7 || r.oldProviderReadOnly) && (phase < 8 || r.restoreVerified));
  }
  async record(evidence: MigrationEvidence) {
    // Snapshot before any callback: caller/adapter mutation cannot change what
    // is checked, persisted or compared after asynchronous verification.
    const r = Object.freeze({ ...evidence });
    const history = (await this.journal.read(this.migrationId)).map(x => Object.freeze({ ...x }));
    requireMigration(history.length <= MIGRATION_PHASES.length);
    let previous: string | null = null;
    for (let i = 0; i < history.length; i++) { await this.verify(history[i], i, previous); previous = history[i].evidenceSHA256; }
    const existing = history.find(x => x.phase === r.phase);
    if (existing) {
      requireMigration(canonical(existing) === canonical(r)); return 'ALREADY_RECORDED' as const;
    }
    await this.verify(r, history.length, previous);
    if (history.length >= 6 && this.mode !== 'SYNTHETIC_ONLY')
      throw Error('MIGRATION_PRODUCTION_CUTOVER_NOT_AUTHORIZED');
    if (r.phase === 'VERIFIED_RETIREMENT') {
      // Recording readiness is not deleting the old provider. The actual
      // restore proof, rollback window and lawful-retention review stay separate.
      requireMigration(!Number.isNaN(Date.parse(this.rollbackWindowEndsAt)));
    }
    try { await this.journal.append(previous, r); }
    catch {
      const original = (await this.journal.read(this.migrationId)).find(x => x.phase === r.phase);
      requireMigration(original && canonical(original) === canonical(r));
    }
    const original = (await this.journal.read(this.migrationId)).find(x => x.phase === r.phase);
    requireMigration(original && canonical(original) === canonical(r));
    return 'RECORDED_NONDESTRUCTIVE_EVIDENCE' as const;
  }
}
