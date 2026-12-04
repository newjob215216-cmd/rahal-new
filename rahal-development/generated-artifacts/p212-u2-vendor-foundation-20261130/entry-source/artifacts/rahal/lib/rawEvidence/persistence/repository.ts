import type { CaptureLease, RawEvidenceSink, SinkResult, DurableReceipt, RejectionCode } from '../sink.ts';
import { insist, nextSafe, scopeKey, rideKey, TRANSPORT, PersistenceError, AmbiguousCommitError,
  INVOCATION_FIELDS, JOURNAL_FIELDS, PERMIT_FIELDS, validateInvocationState, invocationEventId,
  invocationProjectionImage, parseInvocationImage, journalImage, permitFactsImage, validatePersistentPermitFacts,
  validatePermitEventBinding, validateRecordEventBinding, logicalImageComponents,
  validateRecordFacts, type InvocationProjection, type InvocationEvent, type PermitFacts, type RecordFacts,
  type Access, type Barrier, type Envelope, type Writer } from './model.ts';
import { decodeEnvelope, encodeEnvelope, equalBytes, recordId } from './transport.ts';
import { Namespaces } from './namespace.ts';
import { metadataRoom } from './namespace.ts';
import { persistentRow, persistentRows, type Row, type Tx } from './store.ts';
import {compileAtRepository29} from './operationBoundaryA29.node.ts';
import type {ReductionFacts} from './model.ts';

const recordColumns = ['id', 'session_id', 'stream_id', 'ride_key', 'sequence', 'kind', 'transport', 'digest',
  'length', 'preparing_epoch', 'published', 'commit_id', 'ordinal', 'recovered', 'purged', 'stored_length'] as const;

