import { resumeDeletion } from "../lib/accountDeletion";

/** Advances only the disposable fixture clock markers. HTTP acceptance never
 * calls this; production processing uses the recorded recovery deadline. */
export async function expireAccountDeletionFixture(db: typeof import("@workspace/db"), user: string) {
  await db.pool.query(`update account_deletion_requests set
    recovery_until=least(recovery_until,clock_timestamp()-interval '1 second'),
    next_lifecycle_run_at=clock_timestamp()-interval '1 second'
    where user_id=$1 and lifecycle_state='DELETION_PENDING'`, [user]);
  return resumeDeletion(db, user);
}
