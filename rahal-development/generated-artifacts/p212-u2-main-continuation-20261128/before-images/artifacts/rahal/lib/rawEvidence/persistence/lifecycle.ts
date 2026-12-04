import { createGpsCaptureAdapter, type GpsCaptureOptions, type CaptureOutcome, type GpsClassifiedError } from '../gpsAdapter.ts';
import type { RawObservation, CaptureEvent } from '../contracts.ts';
import { insist, terminal, type Access, type Barrier, type Classification, type CleanClose, type Manifest, type Writer } from './model.ts';
import { Repository } from './repository.ts';
import { recordId } from './transport.ts';

export class Coordinator {
  readonly repository: Repository;
  private access: Access;
  private writer: Writer;
  private adapter: ReturnType<typeof createGpsCaptureAdapter>;
  private accepting = true;
  private inFlight = new Set<Promise<unknown>>();
  private synchronousDepth = 0;
  private admitted = 0;
  private acknowledged = 0;
  private knownLoss = 0;
  private refused = 0;
  private unresolved = false;
  private closedResult?: { status: 'CLOSED_WITH_ACCOUNTING' | 'RECOVERY_REQUIRED' };
  constructor(repository: Repository, access: Access, writer: Writer,
    options: Pick<GpsCaptureOptions, 'sourceDescriptor' | 'receiptClock'>) {
    this.repository = repository; this.access = access; this.writer = writer;
    repository.namespaces.claimAdapter(access, writer);
    this.adapter = createGpsCaptureAdapter({ ...options, ...writer.lease,
      sink: repository.sink(access, writer), limits: repository.store.policy.raw });
  }
  private invoke<T extends RawObservation | CaptureEvent>(call: () => Promise<CaptureOutcome<T>>):
    Promise<CaptureOutcome<T> | { status: 'COORDINATOR_REFUSED' }> {
    if (!this.accepting || this.inFlight.size >= this.repository.store.policy.maxCoordinatorInFlight) {
      this.refused++; return Promise.resolve({ status: 'COORDINATOR_REFUSED' });
    }
    let resolve!: (out: CaptureOutcome<T>) => void, reject!: (error: unknown) => void;
    const slot = new Promise<CaptureOutcome<T>>((yes, no) => { resolve = yes; reject = no; });
    // Own the completion before Adapter code (including receipt-clock reentrancy).
    // This is local V1 ownership, NOT retained V2 admission or Entry Authority.
    try { this.inFlight.add(slot); }
    catch (error) { this.inFlight.delete(slot); return Promise.reject(error); }
    const fail = (error: unknown) => {
      this.unresolved = true; // Neither a throw nor a rejection proves non-retention.
      this.inFlight.delete(slot); reject(error);
    };
    this.synchronousDepth++;
    try {
      void Promise.resolve(call()).then(out => {
        try {
          if (out.status === 'CAPTURE_FAILURE') {
            if (out.stage === 'CONSTRUCTION') { this.admitted++; this.knownLoss++; }
            else this.refused++;
          } else {
            this.admitted++;
            if (out.status === 'SINK_RESULT'
              && ['DURABLY_COMMITTED', 'ALREADY_DURABLY_COMMITTED'].includes(out.sinkResult.status)) this.acknowledged++;
            else this.unresolved = true;
          }
          this.inFlight.delete(slot); resolve(out);
        } catch (error) { fail(error); }
      }, fail);
    } catch (error) { fail(error); }
    finally { this.synchronousDepth--; }
    return slot;
  }
  captureCallback(payload: unknown) { return this.invoke(() => this.adapter.captureCallback(payload)); }
  captureSourceError(error: GpsClassifiedError) { return this.invoke(() => this.adapter.captureSourceError(error)); }
  async close(): Promise<{ status: 'CLOSED_WITH_ACCOUNTING' | 'RECOVERY_REQUIRED' | 'DRAIN_TIMEOUT' }> {
    if (this.closedResult) return this.closedResult;
    this.accepting = false; this.adapter.close('CALLER_CLOSED');
    // Never await a completion whose synchronous ancestor is this call tree.
    // V2 durable Stream Cut/history verification remains a separate, unenabled slice.
    if (this.synchronousDepth > 0) return { status: 'RECOVERY_REQUIRED' };
    // Durable closing intent precedes the drain; it is not a seal or a success claim.
    this.repository.store.transaction(tx => {
      this.repository.namespaces.checkWriter(tx, this.access, this.writer, true);
      tx.run("UPDATE sessions SET state='CLOSING' WHERE id=?", this.writer.lease.acquisitionSessionId);
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const drained = await Promise.race([
      Promise.allSettled([...this.inFlight]).then(() => true),
      new Promise<boolean>(resolve => { timer = setTimeout(() => resolve(false), this.repository.store.policy.drainBudgetMs); }),
    ]);
    if (timer) clearTimeout(timer);
    if (!drained) return { status: 'DRAIN_TIMEOUT' };
    const repo = this.repository;
    repo.store.transaction(tx => {
      repo.namespaces.checkWriter(tx, this.access, this.writer, true);
      if (!this.unresolved) {
        const close: CleanClose = { admitted: this.admitted, acknowledged: this.acknowledged,
          knownLoss: this.knownLoss, refused: this.refused };
        const prior = tx.get('SELECT clean_close FROM streams WHERE id=?', this.writer.lease.streamId)!.clean_close;
        insist(!prior || prior === JSON.stringify(close), 'CLOSE_CONFLICT');
        tx.run('UPDATE streams SET clean_close=? WHERE id=?', JSON.stringify(close), this.writer.lease.streamId);
      }
      tx.run("UPDATE sessions SET state='CLOSING' WHERE id=?", this.writer.lease.acquisitionSessionId);
    });
    this.closedResult = { status: this.unresolved ? 'RECOVERY_REQUIRED' : 'CLOSED_WITH_ACCOUNTING' };
    return this.closedResult;
  }
}

export function finalizeSession(repo: Repository, access: Access, barrier: Barrier,
  classification: Classification, acceptance: { acceptDeclaredLoss: boolean; acceptUnknownCaptureLoss: boolean }): Manifest {
  return repo.store.transaction(tx => {
    const ns = repo.namespaces, key = ns.authority.check(tx, access, 'FINALIZE');
    const session = tx.get('SELECT * FROM sessions WHERE id=?', barrier.sessionId);
    insist(session?.scope_key === key, 'STALE_SCOPE');
    if (terminal(session.state)) {
      const manifest = JSON.parse(session.manifest) as Manifest;
      insist(manifest.classification === classification, 'FINALIZATION_CONFLICT');
      return manifest;
    }
    ns.checkBarrier(tx, access, barrier, 'FINALIZE');
    insist(tx.get('SELECT COUNT(*) AS n FROM records WHERE session_id=? AND published=0', session.id)!.n === 0,
      'UNRESOLVED_STORAGE');
    const streams = tx.all('SELECT * FROM streams WHERE session_id=?', session.id);
    const clean = streams.length > 0 && streams.every(s => typeof s.clean_close === 'string');
    let knownLoss = 0, acknowledged = 0;
    for (const stream of streams) {
      if (!stream.clean_close) continue;
      const c = JSON.parse(stream.clean_close) as CleanClose;
      insist([c.admitted, c.acknowledged, c.knownLoss, c.refused].every(n => Number.isSafeInteger(n) && n >= 0)
        && c.admitted === c.acknowledged + c.knownLoss, 'INVALID_CLOSE_ACCOUNTING');
      knownLoss += c.knownLoss; acknowledged += c.acknowledged;
    }
    // Validate all retained publications before asserting storage resolution, in bounded pages.
    let after = '', published = 0, recovered = 0;
    const started = Date.now();
    while (true) {
      insist(Date.now() - started <= repo.store.policy.operationBudgetMs, 'FINALIZATION_BUDGET');
      const rows = tx.all('SELECT id FROM records WHERE session_id=? AND id>? ORDER BY id LIMIT ?',
        session.id, after, repo.store.policy.recoveryPageSize);
      if (!rows.length) break;
      for (const item of rows) {
        const row = repo.load(tx, item.id)!;
        const record = repo.verify(row);
        insist(recordId(record) === row.id, 'CORRUPT_RECORD');
        published++; recovered += row.recovered;
      }
      after = rows[rows.length - 1].id;
    }
    if (classification === 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN') {
      insist(!clean && acceptance.acceptUnknownCaptureLoss, 'UNKNOWN_LOSS_NOT_AUTHORIZED');
    } else {
      insist(clean && acknowledged === published, 'CLEAN_CLOSE_REQUIRED');
      if (classification === 'FINALIZED_COMPLETE') insist(knownLoss === 0, 'DECLARED_LOSS_REQUIRED');
      else insist(knownLoss > 0 && acceptance.acceptDeclaredLoss, 'DECLARED_LOSS_NOT_AUTHORIZED');
    }
    const unknown = classification === 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN';
    const manifest: Manifest = Object.freeze({ classification, cleanCloseManifestPresent: clean,
      captureLossCount: unknown ? null : knownLoss, captureLossCountKnowledge: unknown ? 'UNKNOWN' : 'KNOWN',
      reasonCode: unknown ? 'CLEAN_CLOSE_EVIDENCE_MISSING' : knownLoss ? 'DECLARED_LOSS' : 'CLEAN_CLOSE',
      publishedRecordCount: published, recoveredPreparedCount: recovered, knownFailureCounts: knownLoss });
    tx.run('UPDATE sessions SET state=?,manifest=? WHERE id=?', classification, JSON.stringify(manifest), session.id);
    return manifest;
  });
}

/** Explicit retention action only; immutable disposition/receipt metadata prevents resurrection. */
export function purgeSession(repo: Repository, access: Access, sessionId: string): void {
  repo.store.transaction(tx => {
    const key = repo.namespaces.authority.check(tx, access, 'PURGE');
    const session = tx.get('SELECT * FROM sessions WHERE id=?', sessionId);
    insist(session?.scope_key === key && terminal(session.state), 'SEALED_SESSION_REQUIRED');
    tx.run('UPDATE records SET bytes=NULL,purged=1 WHERE session_id=?', sessionId);
  });
}
