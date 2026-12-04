import { createHash, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { cleanupObject } from "../routes/storage";
import { isPrivateObjectPath } from "./objectStorage";

const MAX_ATTEMPTS = 5;
const MAX_BATCH = 50;
const MIN_RETRY_MS = 60_000;
const MAX_RETRY_MS = 60 * 60 * 1_000;

type CleanupMetadata = {
  ownerScope: string | null;
  objectType: string;
  reason: string;
  nextRetryAt?: Date;
};

function jobId(path: string) {
  return createHash("sha256").update(path).digest("hex");
}

function executor(tx: any) {
  if (!tx || typeof tx.execute !== "function") {
    throw new Error("Cleanup transaction is not executable");
  }
  return tx;
}

/**
 * Schedules private objects in the caller's transaction. Invalid paths are
 * deliberately ignored rather than allowing a caller to select an arbitrary
 * provider object.
 */
export async function enqueuePrivateObjectCleanup(
  tx: any,
  paths: string[],
  metadata: CleanupMetadata,
): Promise<number> {
  const uniquePaths = [...new Set(paths)].filter(isPrivateObjectPath);
  if (!uniquePaths.length) return 0;
  const db = executor(tx);
  let inserted = 0;
  for (const path of uniquePaths) {
    const result = await db.execute(sql`
      insert into private_object_cleanup_jobs
        (id, object_path, owner_scope, object_type, reason, created_at,
         attempts, next_retry_at, status)
      values
        (${jobId(path)}, ${path}, ${metadata.ownerScope}, ${metadata.objectType},
          ${metadata.reason}, now(), 0, ${metadata.nextRetryAt ?? new Date()}, 'PENDING')
       on conflict (object_path) do nothing
      returning id
    `);
    const created = Array.isArray(result?.rows) ? result.rows.length : Number(result?.rowCount ?? 0);
    inserted += created;
    if (!created) {
      // A later permanent purge may shorten a photo's 30-day retention
      // deadline. Keep the same durable operation, never create a second job.
      await db.execute(sql`
        update private_object_cleanup_jobs
        set next_retry_at = least(next_retry_at, ${metadata.nextRetryAt ?? new Date()})
        where object_path = ${path} and status = 'PENDING'
      `);
    }
  }
  return inserted;
}

function retryAt(now: Date, attempts: number) {
  const delay = Math.min(MAX_RETRY_MS, MIN_RETRY_MS * (2 ** Math.min(Math.max(attempts - 1, 0), 6)));
  return new Date(now.getTime() + delay);
}

/**
 * Claims work in the database, performs provider deletion outside the claim
 * statement, and conditionally records the result using the lease token.
 */
export async function reconcilePrivateObjectCleanup(
  t: any,
  limit = MAX_BATCH,
  deleteObject: (path: string) => Promise<void> = cleanupObject,
): Promise<{ completed: number; failed: number; terminal: number; skipped: number }> {
  const db = executor(t);
  const batchSize = Math.min(MAX_BATCH, Math.max(1, Math.floor(limit)));
  const leaseUntil = new Date(Date.now() + 5 * 60_000);
  const claimed = await db.execute(sql`
    with candidates as (
      select id
      from private_object_cleanup_jobs
      where (
        (status = 'PENDING' and (next_retry_at is null or next_retry_at <= now()))
        or (status = 'PROCESSING' and lease_until < now())
      )
      order by created_at, id
      for update skip locked
      limit ${batchSize}
    )
    update private_object_cleanup_jobs j
    set status = 'PROCESSING',
        lease_token = md5(clock_timestamp()::text || random()::text || j.id),
        lease_until = ${leaseUntil},
        attempts = j.attempts + 1
    from candidates c
    where j.id = c.id
    returning j.id, j.object_path, j.lease_token, j.attempts
  `);

  let completed = 0;
  let failed = 0;
  let terminal = 0;
  let skipped = 0;
  for (const row of (claimed?.rows ?? [])) {
    const now = new Date();
    const attempts = Number(row.attempts);
    const token = row.lease_token;
    let live = false;
    try {
      const refs = await db.execute(sql`
        select 1 from motorcycles
          where image_url = ${row.object_path}
        union all
        select 1 from motorcycle_assets
          where object_path = ${row.object_path} and status = 'ACTIVE'
        union all
        select 1 from motorcycle_documents
          where storage_key = ${row.object_path}
        union all
        select 1 from parts
          where photo_url = ${row.object_path}
        union all
        select 1 from maintenance_records
          where receipt_url = ${row.object_path}
        union all
        select 1 from motorcycle_history_events
          where attachment_object_paths ? ${row.object_path}
        union all
        select 1 from private_upload_claims
          where object_path = ${row.object_path}
            and consumed_at is null
            and expires_at > now()
        limit 1
      `);
      live = (refs?.rows?.length ?? 0) > 0;
    } catch {
      // A failed reference check is fail-closed: never delete on uncertainty.
      live = true;
    }

    if (live) {
      const exhausted = attempts >= MAX_ATTEMPTS;
      await db.execute(sql`
        update private_object_cleanup_jobs
        set status = ${exhausted ? "TERMINAL" : "PENDING"},
            terminal_at = ${exhausted ? now : null},
             next_retry_at = ${exhausted ? now : retryAt(now, attempts)},
             last_error = 'LIVE_REFERENCE',
            lease_token = null, lease_until = null
        where id = ${row.id} and status = 'PROCESSING' and lease_token = ${token}
      `);
      if (exhausted) terminal++; else skipped++;
      continue;
    }

    try {
      await deleteObject(row.object_path);
      const result = await db.execute(sql`
        update private_object_cleanup_jobs
        set status = 'COMPLETED', completed_at = ${now},
            lease_token = null, lease_until = null, last_error = null
        where id = ${row.id} and status = 'PROCESSING' and lease_token = ${token}
      `);
      if (Number(result?.rowCount ?? result?.rows?.length ?? 0) > 0) completed++;
    } catch {
      const exhausted = attempts >= MAX_ATTEMPTS;
      const result = await db.execute(sql`
        update private_object_cleanup_jobs
        set status = ${exhausted ? "TERMINAL" : "PENDING"},
            terminal_at = ${exhausted ? now : null},
             next_retry_at = ${exhausted ? now : retryAt(now, attempts)},
             last_error = 'DELETE_FAILED',
            lease_token = null, lease_until = null
        where id = ${row.id} and status = 'PROCESSING' and lease_token = ${token}
      `);
      if (Number(result?.rowCount ?? result?.rows?.length ?? 0) > 0) {
        if (exhausted) terminal++; else failed++;
      }
    }
  }
  return { completed, failed, terminal, skipped };
}