import { sql, type SQL } from "drizzle-orm";
import type { HealthTransactionResult } from "@workspace/db";
import { evaluateHealthAccessDecision } from "./healthAccessDecision";
import { GarageLockedError } from "./garageAccess";

type Queries = {
  execute(query: SQL): PromiseLike<{ rows: Record<string, any>[] }>;
};

let databaseModule: Promise<typeof import("@workspace/db")> | undefined;
/** Lazy, stable dependency binding only. Never caches a lease, A, epoch or
 * authorization result; every operation still calls the executor separately.
 * A failed import stays failed, without retry or an alternate provider.
 */
export function healthDatabase() {
  return databaseModule ??= import("@workspace/db");
}

export class HealthReadUnavailableError extends Error {
  constructor(message = "Protected Health read unavailable") {
    super(message);
    this.name = "HealthReadUnavailableError";
  }
}

/** Value delivery is opt-in to both terminal acknowledgement AND disposition. */
export function committedHealthValue<T>(result: HealthTransactionResult<T>): T {
  if (result.kind === "COMMITTED" && result.outcome === "COMMIT_CONFIRMED"
    && result.disposition === "RELEASED_CLEAN") return result.value;
  if (result.kind === "ROLLED_BACK" && result.outcome === "ROLLBACK_CONFIRMED"
    && result.disposition === "RELEASED_CLEAN") throw result.rejection;
  throw new HealthReadUnavailableError();
}

/** All queries must use the caller's existing-O protected, leased transaction.
 * Complete population queries below protect only cooperating writers; neither
 * this helper nor a final reread establishes universal issuer exclusion.
 * A is sampled at the legacy resolver's point: after target lookup, before
 * entitlement/population reads. Rechecks IN THIS operation retain that A.
 * A subsequent operation must obtain its own A. Calculation T is never changed.
 */
export async function readHealthAccess(
  tx: Queries, ownerId: string, motorcycleId: string, authorizationAt?: Date,
): Promise<{ authorizationAt: Date } | undefined> {
  const targets = (await tx.execute(sql`
    select id from motorcycles
    where id=${motorcycleId} and owner_id=${ownerId} and deleted_at is null
  `)).rows;
  if (!targets.length) return undefined;
  if (targets.length !== 1 || targets[0].id !== motorcycleId) throw new HealthReadUnavailableError();
  const A = authorizationAt ?? new Date();
  const purchased = (await tx.execute(sql`
    select coalesce(sum(quantity),0) as quantity from billing_entitlements
    where user_id=${ownerId} and kind='purchased_garage_slots' and status='ACTIVE'
  `)).rows;
  if (purchased.length !== 1 || purchased[0].quantity == null) throw new HealthReadUnavailableError();
  const subscriptions = (await tx.execute(sql`
    select status,current_period_ends_at from billing_subscriptions where user_id=${ownerId}
  `)).rows;
  const bikes = (await tx.execute(sql`
    select id,garage_access_type from motorcycles
    where owner_id=${ownerId} and deleted_at is null order by created_at asc,id asc
  `)).rows;
  if (!bikes.some(bike => bike.id === motorcycleId)) throw new HealthReadUnavailableError();
  const decision = evaluateHealthAccessDecision({
    purchasedGarageSlots: Number(purchased[0].quantity),
    subscriptions: subscriptions.map(subscription => ({
      status: subscription.status,
      currentPeriodEndsAt: subscription.current_period_ends_at
        ? new Date(subscription.current_period_ends_at) : null,
    })),
    orderedLiveMotorcycles: bikes.map(bike => ({ id: bike.id, garageAccessType: bike.garage_access_type })),
    motorcycleId, observedAt: A,
  });
  if (decision.kind !== "OBSERVED_DECISION") throw new HealthReadUnavailableError();
  if (!decision.accessible) throw new GarageLockedError();
  return { authorizationAt: A };
}

/** No LIMIT 1: duplicate/malformed CURRENT state is unavailable, not authority. */
export async function readHealthEpoch(tx: Queries, ownerId: string, motorcycleId: string) {
  const rows = (await tx.execute(sql`
    select id from motorcycle_ownerships
    where motorcycle_id=${motorcycleId} and owner_id=${ownerId} and status='CURRENT'
  `)).rows;
  if (!rows.length) return undefined;
  if (rows.length !== 1 || typeof rows[0].id !== "string" || !rows[0].id) {
    throw new HealthReadUnavailableError();
  }
  return rows[0].id as string;
}
