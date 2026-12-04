import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { assertDeletionWriteAllowed } from "./accountDeletionState";

export const PLUS_STATUSES = new Set(["ACTIVE", "GRACE_PERIOD", "PAST_DUE", "CANCELED"]);

export class GarageCapacityError extends Error {
  code = "GARAGE_CAPACITY_EXCEEDED";
  constructor(message = "Garage capacity has been reached") {
    super(message);
    this.name = "GarageCapacityError";
  }
}

export class GarageLockedError extends Error {
  code = "GARAGE_MOTORCYCLE_LOCKED";
  status = 423;
  constructor() {
    super("This motorcycle is locked by current garage entitlements");
    this.name = "GarageLockedError";
  }
}

export type GarageAccessState = {
  includedGarage: number;
  purchasedGarageSlots: number;
  plusSubscription: boolean;
  premiumAi: boolean;
  capacity: number;
  used: number;
  available: number;
  ownedMotorcycles: number;
  subscriptionOnlyMotorcycles: number;
  lockedMotorcycles: number;
};

async function activePurchasedSlots(tx: any, t: any, userId: string) {
  const rows = await tx.select({ quantity: sql<number>`coalesce(sum(${t.billingEntitlementsTable.quantity}), 0)` })
    .from(t.billingEntitlementsTable)
    .where(and(
      eq(t.billingEntitlementsTable.userId, userId),
      eq(t.billingEntitlementsTable.kind, "purchased_garage_slots"),
      eq(t.billingEntitlementsTable.status, "ACTIVE"),
    ));
  return Number(rows[0]?.quantity ?? 0);
}

async function plusCurrentlyGranting(tx: any, t: any, userId: string, now = new Date()) {
  const subscriptions = await tx.select({
    status: t.billingSubscriptionsTable.status,
    currentPeriodEndsAt: t.billingSubscriptionsTable.currentPeriodEndsAt,
  }).from(t.billingSubscriptionsTable).where(eq(t.billingSubscriptionsTable.userId, userId));
  return subscriptions.some((subscription: any) => PLUS_STATUSES.has(subscription.status) &&
    Boolean(subscription.currentPeriodEndsAt && new Date(subscription.currentPeriodEndsAt) > now));
}

/**
 * Must be called while the existing per-owner sync lock is held. Null
 * classifications are assigned deterministically; permanent capacity growth
 * may promote subscription-only rows, but an OWNED row is never demoted.
 */
export async function reconcileGarageClassifications(tx: any, t: any, userId: string, now = new Date()) {
  const purchased = await activePurchasedSlots(tx, t, userId);
  const plus = await plusCurrentlyGranting(tx, t, userId, now);
  const ownedLimit = 1 + purchased;
  const totalCapacity = Math.max(ownedLimit, plus ? 5 : ownedLimit);
  const bikes = await tx.select({
    id: t.motorcyclesTable.id,
    garageAccessType: t.motorcyclesTable.garageAccessType,
  }).from(t.motorcyclesTable).where(and(
    eq(t.motorcyclesTable.ownerId, userId),
    isNull(t.motorcyclesTable.deletedAt),
  )).orderBy(asc(t.motorcyclesTable.createdAt), asc(t.motorcyclesTable.id));
  let owned = 0;
  let subscriptionOnly = 0;
  const assignments = bikes.map((bike: any) => ({ ...bike }));
  for (const bike of assignments) {
    if (bike.garageAccessType) {
      if (bike.garageAccessType === "OWNED") owned++;
      else subscriptionOnly++;
      continue;
    }
    const type = owned < ownedLimit ? "OWNED" : "SUBSCRIPTION_ONLY";
    await tx.update(t.motorcyclesTable).set({ garageAccessType: type, updatedAt: now })
      .where(eq(t.motorcyclesTable.id, bike.id));
    bike.garageAccessType = type;
    if (type === "OWNED") owned++;
    else subscriptionOnly++;
  }
  // Permanent capacity growth promotes the earliest deterministic
  // subscription-only rows. Existing OWNED rows are never demoted.
  if (owned < ownedLimit) {
    for (const bike of assignments) {
      if (owned >= ownedLimit || bike.garageAccessType !== "SUBSCRIPTION_ONLY") continue;
      await tx.update(t.motorcyclesTable).set({ garageAccessType: "OWNED", updatedAt: now })
        .where(eq(t.motorcyclesTable.id, bike.id));
      bike.garageAccessType = "OWNED";
      owned++;
      subscriptionOnly--;
    }
  }
  return { purchased, plus, ownedLimit, totalCapacity, bikes: assignments, owned, subscriptionOnly };
}