export function receipt(row: Row, incarnation?: string): DurableReceipt {
  insist(row.published === 1 && typeof row.commit_id === 'string' && row.commit_id.startsWith('raw-publication:v1:')
    && typeof row.id === 'string' && row.id.length > 0
    && Number.isSafeInteger(row.ordinal) && row.ordinal > 0
    && Number.isSafeInteger(row.length) && row.length > 0, 'CORRUPT_RECEIPT');
  let publication;
  try { publication = JSON.parse(row.commit_id.slice('raw-publication:v1:'.length)); }
  catch { insist(false, 'CORRUPT_RECEIPT'); }
  insist(Array.isArray(publication) && publication.length === 2
    && typeof publication[0] === 'string' && publication[0].length > 0
    && Number.isSafeInteger(publication[1]) && publication[1] > 0
    && (incarnation === undefined || publication[0] === incarnation)
    && row.commit_id === `raw-publication:v1:${JSON.stringify(publication)}`, 'CORRUPT_RECEIPT');
  return Object.freeze({ recordId: row.id, repositoryCommitId: row.commit_id,
    rideAppendOrdinal: row.ordinal, encodedByteLength: row.length });
}
export class Repository {
  readonly namespaces: Namespaces;
  private pending = 0;
  private pendingBytes = 0;
  constructor(namespaces: Namespaces) { this.namespaces = namespaces; }
  get store() { return this.namespaces.store; }
  /** Disabled-by-default V2 event route. Uses this actual Repository and its
   * scoped loaders; no generic caller SQL or loader snapshot grants access. */
  applyInvocationEvent29(access:Access,writer:Writer,event:InvocationEvent,facts:ReductionFacts):never {
    insist(this.store.executeCompiled29&&this.store.currentNativeTransaction29,'A29_NATIVE_STORE_HOST_REQUIRED');
    return this.store.transaction(tx=>{
      this.namespaces.checkWriter(tx,access,writer);
      const plan=compileAtRepository29(this,tx,access,writer,event,facts,this.store.currentNativeTransaction29!());
      return this.store.executeCompiled29!(plan);
    });
  }
  encode(input: unknown): Uint8Array { return encodeEnvelope(input, this.store.policy.raw); }
  /** Inspect actual SQLite BLOB length before allocating payload bytes, not just declared length. */
  load(tx: Tx, id: string): Row | undefined {
    const row = persistentRow(tx, `SELECT id,session_id,stream_id,ride_key,sequence,kind,transport,digest,length,
      preparing_epoch,published,commit_id,ordinal,recovered,purged,length(bytes) AS stored_length
      FROM records WHERE id=?`, recordColumns, id);
    if (row === undefined) return undefined;
    insist(row && row.id === id && [row.published, row.purged, row.recovered].every(v => v === 0 || v === 1),
      'CORRUPT_RECORD');
    insist(Number.isSafeInteger(row.length) && row.length > 0, 'CORRUPT_RECORD_LENGTH');
    for (const k of ['session_id', 'stream_id', 'ride_key', 'digest'] as const) {
      insist(typeof row[k] === 'string' && row[k].length > 0, 'CORRUPT_RECORD');
    }
    insist(Number.isSafeInteger(row.sequence) && row.sequence > 0
      && Number.isSafeInteger(row.preparing_epoch) && row.preparing_epoch > 0
      && row.transport === TRANSPORT && ['CAPTURE_EVENT', 'GPS_POSITION_CALLBACK'].includes(row.kind),
    'CORRUPT_RECORD');
    if (row.published === 1) receipt(row, this.store.incarnation);
    else insist(row.commit_id === null && row.ordinal === null, 'CORRUPT_RECEIPT');
    if (row.purged === 1) {
      insist(row.published === 1 && row.stored_length === null, 'CORRUPT_RECORD_LENGTH');
      return row;
    }
    insist(Number.isSafeInteger(row.stored_length) && row.stored_length === row.length
      && row.stored_length <= this.store.policy.parser.maxBytes,
      'CORRUPT_RECORD_LENGTH');
    const payload = persistentRow(tx, 'SELECT bytes FROM records WHERE id=?', ['bytes'], id);
    insist(payload?.bytes instanceof Uint8Array && payload.bytes.byteLength === row.length, 'CORRUPT_RECORD_LENGTH');
    insist(this.store.digest(payload.bytes) === row.digest, 'CORRUPT_RECORD');
    return { ...row, bytes: payload.bytes };
  }
  /** Read within the caller's already-authorized consistent Store transaction.
   * These loaders do not open a database or synthesize observations, grants or W.
   */
  private parents(tx: Tx, key: string, sessionId: string, streamId: string): Row {
    const scope = persistentRow(tx, 'SELECT key,ride_key FROM scopes WHERE key=?', ['key', 'ride_key'], key);
    const session = persistentRow(tx, 'SELECT id,scope_key,ride_key FROM sessions WHERE id=?',
      ['id', 'scope_key', 'ride_key'], sessionId);
    const stream = persistentRow(tx, 'SELECT id,session_id FROM streams WHERE id=?', ['id', 'session_id'], streamId);
    insist(scope && scope.key === key && typeof scope.ride_key === 'string' && scope.ride_key.length > 0
      && session && session.id === sessionId && session.scope_key === key && session.ride_key === scope.ride_key
      && stream && stream.id === streamId && stream.session_id === sessionId, 'CORRUPT_PARENT');
    return scope;
  }
  checkRecordParents(tx: Tx, access: Access, row: Row): void {
    const scope = this.parents(tx, scopeKey(access.scope), row.session_id, row.stream_id);
    insist(row.ride_key === rideKey(access.scope) && scope.ride_key === row.ride_key, 'CORRUPT_SCOPE');
    const counter = this.rideCounter(tx, row.ride_key);
    insist(counter, 'CORRUPT_MISSING_RIDE_COUNTER');
    // Publication records the allocated ordinal and advances this same Ride counter atomically.
    if (row.published === 1) insist(row.ordinal < counter.next_ordinal, 'CORRUPT_PUBLICATION_ORDINAL');
  }
  loadInvocation(tx: Tx, id: string): InvocationProjection | undefined {
    const row = persistentRow(tx, `SELECT ${INVOCATION_FIELDS.join(',')} FROM invocations WHERE id=?`, INVOCATION_FIELDS, id);
    if (row === undefined) return undefined;
    const p = row as InvocationProjection;
    validateInvocationState(p);
    insist(p.id === id && id === `raw-invocation:v1:${JSON.stringify([this.store.incarnation, p.creation_counter])}`,
      'CORRUPT_INVOCATION_IDENTITY');
    this.parents(tx, p.scope_key as string, p.session_id as string, p.stream_id as string);
    insist(p.failure_kind !== 'CORE_DISPATCH_PREVENTED', 'BLOCKED_PERSISTENT_D9A');
    return Object.freeze(p);
  }
  loadPermit(tx: Tx, id: string): PermitFacts | undefined {
    const row = persistentRow(tx, `SELECT ${PERMIT_FIELDS.join(',')} FROM permits WHERE id=?`, PERMIT_FIELDS, id);
    if (row === undefined) return undefined;
    const p = row as PermitFacts;
    validatePersistentPermitFacts(p);
    insist(p.id === id, 'CORRUPT_PERMIT_IDENTITY');
    insist(p.failure_kind !== 'CORE_DISPATCH_PREVENTED', 'BLOCKED_PERSISTENT_D9A');
    const creator = this.loadInvocation(tx, p.creating_invocation_id as string);
    insist(creator && creator.session_id === p.session_id && creator.stream_id === p.stream_id
      && creator.origin === p.origin && creator.original_writer_epoch === p.writer_epoch, 'CORRUPT_PERMIT_CREATOR');
    if (p.record_id !== null) {
      insist(creator.canonical_permit_id === p.id && creator.candidate_record_id === p.record_id
        && creator.candidate_sequence === p.sequence && creator.candidate_kind === p.kind
        && creator.candidate_length === p.candidate_length && creator.candidate_digest === p.candidate_digest,
      'CORRUPT_PERMIT_CANDIDATE');
    }
    for (const [role, id] of [['LAST', p.last_event_id], ['ABSENCE', p.absence_event_id]] as const) if (id !== null) {
      const event = persistentRow(tx, `SELECT ${JOURNAL_FIELDS.join(',')} FROM invocation_evidence WHERE event_id=?`,
        JOURNAL_FIELDS, id);
      insist(event && event.event_id === id && event.session_id === p.session_id && event.stream_id === p.stream_id,
        'CORRUPT_PERMIT_HISTORY');
      const retained = this.loadJournal(tx, event.invocation_id).find(e => e.event_id === id);
      // persistentRow checked the exact own data columns. journalImage performs
      // the remaining value/shape validation before this comparison is accepted.
      insist(retained && retained.scope_key === creator.scope_key && journalImage(retained) === journalImage(event as InvocationEvent),
        'CORRUPT_PERMIT_HISTORY');
      validatePermitEventBinding(retained, p, role);
    }
    return Object.freeze(p);
  }
  loadJournal(tx: Tx, invocationId: string): readonly InvocationEvent[] {
    const owner = this.loadInvocation(tx, invocationId);
    insist(owner, 'CORRUPT_JOURNAL_PARENT');
    const rows = persistentRows(tx, `SELECT ${JOURNAL_FIELDS.join(',')} FROM invocation_evidence
      WHERE invocation_id=? ORDER BY event_no`, JOURNAL_FIELDS, invocationId) as InvocationEvent[];
    insist(rows.length === owner.head_event_no, 'CORRUPT_JOURNAL_HEAD');
    const ids = new Set();
    const priorEvents = new Map<string, InvocationEvent>(), permitHeads = new Map<string, InvocationEvent>();
    for (let i = 0; i < rows.length; i++) {
      const e = rows[i]; journalImage(e);
      insist(e.event_no === i + 1 && e.event_id === invocationEventId(invocationId, i + 1)
        && !ids.has(e.event_id), 'CORRUPT_JOURNAL_POSITION'); ids.add(e.event_id);
      for (const k of ['scope_key', 'session_id', 'stream_id', 'original_writer_epoch'] as const) {
        insist(e[k] === owner[k], 'CORRUPT_JOURNAL_NAMESPACE');
      }
      insist(e.invocation_id === invocationId, 'CORRUPT_JOURNAL_NAMESPACE');
      const projection = parseInvocationImage(e.result_projection);
      validateInvocationState(projection);
      insist(projection.id === owner.id && projection.head_event_id === e.event_id
        && projection.head_event_no === e.event_no, 'CORRUPT_JOURNAL_PROJECTION');
      // Compare only identity fixed at admission, not historical state or balances.
      for (const k of ['scope_key', 'session_id', 'stream_id', 'original_writer_epoch',
        'origin', 'invocation_no', 'creation_counter', 'related_invocation_id'] as const) {
        insist(projection[k] === owner[k], 'CORRUPT_JOURNAL_PROJECTION');
      }
      for (const image of [e.permit_before, e.permit_after]) if (image !== null) {
        insist(typeof image === 'string', 'CORRUPT_PERMIT_IMAGE');
        const permit = JSON.parse(image); validatePersistentPermitFacts(permit);
        insist(permitFactsImage(permit) === image, 'CORRUPT_PERMIT_IMAGE');
      }
      if (e.affected_permit_id !== null || e.permit_before !== null || e.permit_after !== null) {
        insist(e.affected_permit_id !== null && typeof e.permit_before === 'string'
          && typeof e.permit_after === 'string', 'CORRUPT_PERMIT_IMAGE_GROUP');
        const before = JSON.parse(e.permit_before), after = JSON.parse(e.permit_after);
        validatePermitEventBinding(e, after, 'LAST');
        const predecessor = priorEvents.get(before.last_event_id), previousMutation = permitHeads.get(after.id);
        insist(predecessor && (!previousMutation || previousMutation.event_id === before.last_event_id),
          'CORRUPT_PERMIT_PREDECESSOR');
        validatePermitEventBinding(predecessor, before, 'LAST');
        permitHeads.set(after.id, e);
      }
      priorEvents.set(e.event_id as string, e);
    }
    const head = rows[rows.length - 1];
    insist(head && head.event_id === owner.head_event_id
      && head.result_projection === invocationProjectionImage(owner), 'CORRUPT_JOURNAL_HEAD');
    const acks = rows.filter(e => e.event_type === 'ACK_OBSERVED');
    insist(acks.length === (owner.ack_observed === 1 ? 1 : 0) && acks.every(e =>
      e.observed_receipt_record_id === owner.receipt_record_id && e.observed_receipt_commit_id === owner.receipt_commit_id
      && e.observed_receipt_ordinal === owner.receipt_ordinal && e.observed_receipt_length === owner.receipt_length),
    'CORRUPT_JOURNAL_ACK');
    return Object.freeze(rows.map(e => Object.freeze(e)));
  }
  loadRecordFacts(tx: Tx, access: Access, id: string, action: 'READ' | 'WRITE' | 'RECOVER' = 'READ'): RecordFacts | undefined {
    this.namespaces.authority.check(tx, access, action);
    const row = this.load(tx, id);
    if (row === undefined) return undefined;
    this.checkRecordParents(tx, access, row);
    const fields = ['id', 'owner_permit_id', 'lifecycle_state', 'confirmed_phase', 'preparing_invocation_id',
      'preparation_event_id', 'publication_invocation_id', 'publication_event_id', 'publication_counter'] as const;
    const extra = persistentRow(tx, `SELECT ${fields.join(',')} FROM records WHERE id=?`, fields, id);
    insist(extra, 'INCOMPLETE_V2_RECORD_EVIDENCE');
    insist(extra.id === id && extra.confirmed_phase === (row.published ? 'PUBLISHED' : 'PREPARED'),
      'CORRUPT_RECORD_PHASE');
    const p = this.loadPermit(tx, extra.owner_permit_id);
    insist(p && p.record_id === id && p.retained_record_id === id && p.state === extra.lifecycle_state
      && p.session_id === row.session_id && p.stream_id === row.stream_id && p.sequence === row.sequence
      && p.kind === row.kind && p.candidate_length === row.length && p.candidate_digest === row.digest,
    'CORRUPT_RECORD_OWNER');
    const result: RecordFacts = { id, scope_key: scopeKey(access.scope), session_id: row.session_id,
      stream_id: row.stream_id, owner_permit_id: extra.owner_permit_id, sequence: row.sequence, kind: row.kind,
      length: row.length, digest: row.digest, bytes: row.purged === 1 ? null : row.bytes,
      lifecycle_state: extra.lifecycle_state, published: row.published, purged: row.purged,
      commit_id: row.commit_id, ordinal: row.ordinal, publication_counter: extra.publication_counter };
    validateRecordFacts(result, this.store.incarnation);
    for (const [kind, invocation, event] of [
      ['prepare', extra.preparing_invocation_id, extra.preparation_event_id],
      ['publish', extra.publication_invocation_id, extra.publication_event_id],
    ]) {
      if (invocation === null && event === null) {
        insist(kind === 'publish' && row.published === 0, 'CORRUPT_RECORD_HISTORY');
        continue;
      }
      insist(typeof invocation === 'string' && invocation.length > 0 && typeof event === 'string' && event.length > 0,
        'CORRUPT_RECORD_HISTORY');
      const historical = this.loadJournal(tx, invocation).find(e => e.event_id === event);
      insist(historical && historical.session_id === row.session_id && historical.stream_id === row.stream_id,
        'CORRUPT_RECORD_HISTORY');
      validateRecordEventBinding(historical, p, result, kind === 'prepare' ? 'PREPARE' : 'PUBLISH', this.store.incarnation);
      if (kind === 'prepare') insist(row.preparing_epoch === (historical.actor_category === 'CORE_RECOVERY'
        ? historical.resolution_epoch : historical.original_writer_epoch), 'CORRUPT_RECORD_PREPARING_EPOCH');
    }
    return Object.freeze(result);
  }
  private requireRetainedEvidence(tx: Tx, access: Access, id: string, action: 'WRITE' | 'RECOVER'): void {
    insist(this.loadRecordFacts(tx, access, id, action), 'INCOMPLETE_V2_RECORD_EVIDENCE');
  }
  /** Validate what exists; the legacy arguments cannot describe an atomic V2 Prepare. */
  private requirePrepareEvidence(tx: Tx, record: Envelope, bytes: Uint8Array): void {
    const selected = persistentRow(tx, 'SELECT id FROM permits WHERE record_id=?', ['id'], recordId(record));
    insist(selected, 'INCOMPLETE_V2_PREPARE_EVIDENCE');
    const p = this.loadPermit(tx, selected.id);
    insist(p && p.state === 'BOUND' && p.record_id === recordId(record) && p.sequence === record.sequence
      && p.kind === record.kind && p.candidate_length === bytes.length && p.candidate_digest === this.store.digest(bytes),
    'CORRUPT_PREPARE_PERMIT');
    const creator = this.loadInvocation(tx, p.creating_invocation_id as string)!;
    insist(creator.scope_key === scopeKey(record.scope) && creator.session_id === record.acquisitionSessionId
      && creator.stream_id === record.streamId, 'CORRUPT_PREPARE_INVOCATION');
    const journal = this.loadJournal(tx, creator.id as string);
    // Existing-row inventory only, not a grant for a future Prepare or a reservation.
    insist(logicalImageComponents(journal[journal.length - 1], creator).complete, 'INCOMPLETE_PERSISTENT_ACCOUNTING');
    insist(false, 'UNRESOLVED_ATOMIC_V2_PREPARE_PACKAGE');
  }
  private requirePublicationEvidence(): void {
    // No observations/grants or new Journal/Permit image are supplied by the legacy signature.
    insist(false, 'UNRESOLVED_ATOMIC_V2_PUBLICATION_PACKAGE');
  }
  verify(row: Row): Envelope {
    insist(row.transport === TRANSPORT && row.bytes instanceof Uint8Array
      && row.length === row.bytes.length && row.length <= this.store.policy.parser.maxBytes
      && this.store.digest(row.bytes) === row.digest, 'CORRUPT_RECORD');
    const record = decodeEnvelope(row.bytes, this.store.policy.raw, this.store.policy.parser);
    insist(recordId(record) === row.id && record.acquisitionSessionId === row.session_id
      && record.streamId === row.stream_id && record.sequence === row.sequence && record.kind === row.kind
      && rideKey(record.scope) === row.ride_key, 'CORRUPT_RECORD');
    return record;
  }
  private bound(record: Envelope, writer: Writer): void {
    insist(record.acquisitionSessionId === writer.lease.acquisitionSessionId
      && record.streamId === writer.lease.streamId && scopeKey(record.scope) === scopeKey(writer.lease.scope), 'STALE_SCOPE');
  }
  private quota(tx: Tx, access: Access, sessionId: string, length: number): void {
    const p = this.store.policy, pressure = this.store.pressure();
    insist(pressure.walBytes < p.maxWalBytes && pressure.databaseBytes < p.maxDatabaseBytes, 'QUOTA_EXCEEDED');
    const sums = (where: string, ...args: string[]) => tx.get(`SELECT COUNT(*) AS n,
      COALESCE(SUM(r.length),0) AS bytes FROM records r JOIN sessions s ON r.session_id=s.id
      JOIN scopes a ON s.scope_key=a.key WHERE r.purged=0 AND ${where}`, ...args)!;
    const bounds = (row: Row, count: number, bytes: number) =>
      insist(row.n + 1 <= count && row.bytes + length <= bytes, 'QUOTA_EXCEEDED');
    bounds(sums('1=1'), p.maxRepositoryRecords, p.maxRepositoryBytes);
    bounds(sums('r.session_id=?', sessionId), p.maxSessionRecords, p.maxSessionBytes);
    bounds(sums('a.account_key=?', JSON.stringify(access.scope.ownerAccountId)), p.maxAccountRecords, p.maxAccountBytes);
    bounds(sums('r.published=0'), p.maxPreparedRecords, p.maxPreparedBytes);
    // Reserve eventual publication capacity at preparation, not after acknowledging retention.
    bounds(sums('1=1'), p.maxPublishedRecords, p.maxPublishedBytes);
  }
  prepare(access: Access, writer: Writer, input: Envelope): string {
    const bytes = this.encode(input);
    const record = decodeEnvelope(bytes, this.store.policy.raw, this.store.policy.parser);
    this.bound(record, writer);
    return this.store.transaction(tx => {
      this.namespaces.checkWriter(tx, access, writer);
      this.prepareIn(tx, access, record, bytes, writer.epoch);
      return recordId(record);
    });
  }
  prepareRecovered(access: Access, barrier: Barrier, bytes: Uint8Array): string {
    const record = decodeEnvelope(bytes, this.store.policy.raw, this.store.policy.parser);
    return this.store.transaction(tx => {
      this.namespaces.checkBarrier(tx, access, barrier);
      insist(record.acquisitionSessionId === barrier.sessionId && scopeKey(record.scope) === barrier.scopeKey, 'STALE_SCOPE');
      insist(tx.get('SELECT id FROM streams WHERE id=? AND session_id=?', record.streamId, barrier.sessionId), 'STALE_SCOPE');
      this.prepareIn(tx, access, record, bytes, barrier.epoch, 'RECOVER');
      return recordId(record);
    });
  }
  private canonicalRide(tx: Tx, access: Access, record: Envelope): string {
    const key = scopeKey(record.scope), ride = rideKey(record.scope);
    insist(key === scopeKey(access.scope), 'CORRUPT_SCOPE');
    const scope = persistentRow(tx, 'SELECT key,ride_key FROM scopes WHERE key=?', ['key', 'ride_key'], key);
    insist(scope !== null && typeof scope === 'object', 'CORRUPT_SCOPE');
    const scopeId = Object.getOwnPropertyDescriptor(scope, 'key');
    const scopeRide = Object.getOwnPropertyDescriptor(scope, 'ride_key');
    insist(scopeId && 'value' in scopeId && scopeId.value === key
      && scopeRide && 'value' in scopeRide && scopeRide.value === ride, 'CORRUPT_SCOPE');
    return ride;
  }
  private rideCounter(tx: Tx, key: string): Row | undefined {
    insist(typeof key === 'string' && key.length > 0, 'CORRUPT_RIDE_COUNTER');
    const counter = persistentRow(tx, 'SELECT key,next_ordinal FROM rides WHERE key=?', ['key', 'next_ordinal'], key);
    if (counter !== undefined) {
      insist(counter !== null && typeof counter === 'object', 'CORRUPT_RIDE_COUNTER');
      const id = Object.getOwnPropertyDescriptor(counter, 'key');
      const ordinal = Object.getOwnPropertyDescriptor(counter, 'next_ordinal');
      insist(id && 'value' in id && id.value === key
        && ordinal && 'value' in ordinal && Number.isSafeInteger(ordinal.value)
        && ordinal.value > 0, 'CORRUPT_RIDE_COUNTER');
      return Object.freeze({ key: id.value, next_ordinal: ordinal.value });
    }
    return undefined;
  }
  private prepareIn(tx: Tx, access: Access, record: Envelope, bytes: Uint8Array, epoch: number,
    action: 'WRITE' | 'RECOVER' = 'WRITE'): void {
    const key = this.canonicalRide(tx, access, record);
    const id = recordId(record), row = this.load(tx, id);
    if (row) {
      insist(row.purged === 0, 'PURGED');
      const retained = this.verify(row);
      insist(row.ride_key === key && scopeKey(retained.scope) === scopeKey(record.scope), 'CORRUPT_SCOPE');
      insist(row.transport === TRANSPORT && equalBytes(row.bytes, bytes), 'IDENTITY_COLLISION');
      insist(this.rideCounter(tx, key), 'MISSING_RIDE_COUNTER');
      this.requireRetainedEvidence(tx, access, id, action);
      return;
    }
    this.requirePrepareEvidence(tx, record, bytes);
    this.quota(tx, access, record.acquisitionSessionId, bytes.length);
    if (!this.rideCounter(tx, key)) {
      // Immediate Record->Ride FK: reserve both rows and insert the real parent
      // in this same Prepare transaction. This does not allocate an ordinal.
      metadataRoom(tx, this.store, 2);
      tx.run('INSERT INTO rides(key,next_ordinal) VALUES(?,1)', key);
    } else metadataRoom(tx, this.store);
    tx.run(`INSERT INTO records(id,session_id,stream_id,ride_key,sequence,kind,transport,bytes,digest,length,preparing_epoch)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`, id, record.acquisitionSessionId, record.streamId, key, record.sequence,
      record.kind, TRANSPORT, bytes, this.store.digest(bytes), bytes.length, epoch);
  }
  publish(access: Access, writer: Writer, id: string): SinkResult {
    return this.store.transaction(tx => {
      this.namespaces.checkWriter(tx, access, writer, true);
      const row = this.load(tx, id);
      insist(row?.session_id === writer.lease.acquisitionSessionId && row.stream_id === writer.lease.streamId, 'STALE_SCOPE');
      return this.publishIn(tx, access, row, false);
    });
  }
  publishRecovered(access: Access, barrier: Barrier, id: string): SinkResult {
    return this.store.transaction(tx => {
      this.namespaces.checkBarrier(tx, access, barrier);
      const row = this.load(tx, id);
      insist(row?.session_id === barrier.sessionId, 'STALE_SCOPE');
      return this.publishIn(tx, access, row, true);
    });
  }
  private publishIn(tx: Tx, access: Access, row: Row, recovered: boolean): SinkResult {
    const record = this.verify(row);
    const key = this.canonicalRide(tx, access, record);
    insist(row.ride_key === key, 'CORRUPT_SCOPE');
    const counter = this.rideCounter(tx, key);
    // A missing parent is corruption, not permission for Publish to repair it.
    insist(counter, 'MISSING_RIDE_COUNTER');
    this.requireRetainedEvidence(tx, access, row.id, recovered ? 'RECOVER' : 'WRITE');
    if (row.published) return { status: 'ALREADY_DURABLY_COMMITTED', receipt: receipt(row) };
    this.requirePublicationEvidence();
    const meta = tx.get('SELECT * FROM meta WHERE id=1')!;
    const ordinal = counter.next_ordinal;
    const commitId = `raw-publication:v1:${JSON.stringify([this.store.incarnation, meta.next_publication])}`;
    tx.run('UPDATE meta SET next_publication=? WHERE id=1', nextSafe(meta.next_publication));
    tx.run('UPDATE rides SET next_ordinal=? WHERE key=?', nextSafe(ordinal), key);
    tx.run('UPDATE records SET published=1,commit_id=?,ordinal=?,recovered=? WHERE id=?',
      commitId, ordinal, recovered ? 1 : 0, row.id);
    return { status: 'DURABLY_COMMITTED', receipt: receipt({ ...row, published: 1, commit_id: commitId, ordinal }) };
  }
  sink(access: Access, writer: Writer): RawEvidenceSink {
    const append = async (lease: CaptureLease, record: Envelope): Promise<SinkResult> => {
      const id = recordId(record);
      let size = 0, counted = false;
      try {
        insist(scopeKey(lease.scope) === scopeKey(writer.lease.scope)
          && lease.acquisitionSessionId === writer.lease.acquisitionSessionId && lease.streamId === writer.lease.streamId, 'STALE_SCOPE');
        size = this.encode(record).length;
        insist(size <= this.store.policy.parser.maxBytes, 'QUOTA_EXCEEDED');
        insist(this.pending < this.store.policy.maxPendingOperations
          && this.pendingBytes + size <= this.store.policy.maxPendingBytes, 'QUEUE_FULL');
        this.pending++; this.pendingBytes += size; counted = true;
        const start = Date.now();
        this.prepare(access, writer, record);
        // A separate publication transaction, never an await within a transaction.
        await Promise.resolve();
        insist(Date.now() - start <= this.store.policy.operationBudgetMs, 'STORAGE_UNAVAILABLE');
        return this.publish(access, writer, id);
      } catch (e) {
        // A selected error code is not rollback proof on an unusable connection.
        if (!this.store.healthy) throw new AmbiguousCommitError();
        const rejected: RejectionCode[] = ['STALE_SCOPE', 'SESSION_CLOSED', 'IDENTITY_COLLISION',
          'QUOTA_EXCEEDED', 'QUEUE_FULL', 'STORAGE_UNAVAILABLE', 'UNSUPPORTED_VERSION'];
        if (e instanceof PersistenceError && rejected.includes(e.code as RejectionCode)) {
          return { status: 'REJECTED', recordId: id, code: e.code as RejectionCode };
        }
        throw e; // In particular, an ambiguous commit is not a definitive rejection.
      } finally { if (counted) { this.pending--; this.pendingBytes -= size; } }
    };
    return { appendObservation: append, appendCaptureEvent: append };
  }
}
