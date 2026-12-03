import { sql } from "drizzle-orm";
import { lockGarageOwner } from "./garageAccess";
import { refundCredits } from "./aiCredits";

/** A bounded reservation lease, not a commercial expiry. Late workers cannot
 * commit a refunded operation. Repeated sweeps are safe across API replicas. */
export async function recoverAbandonedCredits(t: typeof import("@workspace/db"), limit = 50) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 500) throw new Error("Invalid credit recovery batch size");
  const candidates = (await t.db.execute<{ id: string; user_id: string }>(sql`
    select id, user_id from ai_credit_operations
    where status='RESERVED' and created_at < now() - interval '30 minutes'
    order by created_at limit ${limit}
  `)).rows;
  for (const candidate of candidates) {
    await t.db.transaction(async (tx) => {
      await lockGarageOwner(tx, t, candidate.user_id);
      await refundCredits(tx, t, candidate.user_id, candidate.id, "OPERATION_LEASE_EXPIRED");
      await tx.execute(sql`update ai_receipt_proposals set status='EXPIRED', updated_at=now()
        where credit_operation_id=${candidate.id} and status in ('PROCESSING','PENDING')
        and exists (select 1 from ai_credit_operations where id=${candidate.id} and status='REFUNDED')`);
    });
  }
  return candidates.length;
}