export function garageBikeIsAccessible(classification: { bikes: any[]; totalCapacity: number; plus: boolean }, bike: any) {
  const index = classification.bikes.findIndex((candidate) => candidate.id === bike.id);
  if (index < 0 || index >= classification.totalCapacity) return false;
  return bike.garageAccessType === "OWNED" || classification.plus;
}

export async function assertGarageBikeAccessible(tx: any, t: any, userId: string, bike: any) {
  const classification = await reconcileGarageClassifications(tx, t, userId);
  const current = classification.bikes.find((candidate: any) => candidate.id === bike.id) ?? bike;
  if (!garageBikeIsAccessible(classification, current)) throw new GarageLockedError();
  // Classification intentionally selects only identity/access fields. Keep
  // the authoritative motorcycle row when returning an accessible bike so
  // callers do not silently lose permanent identity, revision, or metadata.
  return { classification, bike: { ...bike, ...current } };
}

/** Resolve an owner's bike and enforce current entitlements without revealing
 * whether an id exists under a different owner. Callers must hold the owner
 * lock before invoking this helper when they will mutate anything. */
export async function resolveAccessibleMotorcycle(tx: any, t: any, userId: string, motorcycleId: string) {
  const bike = (await tx.select().from(t.motorcyclesTable).where(and(
    eq(t.motorcyclesTable.id, motorcycleId),
    eq(t.motorcyclesTable.ownerId, userId),
    isNull(t.motorcyclesTable.deletedAt),
  )).limit(1))[0];
  if (!bike) return undefined;
  return (await assertGarageBikeAccessible(tx, t, userId, bike)).bike;
}

export async function garageAccessState(tx: any, t: any, userId: string, now = new Date()): Promise<GarageAccessState> {
  // The included slot is a durable system entitlement, not a client claim.
  await tx.insert(t.billingEntitlementsTable).values({
    id: `billing-entitlement:${userId}:included_garage`,
    userId,
    kind: "included_garage",
    sourceType: "SYSTEM",
    sourceId: userId,
    quantity: 1,
    status: "ACTIVE",
    validUntil: null,
    updatedAt: now,
  }).onConflictDoNothing();
  const classification = await reconcileGarageClassifications(tx, t, userId, now);
  const premium = await tx.select({ quantity: sql<number>`coalesce(sum(${t.billingEntitlementsTable.quantity}), 0)` })
    .from(t.billingEntitlementsTable).where(and(
      eq(t.billingEntitlementsTable.userId, userId),
      eq(t.billingEntitlementsTable.kind, "premium_ai"),
      eq(t.billingEntitlementsTable.status, "ACTIVE"),
      sql`(${t.billingEntitlementsTable.validUntil} is null or ${t.billingEntitlementsTable.validUntil} > ${now})`,
    ));
  const locked = classification.plus
    ? Math.max(0, classification.bikes.length - classification.totalCapacity)
    : classification.subscriptionOnly + Math.max(0, classification.owned - classification.ownedLimit);
  return {
    includedGarage: 1,
    purchasedGarageSlots: classification.purchased,
    plusSubscription: classification.plus,
    premiumAi: Number(premium[0]?.quantity ?? 0) > 0 || classification.plus,
    capacity: classification.totalCapacity,
    used: classification.bikes.length,
    available: Math.max(0, classification.totalCapacity - classification.bikes.length),
    ownedMotorcycles: classification.owned,
    subscriptionOnlyMotorcycles: classification.subscriptionOnly,
    lockedMotorcycles: locked,
  };
}

export async function assertGarageCapacity(tx: any, t: any, userId: string) {
  const state = await garageAccessState(tx, t, userId);
  if (state.used >= state.capacity) {
    throw new GarageCapacityError(`Garage capacity is ${state.capacity}; delete a motorcycle or obtain verified entitlement`);
  }
  return state;
}

export async function lockGarageOwner(tx: any, t: any, userId: string, protectedWrite = false) {
  await tx.insert(t.syncOwnerStateTable).values({ ownerId: userId, clearEpoch: 0 }).onConflictDoNothing();
  await tx.select({ ownerId: t.syncOwnerStateTable.ownerId }).from(t.syncOwnerStateTable)
    .where(eq(t.syncOwnerStateTable.ownerId, userId)).for("update");
  if (protectedWrite) await assertDeletionWriteAllowed(tx, userId);
}
