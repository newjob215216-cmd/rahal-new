import { sql } from "drizzle-orm";
import { bigserial, check, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./rahal";

/** Decision history for receipt extraction only; not privacy/purge approval. */
export const scannerConsentDecisionsTable = pgTable("scanner_consent_decisions", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  purpose: text("purpose").notNull(),
  version: text("version").notNull(),
  state: text("state").notNull(),
  decidedAt: timestamp("decided_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("scanner_consent_decisions_latest_idx").on(table.userId, table.id),
  check("scanner_consent_purpose_check", sql`${table.purpose} = 'smart_scanner_external_ai_processing'`),
  check("scanner_consent_state_check", sql`${table.state} in ('GRANTED', 'DENIED', 'WITHDRAWN')`),
  check("scanner_consent_version_check", sql`length(${table.version}) between 1 and 64`),
]);
