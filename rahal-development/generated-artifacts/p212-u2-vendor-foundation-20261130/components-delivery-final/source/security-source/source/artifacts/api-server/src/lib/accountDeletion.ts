import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { minimizePrivateAIDrafts, recordExternalDeletionObligations } from "./accountDeletionRetention";
import { enqueuePrivateObjectCleanup } from "./privateObjectCleanup";
import { isPrivateObjectPath } from "./objectStorage";
import { lockDeletionOwner } from "./accountDeletionState";
export { hasDeletionRequest } from "./accountDeletionState";

// 0066 stores the original disclosure version. The current UI disclosure is
// validated independently, and all recoverable requests have an attempt ID.
export const DELETION_DISCLOSURE_VERSION = "2026-11-24.1";
export const DELETION_CONFIRMATION = "DELETE MY ACCOUNT";
type Executor = { execute: (query: any) => Promise<any> };

/** No object locations, personal payloads, provider errors or arbitrary reasons
 * are exposed. Only controlled category/reason identifiers and counts. */
export async function deletionStatus(db: Executor, userId: string) {
  const result = await db.execute(sql`
    select coalesce(r.attempt_id,r.id) as id,r.status,
      coalesce(r.lifecycle_disclosure_version,r.disclosure_version) as disclosure_version,
      r.created_at,r.updated_at,r.last_error,r.lifecycle_state as "lifecycleState",
      r.recovery_until as "recoveryUntil", clock_timestamp() as "serverTime",
      r.attempt_id is null as "legacyReviewRequired",
      (r.lifecycle_state='DELETION_PENDING' and r.recovery_until>clock_timestamp()) as "canCancel",
      coalesce((select jsonb_agg(jsonb_build_object(
        'category',o.category,'status',o.status,'reason',o.reason,
        'evidence_count',o.evidence_count,'updated_at',o.updated_at) order by o.category)
        from account_deletion_operations o where o.request_id=r.id),'[]'::jsonb) as operations,
      coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'revision',m.revision,'model',m.model))
        from motorcycles m where m.owner_id=r.user_id and m.deleted_at is not null
        and m.purge_at>now()),'[]'::jsonb) as "recoveryMotorcycles"
    from account_deletion_requests r where r.user_id=${userId} and r.lifecycle_state <> 'ACTIVE'`);
  const request = result.rows[0];
  if (!request) return null;
  return { ...request, deletionComplete: request.lifecycleState === "DELETED" };
}

export async function deletionPurchaseChannels(db: Executor, userId: string) {
  const result = await db.execute(sql`select distinct case provider
    when 'apple' then 'APPLE' when 'google' then 'GOOGLE'
    when 'web' then 'WEBSITE' when 'website' then 'WEBSITE' else 'UNKNOWN' end as channel
    from billing_subscriptions where user_id=${userId}
      and status in ('ACTIVE','GRACE_PERIOD','PAST_DUE') order by channel`);
  return result.rows.map((row: { channel: string }) => row.channel);
}

export async function ownerLock(tx: Executor, userId: string) {
  // Same account-row lock as consent/provider admission. Acknowledged
  // acceptance cannot race a later GRANTED decision or scanner dispatch.
  const result = await tx.execute(sql`select id from rahal_users where id=${userId} for no key update`);
  if (!result.rows.length) throw new Error("ACCOUNT_REQUIRED");
}

export function deletionRecoveryDays(configured = process.env.ACCOUNT_DELETION_RECOVERY_DAYS) {
  if (configured === undefined) return 30;
  if (!/^[1-9][0-9]{0,2}$/.test(configured) || Number(configured) > 365) {
    throw new Error("INVALID_DELETION_RECOVERY_WINDOW");
  }
  return Number(configured);
}

export async function appendDeletionEvent(tx: Executor, attemptId: string, event: string) {
  await tx.execute(sql`insert into account_deletion_transitions(attempt_id,event)
    values (${attemptId},${event}) on conflict do nothing`);
}

export async function acceptDeletion(t: any, userId: string) {
  return t.db.transaction(async (tx: Executor) => {
    await lockDeletionOwner(tx, userId);
    await ownerLock(tx, userId);
    const prior = await tx.execute(sql`select id,lifecycle_state,updated_at,attempt_id
      from account_deletion_requests where user_id=${userId} for update`);
    const previous = prior.rows[0];
    if (previous && previous.lifecycle_state !== "ACTIVE") return previous.attempt_id as string | null;
    // Persistent per-owner cooldown prevents accept/cancel churn from creating
    // unbounded revocation work. Existing idempotent requests are unaffected.
    const allowed = await tx.execute(sql`select not exists (
      select 1 from account_deletion_requests where user_id=${userId}
      and lifecycle_state='ACTIVE' and updated_at>clock_timestamp()-interval '1 minute') as allowed`);
    if (!allowed.rows[0].allowed) {
      throw Object.assign(new Error("DELETION_REQUEST_RATE_LIMITED"), { status: 429 });
    }
    const days = deletionRecoveryDays();
    const attempt = randomUUID();
    await tx.execute(sql`
      with stamp as (select clock_timestamp() as requested)
      insert into account_deletion_requests(id,user_id,disclosure_version,attempt_id,lifecycle_disclosure_version,
        created_at,updated_at,recovery_until,next_lifecycle_run_at)
      select ${attempt},${userId},'2026-10-26.1',${attempt},${DELETION_DISCLOSURE_VERSION},requested,requested,
        requested+(${days}::int * interval '24 hours'),requested from stamp
      on conflict(user_id) do update set attempt_id=excluded.attempt_id,
        lifecycle_disclosure_version=excluded.lifecycle_disclosure_version,
        lifecycle_state='DELETION_REQUESTED', status='REQUESTED', last_error=null,
        created_at=excluded.created_at, updated_at=excluded.updated_at,
        recovery_until=excluded.recovery_until, next_lifecycle_run_at=excluded.next_lifecycle_run_at,
        lifecycle_attempts=0,sessions_revoked_at=null,lifecycle_claim=null,lifecycle_lease_until=null`);
    await appendDeletionEvent(tx, attempt, "REQUESTED");
    // This revokes future admission, not already transmitted data. It remains
    // an append-only decision receipt, not an erasure/completion receipt.
    await tx.execute(sql`
      insert into scanner_consent_decisions(user_id,purpose,version,state)
      values (${userId},'smart_scanner_external_ai_processing','2026-10-25.1','WITHDRAWN')`);
    return attempt;
  });
}

