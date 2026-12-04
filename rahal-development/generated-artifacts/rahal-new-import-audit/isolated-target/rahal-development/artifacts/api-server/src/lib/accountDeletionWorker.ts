import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { appendDeletionEvent, resumeDeletion } from "./accountDeletion";
import { deletionIdentity } from "./accountDeletionIdentity";

type Row = { user_id: string; lifecycle_state: "DELETION_REQUESTED" | "DELETION_PENDING" };
type Db = typeof import("@workspace/db");

/** Claims are durable before contacting Clerk; an interrupted worker can
 * reclaim after its lease. Only the current claimant may acknowledge. */
export async function revokeDeletionSessions(t: Db, userId: string) {
  const token = randomUUID();
  const claimed = await t.db.execute<{ attempt_id: string; created_at: Date }>(sql`
    update account_deletion_requests
    set lifecycle_claim=${token}, lifecycle_lease_until=clock_timestamp()+interval '5 minutes'
    where user_id=${userId} and lifecycle_state='DELETION_REQUESTED' and attempt_id is not null
      and next_lifecycle_run_at<=clock_timestamp() and lifecycle_attempts<5
      and (lifecycle_lease_until is null or lifecycle_lease_until<=clock_timestamp())
    returning attempt_id,created_at`);
  const row = claimed.rows[0];
  if (!row) return;
  try {
    await deletionIdentity.revokeBefore(userId, row.created_at);
  } catch {
    await t.db.execute(sql`update account_deletion_requests set
      lifecycle_claim=null,lifecycle_lease_until=null,lifecycle_attempts=lifecycle_attempts+1,
      next_lifecycle_run_at=case when lifecycle_attempts+1>=5 then null
        else clock_timestamp()+((1 << lifecycle_attempts)*interval '1 minute') end,
      status='FAILED',last_error='DELETION_STEP_FAILED',updated_at=clock_timestamp()
      where user_id=${userId} and attempt_id=${row.attempt_id} and lifecycle_claim=${token}`);
    return;
  }
  await t.db.transaction(async tx => {
    const saved = await tx.execute(sql`update account_deletion_requests set
      lifecycle_state='DELETION_PENDING',status='REQUESTED',last_error=null,lifecycle_attempts=0,
      updated_at=clock_timestamp(),sessions_revoked_at=clock_timestamp(),
      next_lifecycle_run_at=recovery_until,lifecycle_claim=null,lifecycle_lease_until=null
      where user_id=${userId} and attempt_id=${row.attempt_id} and lifecycle_claim=${token}
      returning attempt_id`);
    if (saved.rows.length) await appendDeletionEvent(tx, row.attempt_id, "SESSIONS_REVOKED");
  });
}

/** Query only due work. Every mutation rechecks current state; selection is
 * not permission to perform work after cancellation or before the deadline. */
export async function runAccountDeletionBatch(t: Db) {
  const due = await t.db.execute<Row>(sql`
    select user_id,lifecycle_state from account_deletion_requests
    where lifecycle_state in ('DELETION_REQUESTED','DELETION_PENDING')
      and attempt_id is not null and next_lifecycle_run_at<=clock_timestamp()
      and lifecycle_attempts<5
      and (lifecycle_lease_until is null or lifecycle_lease_until<=clock_timestamp())
    order by next_lifecycle_run_at,id limit 10`);
  for (const row of due.rows) {
    if (row.lifecycle_state === "DELETION_REQUESTED") {
      await revokeDeletionSessions(t, row.user_id);
    } else {
      await resumeDeletion(t, row.user_id);
    }
  }
}
