import { garageBikeIsAccessible, PLUS_STATUSES } from "./garageAccess";

export type HealthAccessObservation = {
  /** Number(coalesce(sum(quantity), 0)) for this owner's ACTIVE purchased_garage_slots.
   * Preserve the existing query's filters; it does not filter validUntil. */
  purchasedGarageSlots: number;
  /** All of this owner's subscriptions, not just a selected granting row. */
  subscriptions: readonly {
    status: string;
    currentPeriodEndsAt: Date | null;
  }[];
  /** Complete owner-scoped, nondeleted population, in the database's existing
   * created_at ASC, id ASC order. Do not re-sort in JavaScript or trim to capacity.
   * This input contract is NOT proof of completeness, ordering, or protection. */
  orderedLiveMotorcycles: readonly {
    id: string;
    garageAccessType: "OWNED" | "SUBSCRIPTION_ONLY" | null;
  }[];
  motorcycleId: string;
  /** Supplied observation time; not Authorization A or reusable authority. */
  observedAt: Date;
};

export type HealthAccessDecision =
  | { kind: "OBSERVED_DECISION"; accessible: boolean }
  | { kind: "OBSERVED_NOT_FOUND" }
  | {
    kind: "RECONCILIATION_REQUIRED";
    reason: "NULL_CLASSIFICATION" | "PERMANENT_PROMOTION_PENDING";
  }
  | { kind: "INVALID_OBSERVATION" };

/**
 * Pure decision isolation, not a protected authorization grant. The Health
 * read adapter supplies observations; this function certifies no SQL or locks.
 *
 * Equivalence domain: valid, complete, correctly ordered observations for which
 * the existing reconciliation would perform NO writes. Null classifications or
 * pending promotions yield no decision: no virtual assignments, promotion,
 * demotion, reconciliation, SQL, locks, initialization, or clock read occurs.
 *
 * In that domain ownedLimit/totalCapacity/Plus and the final predicate match
 * garageAccess exactly. Stored classifications are used only AFTER establishing
 * that reconciliation would leave them unchanged for this observation.
 *
 * A future caller must separately prove owner/live scope, complete E/S/M
 * populations (including membership changes), ordering and protected fresh
 * evaluation. Existing O alone proves none of those. This function establishes
 * neither transaction disposition nor ownership-epoch/history authorization.
 * Do not replace production access checks with this partial-domain component.
 */
export function evaluateHealthAccessDecision(
  observation: HealthAccessObservation,
): HealthAccessDecision {
  const { purchasedGarageSlots, subscriptions, orderedLiveMotorcycles, motorcycleId, observedAt } = observation;
  if (!Number.isSafeInteger(purchasedGarageSlots) || purchasedGarageSlots < 0
    || !Number.isSafeInteger(1 + purchasedGarageSlots)
    || !Number.isFinite(observedAt.getTime())
    || !motorcycleId
    || orderedLiveMotorcycles.some((bike) => !bike.id
      || ![null, "OWNED", "SUBSCRIPTION_ONLY"].includes(bike.garageAccessType))
    || new Set(orderedLiveMotorcycles.map((bike) => bike.id)).size !== orderedLiveMotorcycles.length) {
    return { kind: "INVALID_OBSERVATION" };
  }
  const bike = orderedLiveMotorcycles.find((candidate) => candidate.id === motorcycleId);
  // The existing resolver returns missing before it invokes reconciliation.
  if (!bike) return { kind: "OBSERVED_NOT_FOUND" };
  if (orderedLiveMotorcycles.some((candidate) => candidate.garageAccessType === null)) {
    return { kind: "RECONCILIATION_REQUIRED", reason: "NULL_CLASSIFICATION" };
  }
  const ownedLimit = 1 + purchasedGarageSlots;
  const owned = orderedLiveMotorcycles.filter((candidate) => candidate.garageAccessType === "OWNED").length;
  if (owned < ownedLimit
    && orderedLiveMotorcycles.some((candidate) => candidate.garageAccessType === "SUBSCRIPTION_ONLY")) {
    return { kind: "RECONCILIATION_REQUIRED", reason: "PERMANENT_PROMOTION_PENDING" };
  }
  const plus = subscriptions.some((subscription) => PLUS_STATUSES.has(subscription.status)
    && Boolean(subscription.currentPeriodEndsAt && new Date(subscription.currentPeriodEndsAt) > observedAt));
  const totalCapacity = Math.max(ownedLimit, plus ? 5 : ownedLimit);
  return {
    kind: "OBSERVED_DECISION",
    accessible: garageBikeIsAccessible({ bikes: [...orderedLiveMotorcycles], totalCapacity, plus }, bike),
  };
}
