import { createHash } from 'node:crypto';
import { insist, scopeKey, reduceInvocation, validateInvocationState, invocationProjectionImage, permitFactsImage,
  validatePermitFacts, validateRecordFacts,
  type InvocationProjection, type InvocationEvent, type ReductionFacts, type PermitFacts, type RecordFacts,
  type Access, type Barrier, type Inspection } from './model.ts';
import { equalBytes } from './transport.ts';
import { receipt, Repository } from './repository.ts';
import { persistentRows, type Tx } from './store.ts';
import { Buffer } from 'node:buffer';

export type ReplayEntry = Readonly<{ event: InvocationEvent; facts: ReductionFacts }>;
/**
 * Read-only reconstruction from P0, not a comparison of supplied head images.
 * Shares the legal transition function with Core; independently walks history,
 * detects duplicate positions/IDs, compares all 42 fields and checks final bindings.
 * Snapshot rows are data, not a claim of native consistency/authority.
 */
export function verifyInvocationReplay(
  entries: readonly ReplayEntry[], ledger: InvocationProjection,
  snapshot: Readonly<{ permits: readonly PermitFacts[]; records: readonly RecordFacts[] }>,
): { ok: true; events: number; projection: InvocationProjection } | { ok: false; index: number; code: string } {
  let index = -1;
  try {
    validateInvocationState(ledger);
    insist(entries.length > 0, 'MISSING_ADMISSION_HISTORY');
    const ids = new Set<string | number | null>();
    const ownersSeen = new Map<string, PermitFacts>(), recordsSeen = new Map<string, RecordFacts>();
    let projection: InvocationProjection | null = null;
    for (index = 0; index < entries.length; index++) {
      const { event, facts } = entries[index];
      insist(event.event_no === index + 1 && !ids.has(event.event_id), 'DIVERGENT_JOURNAL_POSITION');
      ids.add(event.event_id);
      if (event.evidence_invocation_id === ledger.id) {
        const original = entries[(event.evidence_event_no as number) - 1]?.event;
        insist(original && (event.evidence_event_no as number) <= index
          && facts.history?.some(x => x.event_id === original.event_id
            && JSON.stringify(x) === JSON.stringify(original)), 'DIVERGENT_HISTORY_REFERENCE');
      }
      projection = reduceInvocation(projection, event, facts);
      for (const p of [facts.permit, facts.attemptPermit]) {
        if (!p) continue;
        validatePermitFacts(p);
        insist(p.session_id === ledger.session_id && p.stream_id === ledger.stream_id, 'HISTORICAL_OWNER_DIVERGENCE');
        const old = ownersSeen.get(p.id as string);
        if (old) for (const k of ['id', 'session_id', 'stream_id', 'creating_invocation_id',
          'writer_epoch', 'origin'] as const) insist(p[k] === old[k], 'HISTORICAL_OWNER_DIVERGENCE');
        ownersSeen.set(p.id as string, p);
      }
      if (facts.record) {
        const r = facts.record, old = recordsSeen.get(r.id);
        validateRecordFacts(r, facts.incarnation);
        insist(r.scope_key === ledger.scope_key && r.session_id === ledger.session_id
          && r.stream_id === ledger.stream_id, 'HISTORICAL_RECORD_DIVERGENCE');
        if (old) {
          for (const k of ['id', 'scope_key', 'session_id', 'stream_id', 'owner_permit_id',
            'sequence', 'kind', 'length', 'digest'] as const) insist(r[k] === old[k], 'HISTORICAL_RECORD_DIVERGENCE');
          insist(!(old.purged && !r.purged) && !(old.published && !r.published), 'HISTORICAL_STORAGE_REVERSAL');
          if (old.bytes && r.bytes) insist(equalBytes(old.bytes, r.bytes), 'HISTORICAL_BYTES_DIVERGENCE');
          if (old.commit_id !== null) for (const k of ['commit_id', 'ordinal', 'publication_counter'] as const) {
            insist(old[k] === r[k], 'HISTORICAL_RECEIPT_DIVERGENCE');
          }
        }
        recordsSeen.set(r.id, r);
      }
    }
    insist(projection!.failure_kind !== 'CORE_DISPATCH_PREVENTED' || projection!.settled === 1,
      'D9A_SETTLEMENT_MISSING');
    insist(invocationProjectionImage(projection!) === invocationProjectionImage(ledger), 'LEDGER_DIVERGENCE');
    const permitIds = new Set(), recordIds = new Set();
    for (const p of snapshot.permits) {
      validatePermitFacts(p);
      insist(!permitIds.has(p.id), 'DUPLICATE_FINAL_PERMIT'); permitIds.add(p.id);
    }
    for (const r of snapshot.records) {
      validateRecordFacts(r, entries[0].facts.incarnation);
      insist(!recordIds.has(r.id), 'DUPLICATE_FINAL_RECORD'); recordIds.add(r.id);
      const owner = snapshot.permits.find(p => p.id === r.owner_permit_id);
      insist(owner && owner.session_id === r.session_id && owner.stream_id === r.stream_id
        && owner.retained_record_id === r.id && owner.record_id === r.id && owner.sequence === r.sequence
        && owner.kind === r.kind && owner.candidate_length === r.length && owner.candidate_digest === r.digest
        && owner.state === r.lifecycle_state, 'FINAL_RECORD_OWNER_DIVERGENCE');
    }
    // No unsupported advance or normalization: final rows need the last evidenced image,
    // including the resolving P1 even when the Ledger names only canonical owner P0.
    for (const [id, historical] of ownersSeen) {
      const current = snapshot.permits.find(p => p.id === id);
      insist(current && permitFactsImage(current) === permitFactsImage(historical), 'FINAL_PERMIT_DIVERGENCE');
    }
    for (const [id, historical] of recordsSeen) {
      const current = snapshot.records.find(r => r.id === id);
      insist(current, 'FINAL_RECORD_DIVERGENCE');
      for (const k of ['id', 'scope_key', 'session_id', 'stream_id', 'owner_permit_id', 'sequence', 'kind',
        'length', 'digest', 'lifecycle_state', 'published', 'purged', 'commit_id', 'ordinal', 'publication_counter'] as const) {
        insist(current[k] === historical[k], 'FINAL_RECORD_DIVERGENCE');
      }
      insist(historical.bytes === null ? current.bytes === null
        : current.bytes !== null && equalBytes(historical.bytes, current.bytes), 'FINAL_BYTES_DIVERGENCE');
    }
    const owners = snapshot.permits.filter(p => p.id === ledger.canonical_permit_id);
    if (ledger.canonical_permit_id !== null) {
      // Final loader rows must obey the same 22-field contract as event facts.
      // Do not normalize a reordered/extra-field image into a valid owner.
      if (owners.length === 1) permitFactsImage(owners[0]);
      insist(owners.length === 1 && owners[0].session_id === ledger.session_id
        && owners[0].stream_id === ledger.stream_id && owners[0].record_id === ledger.candidate_record_id,
      'FINAL_OWNER_DIVERGENCE');
      const owned = ledger.resolution_relationship === 'CREATED_OWNER';
      insist(owned === (owners[0].creating_invocation_id === ledger.id), 'FINAL_CREATOR_DIVERGENCE');
      const original = ownersSeen.get(owners[0].id as string);
      insist(original && original.creating_invocation_id === owners[0].creating_invocation_id
        && original.writer_epoch === owners[0].writer_epoch && original.origin === owners[0].origin,
      'FINAL_CREATOR_DIVERGENCE');
    }
    if (ledger.canonical_record_id !== null) {
      const records = snapshot.records.filter(r => r.id === ledger.canonical_record_id);
      insist(records.length === 1, 'FINAL_RECORD_DIVERGENCE');
      const r = records[0], owner = owners[0];
      insist(r.scope_key === ledger.scope_key && r.session_id === ledger.session_id
        && r.stream_id === ledger.stream_id && r.owner_permit_id === owner.id
        && owner.retained_record_id === r.id && r.lifecycle_state === owner.state
        && r.kind === ledger.candidate_kind && r.sequence === ledger.candidate_sequence
        && r.digest === ledger.candidate_digest && r.length === ledger.candidate_length,
      'FINAL_RECORD_DIVERGENCE');
      if (ledger.receipt_record_id !== null) {
        insist(r.published === 1 && r.id === ledger.receipt_record_id && r.commit_id === ledger.receipt_commit_id
          && r.ordinal === ledger.receipt_ordinal && r.length === ledger.receipt_length, 'FINAL_RECEIPT_DIVERGENCE');
      }
      const historical = recordsSeen.get(r.id);
      insist(historical, 'FINAL_RECORD_DIVERGENCE');
      insist((r.published === 0 || r.published === 1) && (r.purged === 0 || r.purged === 1)
        && !(historical.published && !r.published) && !(historical.purged && !r.purged),
      'FINAL_STORAGE_DIVERGENCE');
      if (r.purged === 1) insist(r.bytes === null, 'FINAL_BYTES_DIVERGENCE');
      else insist(r.bytes instanceof Uint8Array && r.bytes.byteLength === r.length
        && createHash('sha256').update(r.bytes).digest('hex') === r.digest, 'FINAL_BYTES_DIVERGENCE');
      if (historical.bytes && r.bytes) insist(equalBytes(historical.bytes, r.bytes), 'FINAL_BYTES_DIVERGENCE');
      if (historical.commit_id !== null) insist(historical.commit_id === r.commit_id
        && historical.ordinal === r.ordinal && historical.publication_counter === r.publication_counter,
      'FINAL_RECEIPT_DIVERGENCE');
      if (r.published) insist(Number.isSafeInteger(r.publication_counter) && r.publication_counter! > 0
        && r.commit_id === `raw-publication:v1:${JSON.stringify([
          entries[0].facts.incarnation, r.publication_counter,
        ])}`, 'FINAL_RECEIPT_DIVERGENCE');
    }
    if (ledger.purged_discovery_event_id !== null) {
      // Discovery does not create a canonical owner or receipt on this Invocation.
      // It still binds immutable retained publication metadata in the final snapshot.
      const discovery = entries.find(x => x.event.event_id === ledger.purged_discovery_event_id)?.event;
      insist(discovery && discovery.comparison_result === 'PURGED', 'FINAL_DISCOVERY_DIVERGENCE');
      const rows = snapshot.records.filter(r => r.id === discovery.discovered_record_id);
      insist(rows.length === 1, 'FINAL_DISCOVERY_DIVERGENCE');
      const r = rows[0], historicalRecord = recordsSeen.get(r.id);
      insist(historicalRecord && r.lifecycle_state === historicalRecord.lifecycle_state
        && r.id === ledger.candidate_record_id && r.scope_key === ledger.scope_key
        && r.session_id === ledger.session_id && r.stream_id === ledger.stream_id
        && r.kind === ledger.candidate_kind && r.sequence === ledger.candidate_sequence
        && r.digest === ledger.candidate_digest && r.length === ledger.candidate_length
        && r.owner_permit_id === discovery.discovered_owner_permit_id
        && r.purged === 1 && r.bytes === null && r.published === 1
        && r.commit_id === discovery.discovered_commit_id && r.ordinal === discovery.discovered_ordinal
        && r.publication_counter === discovery.discovered_publication_counter,
      'FINAL_DISCOVERY_DIVERGENCE');
      const permits = snapshot.permits.filter(p => p.id === r.owner_permit_id);
      insist(permits.length === 1, 'FINAL_OWNER_DIVERGENCE');
      permitFactsImage(permits[0]);
      const historical = ownersSeen.get(r.owner_permit_id);
      insist(historical && permits[0].record_id === r.id && permits[0].retained_record_id === r.id,
        'FINAL_OWNER_DIVERGENCE');
      for (const k of ['session_id', 'stream_id', 'creating_invocation_id', 'writer_epoch', 'origin'] as const) {
        insist(permits[0][k] === historical[k], 'FINAL_CREATOR_DIVERGENCE');
      }
    }
    return { ok: true, events: entries.length, projection: projection! };
  } catch (error) {
    return { ok: false, index, code: error instanceof Error ? error.message : 'INVALID_REPLAY_INPUT' };
  }
}

