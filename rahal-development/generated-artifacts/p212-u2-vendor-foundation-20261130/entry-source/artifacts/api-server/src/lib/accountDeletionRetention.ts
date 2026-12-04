import { sql, type SQL } from "drizzle-orm";

type Executor = { execute(query: SQL): Promise<unknown> };

// Source-known candidates, not a statement that an adapter was deployed or
// a processor received this user's data. No provider calls in this module.
const sourceKnownObligations = [
  ["CLERK", "DELETE_OR_RETURN", "WAIT_FOR_ACCOUNT_LINK_DISPOSITION"],
  ["REPLIT_OBJECT_STORAGE", "DELETE_OR_RETURN", "REPLIT_STORAGE_SCOPE_AND_CONTRACT_UNVERIFIED"],
  ["CLOUDFLARE_R2", "DELETE_OR_RETURN", "R2_SCOPE_AND_CONTRACT_UNVERIFIED"],
  ["OPENAI_DIRECT", "DELETE_OR_RETURN", "DIRECT_AI_SCOPE_AND_CONTRACT_UNVERIFIED"],
  ["OPENAI_GATEWAY", "DELETE_OR_RETURN", "AI_GATEWAY_SCOPE_AND_CONTRACT_UNVERIFIED"],
  ["EXTERNAL_MAPS", "DELETE_OR_RETURN", "MAP_OPERATOR_AND_CONTRACT_UNVERIFIED"],
  ["OTHER_PROCESSORS", "DELETE_OR_RETURN", "PROCESSOR_INVENTORY_AND_CONTRACT_REQUIRED"],
  ["DATABASE_BACKUPS", "BACKUP_EXPIRATION", "BACKUP_EXPIRATION_AND_RESTORE_CONTROL_UNVERIFIED"],
] as const;

export async function recordExternalDeletionObligations(tx: Executor, attemptId: string, userId: string) {
  const values = sourceKnownObligations.map(([provider, operation, reason]) =>
    sql`(${attemptId},${provider},${operation},'BLOCKED',${reason})`);
  // The existing subscription and purchase records can establish a store
  // relationship. Inactive records still matter for retention review.
  // Nothing here requests cancellation or dispatches a deletion instruction.
  await tx.execute(sql`
    insert into account_deletion_external_obligations (attempt_id,provider,operation,status,blocked_reason)
    values ${sql.join(values, sql`, `)}
    on conflict(attempt_id,provider) do nothing`);
  await tx.execute(sql`
    insert into account_deletion_external_obligations (attempt_id,provider,operation,status,blocked_reason)
    select ${attemptId},store_name,'RESTRICTED_RETENTION_REVIEW','BLOCKED','STORE_RETENTION_TERMS_UNVERIFIED'
      from (select case provider when 'apple' then 'APPLE_APP_STORE' when 'google' then 'GOOGLE_PLAY' end as store_name
        from (select provider from billing_subscriptions where user_id=${userId}
          union select provider from billing_purchases where user_id=${userId}) billing
        where provider in ('apple','google')) stores
    on conflict(attempt_id,provider) do nothing`);
}

/** Private draft/cache payloads are not shared evidence. Keep committed OCR
 * records, in-flight work, credit/charge metadata, object pointers and
 * cleanup state. Other media kinds can contain verified bike observations
 * and stay behind classification. Called only inside the locked expiry step. */
export async function minimizePrivateAIDrafts(tx: Executor, userId: string) {
  await tx.execute(sql`update ai_receipt_proposals
    set ocr_data=jsonb_strip_nulls(jsonb_build_object('ownershipEpoch',ocr_data->'ownershipEpoch',
      'errorCode',ocr_data->'errorCode'))
    where user_id=${userId} and status in ('CANCELLED','EXPIRED','FAILED')
      and jsonb_typeof(ocr_data)='object'
      and (ocr_data - 'ownershipEpoch' - 'errorCode') <> '{}'::jsonb`);

  await tx.execute(sql`update ai_media_requests set result=null
    where user_id=${userId} and media_type='VOICE'
      and status in ('COMPLETED','FAILED','UNAVAILABLE') and result is not null`);
  await tx.execute(sql`update ai_credit_operations set response=response-'transcript'
    where user_id=${userId} and operation='VOICE_TRANSCRIPTION'
      and status in ('COMMITTED','REFUNDED') and jsonb_typeof(response)='object'
      and response ? 'transcript'`);
}