export async function cancelDeletion(t: any, userId: string, attemptId: string) {
  return t.db.transaction(async (tx: Executor) => {
    await lockDeletionOwner(tx, userId);
    await ownerLock(tx, userId);
    const result = await tx.execute(sql`update account_deletion_requests
      set lifecycle_state='ACTIVE',updated_at=clock_timestamp(),next_lifecycle_run_at=null,
        lifecycle_claim=null,lifecycle_lease_until=null
      where user_id=${userId} and attempt_id=${attemptId}
        and lifecycle_state='DELETION_PENDING' and recovery_until>clock_timestamp()
      returning attempt_id`);
    if (!result.rows.length) return false;
    // The prior withdrawal is an immutable privacy decision. A canceled
    // deletion never silently grants optional processing consent again.
    await appendDeletionEvent(tx, attemptId, "CANCELED");
    return true;
  });
}

/** Only performs historically approved personal cleanup after the deadline.
 * Shared, financial and identity disposition cannot be inferred from it. */
export async function resumeDeletion(t: any, userId: string) {
    return t.db.transaction(async (tx: Executor) => {
      await lockDeletionOwner(tx, userId);
      await ownerLock(tx, userId);
      const result = await tx.execute(sql`
        select id,attempt_id,lifecycle_attempts from account_deletion_requests
        where user_id=${userId} and lifecycle_state='DELETION_PENDING'
        and recovery_until<=clock_timestamp() and next_lifecycle_run_at<=clock_timestamp()
        and lifecycle_attempts<5 for update`);
      const request = result.rows[0];
      if (!request) return deletionStatus(tx, userId);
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
      await minimizePrivateAIDrafts(tx, userId);
      await record("personal_ai_drafts", "COMPLETED", "TERMINAL_PRIVATE_OCR_AND_VOICE_PAYLOADS_MINIMIZED");

      // Remove direct presentation/contact data from the primary profile.
      // The opaque, non-deliverable address satisfies the existing NOT NULL
      // contract without changing the immutable FK anchor or scope of any
      // ownership, audit or financial record. Pending bootstrap cannot refill it.
      const erased = await tx.execute(sql`
        update rahal_users set email=case when email like '%@account-deletion.invalid' then email
          else ${`erased-${randomUUID()}@account-deletion.invalid`} end,
          display_name=null,username=null,username_canonical=null,
          username_last_changed_at=null,username_change_window_started_at=null,
          username_change_window_count=0,preferred_locale='en'
        where id=${userId}
        returning id`);
      if (erased.rows.length !== 1) throw new Error("DELETION_STEP_FAILED");
      await record("personal_profile", "COMPLETED", "CONTACT_AND_DISPLAY_FIELDS_REMOVED");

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
        ["profile_audit_consent_billing", "AUDIT_CONSENT_AND_BILLING_JURISDICTION_REQUIRED"],
        ["device_local_state", "DEVICE_ERASURE_NOT_VERIFIED"],
      ]) await record(category, "BLOCKED", reason);
      await recordExternalDeletionObligations(tx, request.attempt_id, userId);
      await record("clerk_identity", "BLOCKED", "WAIT_FOR_ACCOUNT_LINK_DISPOSITION");
      await record("processor_cleanup", "BLOCKED", "PROCESSOR_INVENTORY_AND_CONTRACT_REQUIRED");
      await record("backup_expiration", "BLOCKED", "BACKUP_EXPIRATION_AND_RESTORE_CONTROL_UNVERIFIED");
      // Preserve the aggregated legacy category for clients and records
      // alongside explicit processor and backup dispositions.
      await record("external_processors_and_backups", "BLOCKED", "EXTERNAL_DELETION_OBLIGATIONS_UNRESOLVED");
      await appendDeletionEvent(tx, request.attempt_id, "CLEANUP_DEFERRED");
      await tx.execute(sql`update account_deletion_requests set status=${current ? "ACTION_REQUIRED" : "BLOCKED"},
        lifecycle_attempts=0,updated_at=now(),last_error=null,
        next_lifecycle_run_at=case when ${!blocked && cleanup.pending > 0}
          then clock_timestamp()+interval '5 minutes' else null end where id=${request.id}`);
      } catch {
        // Keep the original owner/request locks while rolling back only work.
        // A failed attempt cannot overwrite a later successful retry.
        await tx.execute(sql`rollback to savepoint deletion_work`);
        await tx.execute(sql`update account_deletion_requests set status='FAILED',
          lifecycle_attempts=lifecycle_attempts+1,
          next_lifecycle_run_at=case when lifecycle_attempts+1>=5 then null
            else clock_timestamp()+((1 << lifecycle_attempts)*interval '1 minute') end,
          last_error='DELETION_STEP_FAILED',updated_at=now() where id=${request.id}`);
      }
      await tx.execute(sql`release savepoint deletion_work`);
      // Read under the same owner/request locks. The transaction promise only
      // exposes this snapshot after COMMIT; no fallible post-commit reread.
      return deletionStatus(tx, userId);
    });
}
