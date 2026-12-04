/** Non-destructive preparation/reconciliation. No Root destructor, provider
 * release method, terminal capability or second ledger is exposed here. */
import {
  canonicalEvidence, decodeSettlement, encodeSettlement, requireSettlement,
  settlementHash, signaturePayload, SETTLEMENT_PHASES, validateSettlementScope,
  type EvidenceObject, type SettlementPhase, type SettlementRecord,
} from './rootSettlementCodec.node.ts';

export interface SettlementHead {
  readonly hash: string; readonly sequence: string;
  readonly fenceId: string; readonly fenceEpoch: string;
  readonly authorityId: string;
}
export interface SettlementCarrier {
  readonly mode: 'PRODUCTION_INTERFACE' | 'DEVELOPMENT_ONLY';
  readHead(): Promise<SettlementHead>;
  original(hash: string): Promise<Uint8Array | null>;
  lookup(operationId: string, phase: SettlementPhase): Promise<Uint8Array | null>;
  /** Atomic expected-head comparison and append; ambiguous outcome must throw.
   * An implementation may never turn an uncertain append into "not found". */
  append(expected: SettlementHead, original: Uint8Array): Promise<void>;
}
export interface SettlementTrust {
  verifyHead(head: SettlementHead, scope: EvidenceObject): Promise<boolean>;
  verifySignature(record: SettlementRecord, payload: Uint8Array): Promise<boolean>;
  /** Includes independent carrier location/custody, R39 reservation, freshness,
   * checkpoint/noninitialization, all-holder witness and original provider bytes.
   * Strings/hashes in the record do not authenticate any of those facts. */
  verifyPrerequisites(record: SettlementRecord): Promise<boolean>;
}
export interface SettlementWorkspace {
  /** Must join the existing R39 authority before buffer/codec/transport effects.
   * Failure or uncertainty retains the original hold; never refund here. */
  use<T>(purpose: 'SETTLEMENT_PREPARE' | 'SETTLEMENT_RECOVER',
    operation: () => Promise<T>): Promise<T>;
}
function same(a: unknown, b: unknown) { return JSON.stringify(a) === JSON.stringify(b); }
function headMatches(r: SettlementRecord, h: SettlementHead) {
  return r.head.authorityId === h.authorityId && r.head.expectedHeadHash === h.hash &&
    r.head.previousHeadHash === h.hash && r.head.fenceId === h.fenceId &&
    r.head.fenceEpoch === h.fenceEpoch && BigInt(r.sequence) === BigInt(h.sequence) + 1n;
}
function validHead(h: SettlementHead) {
  requireSettlement(Object.keys(h).sort().join(',') === 'authorityId,fenceEpoch,fenceId,hash,sequence' &&
    Object.values(h).every(v => typeof v === 'string') &&
    /^[a-f0-9]{64}$/.test(h.hash) &&
    /^(0|[1-9][0-9]{0,19})$/.test(h.sequence) &&
    BigInt(h.sequence) < (1n << 64n) &&
    /^[1-9][0-9]{0,19}$/.test(h.fenceEpoch) &&
    BigInt(h.fenceEpoch) < (1n << 64n) &&
    /^[A-Za-z0-9._:/-]{1,128}$/.test(h.fenceId) &&
    /^[A-Za-z0-9._:/-]{1,128}$/.test(h.authorityId), 'HEAD');
}
export class RootSettlementRecovery {
  private readonly carrier: SettlementCarrier;
  private readonly trust: SettlementTrust;
  private readonly workspace: SettlementWorkspace;
  constructor(carrier: SettlementCarrier, trust: SettlementTrust, workspace: SettlementWorkspace) {
    this.carrier = carrier; this.trust = trust; this.workspace = workspace;
  }
  /** Production interface intentionally cannot write evidence or enable release.
   * The isolated adapter exercises the SAME validation/state/replay path. */
  prepare(original: Uint8Array, minimumHead: SettlementHead) {
    return this.workspace.use('SETTLEMENT_PREPARE', async () => {
      const floor = Object.freeze({ ...minimumHead });
      const bytes = Uint8Array.from(original), r = decodeSettlement(bytes), expectedHash = settlementHash(bytes);
      await this.authenticate(r);
      const h = await this.current(r.scope, floor);
      const existing = await this.carrier.lookup(r.operationId, r.phase);
      if (existing) {
        requireSettlement(settlementHash(existing) === settlementHash(bytes), 'DUPLICATE_CONFLICT_QUARANTINE');
        const verifiedHead = await this.replayThrough(r, bytes, h);
        return { disposition: 'ALREADY_RECORDED' as const, hash: settlementHash(bytes), head: verifiedHead };
      }
      requireSettlement(headMatches(r, h), 'STALE_HEAD_OR_FENCE');
      if (r.phase === 'INTENT') {
        // This is the Root-scoped carrier head, not an invitation to issue a
        // second release operation after an ambiguous first operation.
        requireSettlement(await this.carrier.original(h.hash) === null, 'EXISTING_INTENT_RECONCILE_ORIGINAL_OPERATION');
      }
      await this.predecessor(r);
      requireSettlement(this.carrier.mode === 'DEVELOPMENT_ONLY', 'PRODUCTION_ACTIVATION_NOT_AUTHORIZED');
      try { await this.carrier.append(h, bytes); }
      catch {
        // Never create another operation or infer a release from transport ACK.
        const found = await this.carrier.lookup(r.operationId, r.phase);
        requireSettlement(found && settlementHash(found) === settlementHash(bytes), 'APPEND_OUTCOME_UNKNOWN');
      }
      requireSettlement(settlementHash(bytes) === expectedHash, 'CARRIER_MUTATED_ORIGINAL');
      const found = await this.carrier.lookup(r.operationId, r.phase);
      requireSettlement(found && settlementHash(found) === settlementHash(bytes), 'ORIGINAL_BYTES_UNCONFIRMED');
      const after = await this.current(r.scope, h);
      const verifiedHead = await this.replayThrough(r, bytes, after);
      return { disposition: 'RECORDED_DEVELOPMENT_ONLY' as const, hash: settlementHash(bytes), head: verifiedHead };
    });
  }
  reconcile(operationId: string, phase: SettlementPhase, scope: EvidenceObject, minimumHead: SettlementHead) {
    return this.workspace.use('SETTLEMENT_RECOVER', async () => {
      const floor = Object.freeze({ ...minimumHead }), expectedScope = Object.freeze({ ...scope });
      validateSettlementScope(expectedScope);
      requireSettlement(/^[A-Za-z0-9._:/-]{1,128}$/.test(operationId) &&
        SETTLEMENT_PHASES.includes(phase), 'OPERATION_ID_OR_PHASE');
      const head = await this.current(expectedScope, floor);
      const bytes = await this.carrier.lookup(operationId, phase);
      if (!bytes) return { disposition: 'UNKNOWN_RETAIN_ALL' as const, head };
      const record = decodeSettlement(bytes);
      requireSettlement(record.operationId === operationId && record.phase === phase &&
        canonicalEvidence(record.scope) === canonicalEvidence(expectedScope), 'CROSS_SCOPE_REPLAY');
      const verifiedHead = await this.replayThrough(record, bytes, head);
      return { disposition: 'VERIFIED_NONDESTRUCTIVE_REPLAY' as const,
        record, hash: settlementHash(bytes), head: verifiedHead, terminalAuthorization: false as const };
    });
  }
  private async authenticate(r: SettlementRecord) {
    requireSettlement(await this.trust.verifySignature(r, signaturePayload(r)), 'SIGNATURE');
    requireSettlement(await this.trust.verifyPrerequisites(r), 'PREREQUISITES');
  }
  private async current(scope: EvidenceObject, minimum: SettlementHead) {
    validHead(minimum);
    const h = Object.freeze({ ...await this.carrier.readHead() });
    validHead(h);
    requireSettlement(await this.trust.verifyHead(h, scope), 'HEAD_AUTHENTICATION');
    requireSettlement(h.authorityId === minimum.authorityId &&
      BigInt(h.sequence) >= BigInt(minimum.sequence) &&
      BigInt(h.fenceEpoch) >= BigInt(minimum.fenceEpoch), 'ROLLBACK');
    if (h.sequence === minimum.sequence)
      requireSettlement(h.hash === minimum.hash, 'HEAD_EQUIVOCATION');
    if (h.fenceEpoch === minimum.fenceEpoch)
      requireSettlement(h.fenceId === minimum.fenceId, 'FENCE_EQUIVOCATION');
    return h;
  }
  private async predecessor(r: SettlementRecord) {
    const index = SETTLEMENT_PHASES.indexOf(r.phase);
    if (index === 0) {
      requireSettlement(r.previousEvidenceHash === 'GENESIS', 'INTENT_PREDECESSOR');
      return;
    }
    const bytes = await this.carrier.lookup(r.operationId, SETTLEMENT_PHASES[index - 1]);
    requireSettlement(bytes, 'PREDECESSOR_MISSING');
    const previous = decodeSettlement(bytes);
    await this.authenticate(previous);
    requireSettlement(previous.phase === SETTLEMENT_PHASES[index - 1] &&
      previous.operationId === r.operationId && settlementHash(bytes) === r.previousEvidenceHash &&
      r.head.previousHeadHash === r.previousEvidenceHash &&
      BigInt(previous.sequence) + 1n === BigInt(r.sequence), 'PREDECESSOR_SEQUENCE');
    requireSettlement(canonicalEvidence(previous.scope) === canonicalEvidence(r.scope) &&
      canonicalEvidence(previous.checkpoint) === canonicalEvidence(r.checkpoint) &&
      canonicalEvidence(previous.carrier) === canonicalEvidence(r.carrier), 'CROSS_SCOPE_TRANSITION');
    for (const key of ['providerId', 'volumeId', 'reservationId', 'releaseOperationId', 'reservationEvidenceHash'])
      requireSettlement(same(previous.provider[key], r.provider[key]), 'PROVIDER_IDENTITY_CHANGED');
    if (previous.phase === 'PROVIDER_RELEASED')
      requireSettlement(canonicalEvidence(previous.provider) === canonicalEvidence(r.provider), 'RELEASE_CHANGED');
    requireSettlement(previous.head.fenceId === r.head.fenceId &&
      previous.head.fenceEpoch === r.head.fenceEpoch, 'FENCE_CHANGED');
  }
  private async replayThrough(r: SettlementRecord, bytes: Uint8Array, floor: SettlementHead): Promise<SettlementHead> {
    await this.authenticate(r);
    await this.predecessor(r);
    const index = SETTLEMENT_PHASES.indexOf(r.phase);
    // Bounded four-record proof, not unbounded journal materialization.
    let minimum = floor;
    if (index > 0) {
      const prior = await this.carrier.lookup(r.operationId, SETTLEMENT_PHASES[index - 1]);
      requireSettlement(prior, 'PREDECESSOR_MISSING');
      minimum = await this.replayThrough(decodeSettlement(prior), prior, minimum);
    }
    const h = await this.current(r.scope, minimum);
    requireSettlement(h.authorityId === r.head.authorityId &&
      h.fenceId === r.head.fenceId && h.fenceEpoch === r.head.fenceEpoch, 'STALE_FENCE');
    const original = await this.carrier.original(settlementHash(bytes));
    requireSettlement(original && settlementHash(original) === settlementHash(bytes), 'ORIGINAL_BYTES_UNCONFIRMED');
    requireSettlement(BigInt(h.sequence) >= BigInt(r.sequence), 'UNCOMMITTED_RECORD');
    // Walk at most this operation's remaining phases to authenticate membership,
    // not merely a numerically higher unrelated/rolled-back head.
    let hash = settlementHash(bytes), sequence = BigInt(r.sequence);
    for (let i = index + 1; hash !== h.hash && i < SETTLEMENT_PHASES.length; i++) {
      const next = await this.carrier.lookup(r.operationId, SETTLEMENT_PHASES[i]);
      requireSettlement(next, 'HEAD_MEMBERSHIP_UNKNOWN');
      const record = decodeSettlement(next);
      await this.authenticate(record); await this.predecessor(record);
      requireSettlement(record.previousEvidenceHash === hash, 'HEAD_MEMBERSHIP_UNKNOWN');
      hash = settlementHash(next); sequence = BigInt(record.sequence);
    }
    requireSettlement(hash === h.hash && sequence === BigInt(h.sequence), 'HEAD_MEMBERSHIP_UNKNOWN');
    return h;
  }
}
