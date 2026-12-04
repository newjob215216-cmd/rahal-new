import { EventEmitter } from "node:events";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { createHealthTransactionExecutor } from "../../../../../lib/db/src/healthTransactionDisposition";
import { HEALTH_CATEGORIES } from "../../lib/healthEngine";

export function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
}
const dialect = new PgDialect();
const normal = (text: string) => text.replace(/\s+/g, " ").trim();
type Statement = { text: string; params: unknown[]; client?: FakeHealthClient };

/** No connections: SQL goes to explicit in-memory rows; real production
 * ACK/disposition code runs over fake leased clients. Not native race evidence.
 */
export class HealthReadFixture {
  ownerId = "owner-test";
  motorcycleId = "bike-test";
  epoch = "epoch-test";
  epochCount = 1;
  targetPresent = true;
  ownerPresent = true;
  contention = false;
  quantity: unknown = "0";
  bikes: { id: string; garage_access_type: string | null }[] = [{ id: this.motorcycleId, garage_access_type: "OWNED" }];
  subscriptions: { status: string; current_period_ends_at: Date | null }[] = [];
  records: Record<string, any>[] = [{
    id: "snapshot-test", motorcycle_id: this.motorcycleId, ownership_epoch: this.epoch,
    ownership_started_at: "2026-01-01T00:00:00.000Z",
    calculation_version: "9.0.0", calculated_at: "2026-01-01T00:00:00.000Z",
    overall_score: null, overall_status: "INSUFFICIENT_EVIDENCE",
    confidence: 0, evidence_coverage: 0, warnings: [], positive_factors: [],
    negative_factors: [], missing_evidence: [], source_references: [],
  }];
  categories = new Map<string, Record<string, any>[]>([["snapshot-test", HEALTH_CATEGORIES.map(category_id => ({
    snapshot_id: "snapshot-test", category_id, score: null, status: "INSUFFICIENT_EVIDENCE",
    confidence: 0, evidence_coverage: 0, evidence_count: 0,
    positive_factors: [], negative_factors: [], warnings: [], missing_evidence: [],
  }))]]);
  statements: Statement[] = [];
  clients: FakeHealthClient[] = [];
  beforeQuery?: (statement: Statement) => void | Promise<void>;
  context?: () => symbol | undefined;
  beforeBegin?: (client: FakeHealthClient) => void | Promise<void>;
  afterProducerCommit?: () => void;
  beforeCommit?: (client: FakeHealthClient) => void | Promise<void>;
  badCommitFor?: (client: FakeHealthClient) => boolean;
  badRollback = false;
  failReleaseFor?: (client: FakeHealthClient) => boolean;
  run = createHealthTransactionExecutor({
    connect: async () => {
      const client = new FakeHealthClient(this);
      this.clients.push(client);
      return client;
    },
  } as unknown as Parameters<typeof createHealthTransactionExecutor>[0], {});

  async detached(query: SQL) {
    const { sql, params } = dialect.sqlToQuery(query);
    return { rows: await this.rows({ text: normal(sql), params }) };
  }

  plus(until: Date) {
    this.bikes = [{ id: "included-bike", garage_access_type: "OWNED" }, { id: this.motorcycleId, garage_access_type: "SUBSCRIPTION_ONLY" }];
    this.subscriptions = [{ status: "ACTIVE", current_period_ends_at: until }];
  }

  async rows(statement: Statement): Promise<Record<string, any>[]> {
    this.statements.push(statement);
    await this.beforeQuery?.(statement);
    const { text, params, client } = statement;
    if (text.includes("from sync_owner_state")) {
      if (this.contention) throw Object.assign(new Error("contended"), { code: "55P03" });
      return this.ownerPresent ? [{ owner_id: this.ownerId }] : [];
    }
    if (text.startsWith("select id from motorcycles")) return this.targetPresent ? [{ id: this.motorcycleId }] : [];
    if (text.includes("from billing_entitlements")) return [{ quantity: this.quantity }];
    if (text.includes("from billing_subscriptions")) return this.subscriptions;
    if (text.includes("from motorcycles")) return this.bikes;
    if (text.includes("from motorcycle_ownerships")) {
      return Array.from({ length: this.epochCount }, (_, n) => ({
        id: n ? `${this.epoch}-duplicate` : this.epoch, started_at: "2026-01-01T00:00:00.000Z",
      }));
    }
    if (text.includes("from maintenance_records") || text.includes("from motorcycle_history_events")) return [];
    if (text.startsWith("select") && text.includes("from health_snapshots")) {
      if (client && text.includes("input_fingerprint")) client.producer = true;
      return this.records.filter(row => row.motorcycle_id === params[0]
        && (!text.includes("ownership_epoch=") || row.ownership_epoch === params[1]));
    }
    if (text.includes("from health_category_results")) return this.categories.get(String(params[0])) ?? [];
    if (text.startsWith("insert into health_snapshots")) {
      if (!client) throw new Error("Detached output write");
      client.producer = true;
      const row = {
        id: params[0], motorcycle_id: params[1], ownership_epoch: params[2],
        ownership_started_at: params[3], calculation_version: params[4], input_fingerprint: params[5],
        calculated_at: params[6], overall_score: params[7], overall_status: params[8],
        evidence_coverage: params[9], confidence: params[10], warnings: params[11],
        positive_factors: params[12], negative_factors: params[13], missing_evidence: params[14], source_references: params[15],
      };
      this.records.push(row);
      return [row];
    }
    if (text.startsWith("insert into health_category_results")) {
      const row = {
        snapshot_id: params[1], category_id: params[2], score: params[3], status: params[4],
        confidence: params[5], evidence_coverage: params[6], positive_factors: params[7],
        negative_factors: params[8], warnings: params[9], missing_evidence: params[10], evidence_count: params[11],
      };
      const rows = this.categories.get(String(params[1])) ?? [];
      rows.push(row);
      this.categories.set(String(params[1]), rows);
      return [];
    }
    // Includes all forbidden resources, ORM writes/repair and fallback paths.
    throw new Error(`Unexpected SQL: ${text}`);
  }
}

export class FakeHealthClient extends EventEmitter {
  status = "I";
  producer = false;
  released = false;
  releaseAttempts = 0;
  removed = false;
  readonly context: symbol | undefined;
  constructor(readonly fixture: HealthReadFixture) {
    super();
    this.context = fixture.context?.();
  }
  getTransactionStatus() { return this.status; }
  async query(config: string | { text: string }, params: unknown[] = []) {
    const text = normal(typeof config === "string" ? config : config.text);
    if (text === "BEGIN") {
      await this.fixture.beforeBegin?.(this);
      this.status = "T";
      return { command: "BEGIN", rows: [] };
    }
    if (text === "COMMIT") {
      await this.fixture.beforeCommit?.(this);
      this.status = "I";
      if (this.producer) this.fixture.afterProducerCommit?.();
      return { command: this.fixture.badCommitFor?.(this) ? "INVALID_ACK" : "COMMIT", rows: [] };
    }
    if (text === "ROLLBACK") {
      this.status = "I";
      return { command: this.fixture.badRollback ? "INVALID_ACK" : "ROLLBACK", rows: [] };
    }
    if (this.status !== "T" || this.released) throw new Error("Query outside owned active transaction");
    const rows = await this.fixture.rows({ text, params, client: this });
    return { command: "SELECT", rows };
  }
  release(remove = false) {
    this.releaseAttempts++;
    if (this.fixture.failReleaseFor?.(this)) throw new Error("Unconfirmed release");
    this.released = true;
    this.removed = remove;
  }
}
