import { scopeKey, accountKey, rideKey, nextSafe, insist, terminal,
  type Access, type Action, type Barrier, type Writer } from './model.ts';
import type { RawScope } from '../contracts.ts';
import type { Store, Tx } from './store.ts';

/** Controlled trust-root fixture, NOT production identity/ownership integration.
 * Only trusted embedding code may possess this object. Raw leases never grant authority. */
export class Authority {
  readonly store: Store;
  private issued = new WeakMap<Access, { key: string; epoch: number; actions: ReadonlySet<Action> }>();
  constructor(store: Store) { this.store = store; }
  grant(scope: RawScope, actions: readonly Action[]): Access {
    const key = scopeKey(scope);
    const epoch = this.store.transaction(tx => {
      if (!tx.get('SELECT key FROM scopes WHERE key=?', key)) {
        metadataRoom(tx, this.store);
        tx.run('INSERT INTO scopes VALUES(?,?,?,1,0)', key, accountKey(scope), rideKey(scope));
      }
      const row = tx.get('SELECT * FROM scopes WHERE key=?', key)!;
      insist(row.revoked === 0, 'STALE_SCOPE');
      return row.epoch;
    });
    const access = Object.freeze({ scope: Object.freeze({ ...scope }) });
    this.issued.set(access, { key, epoch, actions: new Set(actions) });
    return access;
  }
  check(tx: Tx, access: Access, action: Action): string {
    const issued = this.issued.get(access);
    insist(issued && issued.actions.has(action), 'ACCESS_DENIED');
    const row = tx.get('SELECT * FROM scopes WHERE key=?', issued.key);
    insist(row && row.revoked === 0 && row.epoch === issued.epoch, 'STALE_SCOPE');
    return issued.key;
  }
  revoke(scope: RawScope): void {
    this.store.transaction(tx => {
      const key = scopeKey(scope), row = tx.get('SELECT * FROM scopes WHERE key=?', key);
      insist(row, 'UNKNOWN_SCOPE');
      tx.run('UPDATE scopes SET epoch=?,revoked=1 WHERE key=?', nextSafe(row.epoch), key);
    });
  }
}
export function metadataRoom(tx: Tx, store: Store, extra = 1): void {
  const n = tx.get(`SELECT (SELECT COUNT(*) FROM scopes)+(SELECT COUNT(*) FROM sessions)
    +(SELECT COUNT(*) FROM streams)+(SELECT COUNT(*) FROM rides)+(SELECT COUNT(*) FROM records) AS n`)!.n;
  insist(n + extra <= store.policy.maxMetadataRows, 'QUOTA_EXCEEDED');
}
function allocate(tx: Tx, store: Store, kind: string): string {
  const meta = tx.get('SELECT * FROM meta WHERE id=1')!;
  tx.run('UPDATE meta SET next_namespace=? WHERE id=1', nextSafe(meta.next_namespace));
  return `raw-${kind}:v1:${JSON.stringify([store.incarnation, meta.next_namespace])}`;
}
export class Namespaces {
  readonly authority: Authority;
  readonly store: Store;
  constructor(authority: Authority) { this.authority = authority; this.store = authority.store; }
  allocateSession(access: Access): string {
    return this.store.transaction(tx => {
      const key = this.authority.check(tx, access, 'WRITE');
      const n = tx.get("SELECT COUNT(*) AS n FROM sessions WHERE state NOT LIKE 'FINALIZED_%'")!.n;
      insist(n < this.store.policy.maxActiveSessions, 'QUOTA_EXCEEDED'); metadataRoom(tx, this.store);
      const id = allocate(tx, this.store, 'session');
      tx.run("INSERT INTO sessions(id,scope_key,state) VALUES(?,?,'OPEN')", id, key);
      return id;
    });
  }
  openStream(access: Access, sessionId: string): Writer {
    return this.store.transaction(tx => {
      const key = this.authority.check(tx, access, 'WRITE');
      const session = tx.get('SELECT * FROM sessions WHERE id=?', sessionId);
      insist(session?.scope_key === key, 'STALE_SCOPE'); insist(session.state === 'OPEN', 'SESSION_CLOSED');
      insist(tx.get('SELECT COUNT(*) AS n FROM streams')!.n < this.store.policy.maxStreams
        && tx.get('SELECT COUNT(*) AS n FROM streams WHERE session_id=?', sessionId)!.n
        < this.store.policy.maxStreamsPerSession, 'QUOTA_EXCEEDED');
      metadataRoom(tx, this.store);
      const id = allocate(tx, this.store, 'stream'), secret = this.store.secret();
      tx.run('INSERT INTO streams(id,session_id,epoch,verifier) VALUES(?,?,1,?)',
        id, sessionId, this.store.digest(new TextEncoder().encode(secret)));
      return Object.freeze({ lease: Object.freeze({ scope: access.scope, acquisitionSessionId: sessionId, streamId: id }),
        epoch: 1, secret });
    });
  }
  checkWriter(tx: Tx, access: Access, writer: Writer, allowClosing = false): void {
    const key = this.authority.check(tx, access, 'WRITE');
    insist(scopeKey(writer.lease.scope) === key, 'STALE_SCOPE');
    const session = tx.get('SELECT * FROM sessions WHERE id=?', writer.lease.acquisitionSessionId);
    insist(session?.scope_key === key, 'STALE_SCOPE');
    insist(session.state === 'OPEN' || (allowClosing && session.state === 'CLOSING'), 'SESSION_CLOSED');
    const row = tx.get('SELECT * FROM streams WHERE id=?', writer.lease.streamId);
    insist(row !== undefined, 'STALE_SCOPE');
    insist(row.session_id === session.id && row.epoch === writer.epoch
      && row.verifier === this.store.digest(new TextEncoder().encode(writer.secret)), 'STALE_SCOPE');
    if (!allowClosing) insist(row.clean_close === null, 'SESSION_CLOSED');
  }
  claimAdapter(access: Access, writer: Writer): void {
    this.store.transaction(tx => {
      this.checkWriter(tx, access, writer);
      insist(tx.run('UPDATE streams SET claimed=1 WHERE id=? AND claimed=0', writer.lease.streamId).changes === 1,
        'ADAPTER_ALREADY_CLAIMED');
    });
  }
  fence(access: Access, sessionId: string): Barrier {
    return this.store.transaction(tx => {
      const key = this.authority.check(tx, access, 'RECOVER');
      const session = tx.get('SELECT * FROM sessions WHERE id=?', sessionId);
      insist(session?.scope_key === key, 'STALE_SCOPE');
      insist(!terminal(session.state) && session.state !== 'QUARANTINED', 'SESSION_CLOSED');
      const epoch = nextSafe(session.recovery_epoch);
      for (const stream of tx.all('SELECT * FROM streams WHERE session_id=?', sessionId)) {
        tx.run('UPDATE streams SET epoch=?,verifier=? WHERE id=?', nextSafe(stream.epoch), this.store.secret(), stream.id);
      }
      tx.run("UPDATE sessions SET state='RECOVERING',recovery_epoch=? WHERE id=?", epoch, sessionId);
      return Object.freeze({ sessionId, scopeKey: key, epoch });
    });
  }
  checkBarrier(tx: Tx, access: Access, barrier: Barrier, action: Action = 'RECOVER'): void {
    const key = this.authority.check(tx, access, action);
    const row = tx.get('SELECT * FROM sessions WHERE id=?', barrier.sessionId);
    insist(key === barrier.scopeKey && row?.scope_key === key
      && row.state === 'RECOVERING' && row.recovery_epoch === barrier.epoch, 'STALE_BARRIER');
  }
}
