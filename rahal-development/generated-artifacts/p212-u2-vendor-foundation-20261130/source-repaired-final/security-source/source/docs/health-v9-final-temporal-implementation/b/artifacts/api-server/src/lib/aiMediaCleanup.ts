import { and, eq, isNull, lte, or } from "drizzle-orm";
import { cleanupObject } from "../routes/storage";

const MAX_ATTEMPTS = 5;
const MAX_BATCH = 50;

export async function reconcileAiMediaCleanup(t: any, limit = MAX_BATCH) {
  const now = new Date();
  const rows = await t.db.select().from(t.aiMediaRequestsTable).where(and(
    eq(t.aiMediaRequestsTable.cleanupStatus, "SCHEDULED"),
    or(isNull(t.aiMediaRequestsTable.cleanupNextAt), lte(t.aiMediaRequestsTable.cleanupNextAt, now)),
  )).limit(Math.min(MAX_BATCH, Math.max(1, limit)));
  let completed = 0;
  let failed = 0;
  for (const row of rows) {
    const attempt = Number(row.cleanupAttempts ?? 0) + 1;
    try {
      if (!row.objectPath) throw new Error("Missing private cleanup object");
      await cleanupObject(row.objectPath);
      await t.db.update(t.aiMediaRequestsTable).set({
        cleanupStatus: "COMPLETED",
        cleanupAttempts: attempt,
        cleanupNextAt: null,
        cleanupLastAttemptAt: now,
      }).where(and(eq(t.aiMediaRequestsTable.id, row.id), eq(t.aiMediaRequestsTable.cleanupStatus, "SCHEDULED")));
      completed++;
    } catch {
      const exhausted = attempt >= MAX_ATTEMPTS;
      const delayMs = Math.min(60 * 60 * 1000, 60 * 1000 * (2 ** Math.min(attempt - 1, 5)));
      await t.db.update(t.aiMediaRequestsTable).set({
        cleanupStatus: exhausted ? "FAILED" : "SCHEDULED",
        cleanupAttempts: attempt,
        cleanupNextAt: exhausted ? null : new Date(now.getTime() + delayMs),
        cleanupLastAttemptAt: now,
      }).where(and(eq(t.aiMediaRequestsTable.id, row.id), eq(t.aiMediaRequestsTable.cleanupStatus, "SCHEDULED"))).catch(() => undefined);
      failed++;
    }
  }
  return { completed, failed };
}