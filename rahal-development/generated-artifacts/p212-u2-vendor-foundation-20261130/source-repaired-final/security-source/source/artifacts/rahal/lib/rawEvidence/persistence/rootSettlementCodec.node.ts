/** Approved independent envelope, NOT a frozen-journal record or R39 grant.
 * Bounded logical encoding does not establish physical V8/allocator maxima. */
import { createHash } from 'node:crypto';

export type EvidenceObject = { readonly [key: string]: EvidenceValue };
export type EvidenceValue = string | boolean | EvidenceObject;
export const SETTLEMENT_LIMIT = 65_536;
export const SETTLEMENT_PHASES = ['INTENT', 'LOCAL_RETIRED', 'PROVIDER_RELEASED', 'SETTLED'] as const;
export type SettlementPhase = typeof SETTLEMENT_PHASES[number];
export type SettlementRecord = EvidenceObject & {
  format: 'RAHAL_R39_ROOT_SETTLEMENT_EVIDENCE'; version: '1';
  phase: SettlementPhase; operationId: string; sequence: string;
  previousEvidenceHash: string; scope: EvidenceObject; checkpoint: EvidenceObject;
  head: EvidenceObject; carrier: EvidenceObject; holders: EvidenceObject;
  provider: EvidenceObject; authentication: EvidenceObject;
};
const HASH = /^[a-f0-9]{64}$/;
const ID = /^[A-Za-z0-9._:/-]{1,128}$/;
const UINT = /^(0|[1-9][0-9]*)$/;
const MAX = 18_446_744_073_709_551_615n;
export function requireSettlement(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('ROOT_SETTLEMENT_' + reason);
}
function object(v: unknown): asserts v is Record<string, unknown> {
  requireSettlement(v !== null && typeof v === 'object' &&
    !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype, 'OBJECT');
  for (const descriptor of Object.values(Object.getOwnPropertyDescriptors(v))) {
    requireSettlement('value' in descriptor && descriptor.enumerable, 'DATA_PROPERTIES');
  }
  requireSettlement(Object.getOwnPropertySymbols(v).length === 0, 'SYMBOL');
}
function closed(v: unknown, fields: string): asserts v is Record<string, unknown> {
  object(v);
  requireSettlement(Object.keys(v).sort().join(',') === fields.split(' ').sort().join(','), 'FIELDS');
}
function text(v: unknown, re: RegExp) {
  requireSettlement(typeof v === 'string' && re.test(v), 'STRING');
}
function uint(v: unknown, nonzero = false) {
  text(v, UINT);
  requireSettlement((v as string).length <= 20, 'UINT64');
  const n = BigInt(v as string);
  requireSettlement(n <= MAX && (!nonzero || n > 0n), 'UINT64');
}
function members(v: Record<string, unknown>, fields: string, kind: 'hash' | 'id' | 'uint') {
  for (const key of fields.split(' ')) {
    if (kind === 'uint') uint(v[key], true);
    else text(v[key], kind === 'hash' ? HASH : ID);
  }
}
export function validateSettlementScope(scope: unknown): asserts scope is EvidenceObject {
  closed(scope, 'systemId environmentId namespaceId generation epoch rootReservationId rootObjectId rootDevice rootInode rootMountId parentDevice parentInode parentMountId sourcePlanHash sourceManifestHash runtimeHash engineHash');
  members(scope, 'systemId environmentId namespaceId', 'id');
  members(scope, 'generation epoch rootReservationId', 'uint');
  for (const key of 'rootObjectId rootDevice rootInode rootMountId parentDevice parentInode parentMountId'.split(' '))
    uint(scope[key]);
  members(scope, 'sourcePlanHash sourceManifestHash runtimeHash engineHash', 'hash');
}
export function validateSettlement(v: unknown): asserts v is SettlementRecord {
  closed(v, 'format version phase operationId sequence previousEvidenceHash scope checkpoint head carrier holders provider authentication');
  requireSettlement(v.format === 'RAHAL_R39_ROOT_SETTLEMENT_EVIDENCE' && v.version === '1', 'VERSION');
  requireSettlement(SETTLEMENT_PHASES.includes(v.phase as SettlementPhase), 'PHASE');
  text(v.operationId, ID); uint(v.sequence, true);
  requireSettlement(v.previousEvidenceHash === 'GENESIS' && v.phase === 'INTENT' ||
    typeof v.previousEvidenceHash === 'string' && HASH.test(v.previousEvidenceHash), 'PREDECESSOR_HASH');
  validateSettlementScope(v.scope);
  object(v.checkpoint);
  if (v.checkpoint.kind === 'ACCEPTED') {
    closed(v.checkpoint, 'kind baseSequence baseHash referenceSequence referenceHash resourceSequence');
    members(v.checkpoint, 'baseSequence referenceSequence resourceSequence', 'uint');
    members(v.checkpoint, 'baseHash referenceHash', 'hash');
  } else {
    closed(v.checkpoint, 'kind nonInitializationEvidenceId nonInitializationEvidenceHash');
    requireSettlement(v.checkpoint.kind === 'NEVER_BOOTSTRAPPED', 'CHECKPOINT');
    text(v.checkpoint.nonInitializationEvidenceId, ID); text(v.checkpoint.nonInitializationEvidenceHash, HASH);
  }
  closed(v.head, 'authorityId previousHeadHash expectedHeadHash fenceId fenceEpoch');
  members(v.head, 'authorityId fenceId', 'id');
  members(v.head, 'previousHeadHash expectedHeadHash', 'hash'); uint(v.head.fenceEpoch, true);
  closed(v.carrier, 'authorityId objectId reservationId reservationEvidenceHash');
  text(v.carrier.authorityId, ID); members(v.carrier, 'objectId reservationId', 'uint');
  text(v.carrier.reservationEvidenceHash, HASH);
  if (v.phase === 'INTENT') {
    closed(v.holders, 'kind'); requireSettlement(v.holders.kind === 'PENDING', 'HOLDERS');
  } else {
    closed(v.holders, 'kind witnessId witnessHash verifierId verifierSourceHash queryHash admissionFenceId admissionFenceEpoch');
    requireSettlement(v.holders.kind === 'VERIFIED', 'HOLDERS');
    members(v.holders, 'witnessId verifierId admissionFenceId', 'id');
    members(v.holders, 'witnessHash verifierSourceHash queryHash', 'hash');
    uint(v.holders.admissionFenceEpoch, true);
    requireSettlement(v.holders.admissionFenceId === v.head.fenceId &&
      v.holders.admissionFenceEpoch === v.head.fenceEpoch, 'HOLDER_FENCE');
  }
  const released = v.phase === 'PROVIDER_RELEASED' || v.phase === 'SETTLED';
  closed(v.provider, 'kind providerId volumeId reservationId releaseOperationId reservationEvidenceHash' +
    (released ? ' releaseEvidenceId releaseEvidenceHash verificationEvidenceId verificationEvidenceHash' : ''));
  requireSettlement(v.provider.kind === (released ? 'VERIFIED_RELEASE' : 'PENDING'), 'PROVIDER');
  members(v.provider, 'providerId volumeId releaseOperationId', 'id');
  uint(v.provider.reservationId, true); text(v.provider.reservationEvidenceHash, HASH);
  if (released) {
    members(v.provider, 'releaseEvidenceId verificationEvidenceId', 'id');
    members(v.provider, 'releaseEvidenceHash verificationEvidenceHash', 'hash');
  }
  closed(v.authentication, 'issuerId keyId algorithmId signatureEvidenceId');
  members(v.authentication, 'issuerId keyId algorithmId signatureEvidenceId', 'id');
}
/** ASCII-only closed schema means UTF-16 and RFC8785 property order agree.
 * JSON.stringify is used only on validated strings, never arbitrary toJSON. */
