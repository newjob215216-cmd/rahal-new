import { AmbiguousCommitError, insist, type Policy } from './model.ts';
export type Binding = string | number | null | Uint8Array;
export type Row = Record<string, any>;
export interface Tx {
  run(sql: string, ...values: Binding[]): { changes: number | bigint };
  get(sql: string, ...values: Binding[]): Row | undefined;
  all(sql: string, ...values: Binding[]): Row[];
}
export interface Store {
  /** Optional native V2 route; absence is refusal, never a legacy SQL fallback. */
  executeCompiled29?(plan:import('./operationBoundaryA29.node.ts').CompiledOperation29):never;
  currentNativeTransaction29?():number;
  readonly policy: Policy;
  readonly incarnation: string;
  readonly healthy: boolean;
  transaction<T>(body: (tx: Tx) => T): T;
  read<T>(body: (tx: Tx) => T): T;
  digest(bytes: Uint8Array): string;
  secret(): string;
  pressure(): { databaseBytes: number; walBytes: number };
}
/** Selected-column contract only, not proof of snapshot consistency or Access.
 * Validate before projecting: missing/extra/reordered columns and accessors are corruption.
 */
export function persistentRows(tx: Tx, sql: string, fields: readonly string[], ...values: Binding[]): Row[] {
  const rows = tx.all(sql, ...values);
  insist(Array.isArray(rows), 'CORRUPT_PERSISTENT_ROWS');
  for (const row of rows) {
    insist(row !== null && typeof row === 'object'
      && [Object.prototype, null].includes(Object.getPrototypeOf(row)), 'CORRUPT_PERSISTENT_ROW');
    const keys = Reflect.ownKeys(row);
    insist(keys.length === fields.length && keys.every((k, i) => k === fields[i]), 'CORRUPT_PERSISTENT_FIELDS');
    for (const k of fields) {
      const d = Object.getOwnPropertyDescriptor(row, k)!;
      insist('value' in d && d.enumerable && d.value !== undefined, 'CORRUPT_PERSISTENT_FIELD');
    }
  }
  return rows;
}
export function persistentRow(tx: Tx, sql: string, fields: readonly string[], ...values: Binding[]): Row | undefined {
  const rows = persistentRows(tx, sql, fields, ...values);
  insist(rows.length <= 1, 'CORRUPT_DUPLICATE_IDENTITY');
  return rows[0];
}
/** Test-only fault boundary observers receive names, never evidence or credentials. */
export type Boundary = 'BEFORE_COMMIT' | 'AFTER_COMMIT' | 'BEFORE_ROLLBACK' | 'BEFORE_DISPOSE';
export type Observer = (boundary: Boundary) => void;

/** Internal transaction driver. Fault tests exercise control flow, NOT SQLite semantics. */
export interface TransactionControls {
  begin(): void;
  commit(): void;
  rollback(): void;
  quarantine(): void;
  dispose(): void;
}
export function synchronousTransaction<T>(
  controls: TransactionControls, body: () => T, observer?: Observer,
): T {
  // No user body has run if BEGIN refuses entry. Never retry the body here.
  controls.begin();
  let committing = false;
  try {
    const result = body();
    insist(!(result && typeof (result as any).then === 'function'), 'ASYNC_TRANSACTION_FORBIDDEN');
    observer?.('BEFORE_COMMIT');
    committing = true;
    controls.commit();
    observer?.('AFTER_COMMIT');
    return result;
  } catch (original) {
    if (!committing) {
      try {
        observer?.('BEFORE_ROLLBACK');
        controls.rollback();
      } catch {
        return unknown();
      }
      // Only a successfully completed rollback permits the original error to escape.
      throw original;
    }
    return unknown();
  }
  function unknown(): never {
    controls.quarantine();
    // Even an observer fault must not skip the actual disposal attempt.
    try { observer?.('BEFORE_DISPOSE'); } catch { /* already UNKNOWN */ }
    try { controls.dispose(); } catch { /* quarantined even when disposal fails */ }
    throw new AmbiguousCommitError();
  }
}
