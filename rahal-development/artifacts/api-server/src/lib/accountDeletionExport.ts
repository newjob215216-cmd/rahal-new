import { sql } from "drizzle-orm";

type Db = typeof import("@workspace/db");
const PAGE_SIZE = 20;

export async function readPersonalExport(t: Db, userId: string, after: string | null, recoveryAttempt: string | null) {
  // Deliberate allowlist: no credentials, provider identifiers, shared bike
  // evidence, billing receipts, or data associated with anyone else's account.
  const result = await t.db.execute<{
    profile: { email: string; username: string | null; displayName: string | null } | null;
    messages: Array<{ id: string; content: string }>;
  }>(sql`select
    (select jsonb_build_object('email',email,'username',username,'displayName',display_name)
      from rahal_users where id=${userId}) as profile,
    coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'content',q.content) order by q.id)
      from (select m.id,m.content from ai_messages m
        join ai_conversations c on c.id=m.conversation_id
        where c.owner_id=${userId} and m.role='user'
          and (${after}::text is null or m.id>${after})
        order by m.id limit ${PAGE_SIZE + 1}) q),'[]'::jsonb) as messages
    where case when ${recoveryAttempt}::text is null then not exists (
      select 1 from account_deletion_requests where user_id=${userId} and lifecycle_state<>'ACTIVE'
    ) else exists (
      select 1 from account_deletion_requests where user_id=${userId}
        and attempt_id=${recoveryAttempt} and lifecycle_state='DELETION_PENDING'
        and sessions_revoked_at is not null and recovery_until>clock_timestamp()
    ) end`);
  const row = result.rows[0];
  if (!row?.profile) return null;
  const messages = row.messages.slice(0, PAGE_SIZE);
  return { profile: row.profile, messages,
    nextCursor: row.messages.length > PAGE_SIZE ? messages.at(-1)!.id : null };
}
