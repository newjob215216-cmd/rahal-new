import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { enqueuePrivateObjectCleanup } from "./privateObjectCleanup";
import { isPrivateObjectPath } from "./objectStorage";
import { lockDeletionOwner } from "./accountDeletionState";
export { hasDeletionRequest } from "./accountDeletionState";

export const DELETION_DISCLOSURE_VERSION = "2026-10-26.1";
export const DELETION_CONFIRMATION = "DELETE MY ACCOUNT";
type Executor = { execute: (query: any) => Promise<any> };

/** No object locations, personal payloads, provider errors or arbitrary reasons
 * are exposed. Only controlled category/reason identifiers and counts. */
export async function deletionStatus(db: Executor, userId: string) {
  const result = await db.execute(sql`
    select r.id,r.status,r.disclosure_version,r.created_at,r.updated_at,r.last_error,
      coalesce((select jsonb_agg(jsonb_build_object(
        'category',o.category,'status',o.status,'reason',o.reason,
        'evidence_count',o.evidence_count,'updated_at',o.updated_at) order by o.category)
        from account_deletion_operations o where o.request_id=r.id),'[]'::jsonb) as operations,
      coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'revision',m.revision,'model',m.model))
        from motorcycles m where m.owner_id=r.user_id and m.deleted_at is not null
        and m.purge_at>now()),'[]'::jsonb) as "recoveryMotorcycles"
    from account_deletion_requests r where r.user_id=${userId}`);
  const request = result.rows[0];
  if (!request) return null;
  return { ...request, deletionComplete: false };
}

async function ownerLock(tx: Executor, userId: string) {
  // Same account-row lock as consent/provider admission. Acknowledged
  // acceptance cannot race a later GRANTED decision or scanner dispatch.
  const result = await tx.execute(sql`select id from rahal_users where id=${userId} for no key update`);
  if (!result.rows.length) throw new Error("ACCOUNT_REQUIRED");
}

export async function acceptDeletion(t: any, userId: string) {
  await t.db.transaction(async (tx: Executor) => {
    await lockDeletionOwner(tx, userId);
    await ownerLock(tx, userId);
    const prior = await tx.execute(sql`select id from account_deletion_requests where user_id=${userId}`);
    if (prior.rows.length) return;
    await tx.execute(sql`
      insert into account_deletion_requests(id,user_id,disclosure_version)
      values (${randomUUID()},${userId},${DELETION_DISCLOSURE_VERSION})`);
    // This revokes future admission, not already transmitted data. It remains
    // an append-only decision receipt, not an erasure/completion receipt.
    await tx.execute(sql`
      insert into scanner_consent_decisions(user_id,purpose,version,state)
      values (${userId},'smart_scanner_external_ai_processing','2026-10-25.1','WITHDRAWN')`);
  });
}

/** An authenticated explicit retry is the bounded coordinator in this slice.
 * No startup worker or automatic provider/Clerk deletion is introduced. */
