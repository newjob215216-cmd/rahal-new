import { sql } from "drizzle-orm";

type Executor = { execute: (query: any) => Promise<any> };
export async function hasDeletionRequest(tx: Executor, userId: string): Promise<boolean> {
  // Pre-0068 rows have no lifecycle_state and still block writes. A deployment
  // without the new migration must not turn every existing account into 503.
  const result = await tx.execute(sql`
    select 1 from account_deletion_requests r where user_id=${userId}
    and to_jsonb(r)->>'lifecycle_state' is distinct from 'ACTIVE' limit 1`);
  return result.rows.length > 0;
}
export function deletionPendingError() {
  return Object.assign(new Error("Account deletion is pending"), { status: 423, code: "ACCOUNT_DELETION_PENDING" });
}
export async function assertDeletionWriteAllowed(tx: Executor, userId: string) {
  if (await hasDeletionRequest(tx, userId)) throw deletionPendingError();
}
/** Existing non-Health synchronization boundary. Always before the account row. */
export async function lockDeletionOwner(tx: Executor, userId: string) {
  await tx.execute(sql`insert into sync_owner_state(owner_id,clear_epoch) values(${userId},0) on conflict do nothing`);
  await tx.execute(sql`select owner_id from sync_owner_state where owner_id=${userId} for update`);
}
export type AccountDispatch = <T>(start: () => Promise<T>) => Promise<T>;
/** Start the actual transport while serialized with acceptance, but do NOT
 * await its response in the transaction. A plain envelope avoids async promise
 * assimilation. Already-started transport cannot be recalled. */
export async function startAccountDispatch<T>(t: any, userId: string, start: () => Promise<T>): Promise<T> {
  const launched = await t.db.transaction(async (tx: Executor) => {
    await lockDeletionOwner(tx, userId);
    await assertDeletionWriteAllowed(tx, userId);
    const response = start();
    // A rejection can arrive before COMMIT; attach a handler immediately.
    void response.catch(() => {});
    return { response };
  });
  return launched.response;
}
export function accountFetch(t: any, userId: string, transport: typeof fetch = fetch): typeof fetch {
  return (input, init) => startAccountDispatch(t, userId, () => transport(input, init));
}