export function canonicalEvidence(v: EvidenceValue): string {
  if (typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v);
  return '{' + Object.keys(v).sort().map(k =>
    JSON.stringify(k) + ':' + canonicalEvidence(v[k])).join(',') + '}';
}
export function encodeSettlement(v: SettlementRecord): Uint8Array {
  validateSettlement(v);
  const text = canonicalEvidence(v);
  requireSettlement(text.length <= SETTLEMENT_LIMIT && /^[\x00-\x7f]*$/.test(text), 'ENCODING_LIMIT');
  return Buffer.from(text, 'utf8');
}
function freeze(v: EvidenceValue): void {
  if (typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); }
}
export function decodeSettlement(bytes: Uint8Array): SettlementRecord {
  requireSettlement(bytes.byteLength > 0 && bytes.byteLength <= SETTLEMENT_LIMIT, 'ENCODING_LIMIT');
  requireSettlement(bytes.every(n => n < 128), 'ASCII');
  const text = Buffer.from(bytes).toString('utf8');
  const v: unknown = JSON.parse(text);
  validateSettlement(v);
  // This also rejects duplicate keys, escapes, whitespace and numeric spellings
  // that JSON.parse itself would otherwise silently normalize.
  requireSettlement(canonicalEvidence(v) === text, 'NONCANONICAL');
  freeze(v);
  return v;
}
export function settlementHash(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}
export function signaturePayload(record: SettlementRecord): Uint8Array {
  validateSettlement(record);
  const { signatureEvidenceId: _, ...authentication } = record.authentication;
  return Buffer.from(canonicalEvidence({ ...record, authentication }), 'utf8');
}