export async function resumeDeletion(t: any, userId: string) {
    return t.db.transaction(async (tx: Executor) => {
      await lockDeletionOwner(tx, userId);
      await ownerLock(tx, userId);
      const result = await tx.execute(sql`
        select id from account_deletion_requests where user_id=${userId} for update`);
      const request = result.rows[0];
      if (!request) throw new Error("DELETION_REQUEST_REQUIRED");
      await tx.execute(sql`savepoint deletion_work`);
      try {
      await tx.execute(sql`update account_deletion_requests set status='PROCESSING',
        last_error=null,updated_at=now() where id=${request.id}`);
      const record = async (category: string, status: string, reason: string, count = 0) => {
        await tx.execute(sql`
          insert into account_deletion_operations(request_id,category,status,reason,evidence_count)
          values (${request.id},${category},${status},${reason},${count})
          on conflict(request_id,category) do update set status=excluded.status,
            reason=excluded.reason,evidence_count=excluded.evidence_count,updated_at=now()`);
      };
      await record("optional_processing", "COMPLETED", "NEW_PROCESSING_BLOCKED");
      // Raw private conversations are separable from canonical bike history.
      // Grounding audit receipts are NOT erased; their FK uses SET NULL.
      await tx.execute(sql`delete from ai_messages where conversation_id in
        (select id from ai_conversations where owner_id=${userId})`);
      await tx.execute(sql`delete from ai_conversations where owner_id=${userId}`);
      const remaining = await tx.execute(sql`select count(*)::int as n from ai_conversations where owner_id=${userId}`);
      if (remaining.rows[0].n !== 0) throw new Error("DELETION_STEP_FAILED");
      await record("personal_conversations", "COMPLETED", "DATABASE_ABSENCE_VERIFIED");

      // Only expired, unused private claims are safe candidates here. Other
      // media may be shared evidence: no blanket deletion or detach permission.
      await tx.execute(sql`insert into account_deletion_cleanup_candidates(request_id,object_path)
        select ${request.id},object_path from private_upload_claims
        where owner_id=${userId} and consumed_at is null and expires_at < now() on conflict do nothing`);
      const expired = await tx.execute(sql`select object_path from account_deletion_cleanup_candidates where request_id=${request.id}`);
      await enqueuePrivateObjectCleanup(tx, expired.rows.map((r: any) => r.object_path), {
        ownerScope: userId, objectType: "ACCOUNT_ATTACHMENT", reason: "ACCOUNT_DELETE",
      });
      await tx.execute(sql`insert into account_deletion_cleanup_links(request_id,job_id)
        select ${request.id},j.id from private_object_cleanup_jobs j
        join account_deletion_cleanup_candidates c on c.object_path=j.object_path
        where c.request_id=${request.id} and j.owner_scope=${userId}
        on conflict do nothing`);
      const jobs = await tx.execute(sql`
        select count(*)::int as total,
          count(*) filter(where j.status <> 'COMPLETED')::int as pending,
          count(*) filter(where j.status = 'TERMINAL'
            or (j.status='COMPLETED' and j.completed_at is null)
            or j.owner_scope is distinct from ${userId})::int as terminal
        from account_deletion_cleanup_links l join private_object_cleanup_jobs j on j.id=l.job_id
        where l.request_id=${request.id}`);
      const cleanup = jobs.rows[0];
      const unlinked = await tx.execute(sql`select count(*)::int as n
        from account_deletion_cleanup_candidates c left join private_object_cleanup_jobs j
          on j.object_path=c.object_path and j.owner_scope=${userId}
        left join account_deletion_cleanup_links l on l.request_id=c.request_id and l.job_id=j.id
        where c.request_id=${request.id} and l.job_id is null`);
      const invalid = expired.rows.some((r: any) => !isPrivateObjectPath(r.object_path));
      const blocked = invalid || unlinked.rows[0].n > 0 || cleanup.terminal > 0;
      await record("expired_private_objects", blocked ? "BLOCKED" : cleanup.pending ? "WAITING" : "COMPLETED",
        blocked ? "CLEANUP_REQUIRES_REVIEW" : cleanup.pending ? "CLEANUP_JOB_PENDING" : "CLEANUP_JOB_COMPLETION_VERIFIED",
        cleanup.total + unlinked.rows[0].n);
      // Metadata is removed only for provider-confirmed jobs; scheduling is
      // never mistaken for successful deletion.
      await tx.execute(sql`delete from private_upload_claims c using account_deletion_cleanup_links l,
        private_object_cleanup_jobs j where l.request_id=${request.id} and l.job_id=j.id
        and j.status='COMPLETED' and j.completed_at is not null and j.owner_scope=${userId}
        and c.object_path=j.object_path and c.owner_id=${userId}
        and c.object_path ~ '^/objects/uploads/[a-zA-Z0-9-]{1,128}$'
        and c.consumed_at is null and c.expires_at < now()`);
      const ownership = await tx.execute(sql`
        select (select count(*)::int from motorcycles where owner_id=${userId}) as current,
        (select count(*)::int from motorcycle_ownerships where owner_id=${userId} and status='CURRENT') as active_events,
        (select count(*)::int from motorcycle_ownerships where owner_id=${userId} and status <> 'CURRENT') as historical`);
      const counts = ownership.rows[0];
      const current = Math.max(counts.current, counts.active_events);
      await record("current_ownership", current ? "ACTION_REQUIRED" : "COMPLETED",
        counts.current !== counts.active_events ? "OWNER_STATE_CONFLICT_REQUIRES_REVIEW" :
          current ? "USE_EXISTING_OWNERSHIP_TRANSFER" : "NO_CURRENT_OWNERSHIP", current);
      await record("historical_ownership", counts.historical ? "BLOCKED" : "COMPLETED",
        counts.historical ? "HISTORICAL_PERSONAL_DATA_DISPOSITION_REQUIRED" : "NO_HISTORICAL_OWNERSHIP", counts.historical);
      for (const [category, reason] of [
        ["shared_history_and_media", "SHARED_PERSONAL_DATA_CLASSIFICATION_REQUIRED"],
        ["profile_audit_consent_billing", "NARROW_RETENTION_AND_IDENTITY_DISPOSITION_REQUIRED"],
        ["external_processors_and_backups", "EXTERNAL_DELETION_OBLIGATIONS_UNRESOLVED"],
        ["clerk_identity", "WAIT_FOR_APPLICATION_AND_PROVIDER_DISPOSITIONS"],
        ["device_local_state", "DEVICE_ERASURE_NOT_VERIFIED"],
      ]) await record(category, "BLOCKED", reason);
      await tx.execute(sql`update account_deletion_requests set status=${current ? "ACTION_REQUIRED" : "BLOCKED"},
        updated_at=now(),last_error=null where id=${request.id}`);
      } catch {
        // Keep the original owner/request locks while rolling back only work.
        // A failed attempt cannot overwrite a later successful retry.
        await tx.execute(sql`rollback to savepoint deletion_work`);
        await tx.execute(sql`update account_deletion_requests set status='FAILED',
          last_error='DELETION_STEP_FAILED',updated_at=now() where id=${request.id}`);
      }
      await tx.execute(sql`release savepoint deletion_work`);
      // Read under the same owner/request locks. The transaction promise only
      // exposes this snapshot after COMMIT; no fallible post-commit reread.
      return deletionStatus(tx, userId);
    });
}