export class Recovery {
  readonly repository: Repository;
  private active = 0;
  constructor(repository: Repository) { this.repository = repository; }
  private recordPage(tx: Tx, sessionId: string, limit: number, after?: string) {
    const rows = persistentRows(tx, after === undefined
      ? 'SELECT id FROM records WHERE session_id=? AND published=0 AND purged=0 ORDER BY id LIMIT ?'
      : 'SELECT id FROM records WHERE session_id=? AND id>? ORDER BY id LIMIT ?', ['id'],
    ...(after === undefined ? [sessionId, limit] : [sessionId, after, limit]));
    insist(rows.length <= limit, 'CORRUPT_RECOVERY_PAGE');
    let prior = after ?? '';
    for (const row of rows) {
      insist(typeof row.id === 'string' && row.id.length > 0
        && !/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/u.test(row.id)
        && Buffer.compare(Buffer.from(prior), Buffer.from(row.id)) < 0, 'CORRUPT_RECOVERY_PAGE');
      prior = row.id;
    }
    return rows;
  }
  /** Absence without a current durable fencing barrier is always UNKNOWN. */
  reconcile(access: Access, sessionId: string, id: string, expected?: Uint8Array, barrier?: Barrier): Inspection {
    const repo = this.repository, ns = repo.namespaces;
    try {
      const inspect = (tx: import('./store.ts').Tx): Inspection => {
        const key = ns.authority.check(tx, access, 'READ');
        const session = tx.get('SELECT * FROM sessions WHERE id=?', sessionId);
        insist(session?.scope_key === key, 'STALE_SCOPE');
        if (barrier) ns.checkBarrier(tx, access, barrier);
        const row = repo.load(tx, id);
        if (!row) return { status: barrier ? 'NOT_COMMITTED_AS_OF_BARRIER' : 'UNKNOWN' };
        insist(row.session_id === sessionId, 'STALE_SCOPE');
        repo.checkRecordParents(tx, access, row);
        insist(repo.loadRecordFacts(tx, access, id), 'INCOMPLETE_V2_RECORD_EVIDENCE');
        if (row.purged) return { status: 'PURGED' };
        const record = repo.verify(row);
        insist(scopeKey(record.scope) === key, 'CORRUPT_SCOPE');
        if (expected && !equalBytes(row.bytes, expected)) return { status: 'CONFLICT' };
        return row.published ? { status: 'COMMITTED', receipt: receipt(row) } : { status: 'PREPARED_NOT_PUBLISHED' };
      };
      return barrier ? repo.store.transaction(inspect) : repo.store.read(inspect);
    } catch (e) {
      // Authority violations are explicit, never disguised as storage uncertainty.
      if (e instanceof Error && ['ACCESS_DENIED', 'STALE_SCOPE', 'STALE_BARRIER'].includes(e.message)) throw e;
      return { status: 'UNKNOWN' };
    }
  }
  recoverSession(access: Access, sessionId: string): { status: 'RESOLVED' | 'UNKNOWN' | 'QUARANTINED'; barrier?: Barrier; recovered: number } {
    const repo = this.repository, ns = repo.namespaces, p = repo.store.policy;
    insist(this.active < p.maxRecoveryConcurrency, 'RECOVERY_BUSY');
    this.active++;
    let barrier: Barrier | undefined, recovered = 0;
    try {
      barrier = ns.fence(access, sessionId);
      const started = Date.now();
      while (true) {
        insist(Date.now() - started <= p.recoveryBudgetMs, 'RECOVERY_BUDGET');
        const ids = repo.store.transaction(tx => {
          ns.checkBarrier(tx, access, barrier!);
          return this.recordPage(tx, sessionId, p.recoveryPageSize).map(row => row.id as string);
        });
        if (!ids.length) {
          let after = '';
          while (true) {
            insist(Date.now() - started <= p.recoveryBudgetMs, 'RECOVERY_BUDGET');
            const page = repo.store.transaction(tx => {
              ns.checkBarrier(tx, access, barrier!);
              const rows = this.recordPage(tx, sessionId, p.recoveryPageSize, after);
              for (const { id } of rows) {
                const row = repo.load(tx, id)!;
                insist(row && row.session_id === sessionId, 'CORRUPT_RECORD_PARENT');
                repo.checkRecordParents(tx, access, row);
                const facts = repo.loadRecordFacts(tx, access, id, 'RECOVER');
                insist(facts && facts.published === 1, 'CORRUPT_RECOVERY_PUBLICATION');
                if (!row.purged) {
                  const record = repo.verify(row);
                  insist(scopeKey(record.scope) === barrier!.scopeKey, 'CORRUPT_SCOPE');
                  receipt(row);
                }
              }
              return rows;
            });
            if (!page.length) return { status: 'RESOLVED', barrier, recovered };
            after = page[page.length - 1].id;
          }
        }
        for (const id of ids) {
          const pending = repo.store.transaction(tx => {
            ns.checkBarrier(tx, access, barrier!);
            const facts = repo.loadRecordFacts(tx, access, id, 'RECOVER');
            insist(facts && facts.session_id === sessionId, 'CORRUPT_RECORD_PARENT');
            return facts.published === 0 && facts.purged === 0;
          });
          if (!pending) continue; // Revalidated publications/purges are not pending work.
          const result = repo.publishRecovered(access, barrier, id);
          insist(result.status === 'DURABLY_COMMITTED' || result.status === 'ALREADY_DURABLY_COMMITTED',
            'RECOVERY_PUBLICATION_UNRESOLVED');
          if (result.status === 'DURABLY_COMMITTED') recovered++;
        }
      }
    } catch (e) {
      if (e instanceof Error && ['ACCESS_DENIED', 'STALE_SCOPE', 'SESSION_CLOSED'].includes(e.message)) throw e;
      if (e instanceof Error && /CORRUPT|NONCANONICAL|UNSUPPORTED|JSON_|UTF8/.test(e.message) && barrier && repo.store.healthy) {
        repo.store.transaction(tx => {
          ns.checkBarrier(tx, access, barrier!);
          tx.run("UPDATE sessions SET state='QUARANTINED' WHERE id=?", sessionId);
        });
        return { status: 'QUARANTINED', recovered };
      }
      return { status: 'UNKNOWN', barrier, recovered };
    } finally { this.active--; }
  }
}
