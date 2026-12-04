/** PostgreSQL protocol boundary. No provider SDK, credentials, auto-retry,
 * connection creation, migration runner or Health transaction replacement. */
export type SessionMode = 'DIRECT' | 'SESSION_POOLER' | 'TRANSACTION_POOLER' | 'UNKNOWN';
export interface QueryResultPort { rows: Record<string, unknown>[]; rowCount: number | null; command?: string }
export interface PgConnectionPort {
  query(sql: string, values?: readonly unknown[]): Promise<QueryResultPort>;
  release(discard?: boolean): void;
}
export interface PgPoolPort { connect(): Promise<PgConnectionPort> }
export interface DatabaseRequirements {
  preparedStatements?: boolean; sessionState?: boolean; migrations?: boolean;
}
export type DatabaseFailure = 'CONFLICT' | 'RETRYABLE_TRANSACTION' | 'CONNECTION_OR_OUTCOME_UNKNOWN' | 'QUERY_FAILED';
export function classifyDatabaseFailure(error: unknown): DatabaseFailure {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : null;
  if (code === '23505') return 'CONFLICT';
  if (code === '40001' || code === '40P01') return 'RETRYABLE_TRANSACTION';
  if (typeof code === 'string' && (code.startsWith('08') || ['ECONNRESET', 'ETIMEDOUT', '57P01'].includes(code)))
    return 'CONNECTION_OR_OUTCOME_UNKNOWN';
  return 'QUERY_FAILED';
}
export class PortableDatabaseError extends Error {
  readonly classification: DatabaseFailure;
  readonly outcome: 'NOT_COMMITTED' | 'UNKNOWN';
  constructor(classification: DatabaseFailure, outcome: 'NOT_COMMITTED' | 'UNKNOWN') {
    super('Database operation failed'); this.classification = classification; this.outcome = outcome;
  }
}
// A framing check for application-owned, parameterized SQL, NOT an SQL
// authorization sandbox or a claim to inspect functions' side effects.
// Inspect statement boundaries outside literals/comments instead of rejecting
// words such as UPDATE ... SET or 'COMMIT' inside an ordinary value.
function singleOwnedStatement(sql: string): boolean {
  let i = 0, first = '', ended = false;
  while (i < sql.length) {
    const c = sql[i];
    if (/\s/.test(c)) { i++; continue; }
    if (sql.startsWith('--', i)) {
      const end = sql.indexOf('\n', i + 2); i = end < 0 ? sql.length : end + 1; continue;
    }
    if (sql.startsWith('/*', i)) {
      let depth = 1; i += 2;
      while (i < sql.length && depth) {
        if (sql.startsWith('/*', i)) { depth++; i += 2; }
        else if (sql.startsWith('*/', i)) { depth--; i += 2; }
        else i++;
      }
      if (depth) return false;
      continue;
    }
    if (ended) return false;
    if (c === ';') { ended = true; i++; continue; }
    if (c === "'" || c === '"') {
      const quote = c;
      const escaped = c === "'" && i > 0 && /[eE]/.test(sql[i - 1]) &&
        (i < 2 || !/[\w$]/.test(sql[i - 2]));
      let closed = false; i++;
      while (i < sql.length) {
        if (sql[i] === '\\' && quote === "'") {
          if (!escaped || i + 1 >= sql.length) return false;
          i += 2; continue;
        }
        if (sql[i++] === quote) {
          if (sql[i] === quote) { i++; continue; }
          closed = true; break;
        }
      }
      if (!closed) return false;
      continue;
    }
    if (c === '$' && (i === 0 || !/[\w$]/.test(sql[i - 1]))) {
      const tag = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i))?.[0];
      if (tag) {
        const end = sql.indexOf(tag, i + tag.length);
        if (end < 0) return false;
        i = end + tag.length; continue;
      }
    }
    if (!first) {
      const word = /^[A-Za-z]+/.exec(sql.slice(i))?.[0];
      if (!word || !['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'WITH'].includes(word.toUpperCase())) return false;
      first = word; i += word.length; continue;
    }
    i++;
  }
  return first !== '';
}
export function postgresCapabilities(mode: SessionMode) {
  if (!['DIRECT', 'SESSION_POOLER', 'TRANSACTION_POOLER', 'UNKNOWN'].includes(mode))
    throw new Error('DATABASE_UNKNOWN_CONNECTION_MODE');
  const stableSession = mode === 'DIRECT' || mode === 'SESSION_POOLER';
  return Object.freeze({
    protocol: 'POSTGRESQL' as const, sessionMode: mode, transactions: true,
    sessionState: stableSession, preparedStatements: stableSession,
    // Schema operations require a separately authorized connection, never a
    // claim that the runtime role can run a migration.
    migrationExecution: false, transparentRetry: false, transportProvidesPooling: false,
  });
}
export function createPostgresPort(pool: PgPoolPort, mode: SessionMode) {
  const capabilities = postgresCapabilities(mode);
  function requireCapabilities(requirements: DatabaseRequirements) {
    if (requirements.preparedStatements && !capabilities.preparedStatements ||
        requirements.sessionState && !capabilities.sessionState || requirements.migrations)
      throw new Error('DATABASE_UNSUPPORTED_CAPABILITY');
  }
  return Object.freeze({
    capabilities,
    async transaction<T>(operation: (connection: Pick<PgConnectionPort, 'query'>) => Promise<T>,
      requirements: DatabaseRequirements = {}): Promise<T> {
      requireCapabilities(requirements); // BEFORE pool acquisition or BEGIN.
      let connection: PgConnectionPort;
      try { connection = await pool.connect(); }
      catch (error) { throw new PortableDatabaseError(classifyDatabaseFailure(error), 'NOT_COMMITTED'); }
      let begun = false, committing = false, committed = false, discard = false, inFlight = false, active = true;
      let statementFailed = false, rollbackConfirmed = false;
      const facade = Object.freeze({
        async query(sql: string, values?: readonly unknown[]) {
          if (!active || inFlight) throw new Error('DATABASE_CONNECTION_SCOPE');
          // Callers own SQL, not transaction/session control or server-side
          // prepared statements. In particular do not silently enable named
          // driver statements on a transaction pooler.
          if (!singleOwnedStatement(sql))
            throw new Error('DATABASE_QUERY_OUTSIDE_PORT_CONTRACT');
          inFlight = true;
          try { return await connection.query(sql, values); }
          catch (error) { statementFailed = true; throw error; }
          finally { inFlight = false; }
        },
      });
      try {
        await connection.query('BEGIN'); begun = true;
        const result = await operation(facade);
        // Reject a callback returning while a query is still pending. Destroying
        // the connection is safer than racing COMMIT/ROLLBACK with that query.
        if (inFlight) { discard = true; throw new Error('DATABASE_PENDING_QUERY'); }
        if (statementFailed) throw new Error('DATABASE_ABORTED_TRANSACTION');
        active = false; committing = true;
        const commit = await connection.query('COMMIT');
        if (commit.command !== 'COMMIT') throw new Error('DATABASE_COMMIT_NOT_CONFIRMED');
        committed = true;
        return result;
      } catch (error) {
        active = false;
        const classification = classifyDatabaseFailure(error);
        if (committing || inFlight || classification === 'CONNECTION_OR_OUTCOME_UNKNOWN') discard = true;
        let rolledBack = false;
        if (begun && !committing && !inFlight) {
          try { await connection.query('ROLLBACK'); rolledBack = rollbackConfirmed = true; }
          catch { discard = true; }
        }
        throw new PortableDatabaseError(classification,
          !committing && (!begun || rolledBack) ? 'NOT_COMMITTED' : 'UNKNOWN');
      } finally {
        active = false;
        // A throwing release cannot turn a committed operation into a safe
        // retry. Report UNKNOWN rather than echoing driver/configuration data.
        try { connection.release(discard); }
        catch {
          throw new PortableDatabaseError('CONNECTION_OR_OUTCOME_UNKNOWN',
            committed || committing || begun && !rollbackConfirmed ? 'UNKNOWN' : 'NOT_COMMITTED');
        }
      }
    },
  });
}
