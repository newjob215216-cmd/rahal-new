import type { BillingEntitlements, BillingSubscription, GarageAccess } from "@workspace/api-client-react";

export const BILLING_SUBSCRIPTION_STATUSES = [
  "ACTIVE",
  "GRACE_PERIOD",
  "PAST_DUE",
  "CANCELED",
  "EXPIRED",
  "REVOKED",
] as const;

export type BillingSubscriptionStatusName = typeof BILLING_SUBSCRIPTION_STATUSES[number];

export function isBillingSubscriptionStatus(value: unknown): value is BillingSubscriptionStatusName {
  return typeof value === "string" && (BILLING_SUBSCRIPTION_STATUSES as readonly string[]).includes(value);
}

export function billingStatusKey(status: unknown): string {
  return isBillingSubscriptionStatus(status) ? `billing.status.${status.toLowerCase()}` : "billing.status.unknown";
}

export function billingProviderKey(provider: unknown): string {
  return provider === "apple" || provider === "google" ? `billing.provider.${provider}` : "billing.provider.unconfigured";
}

export function canStartStoreBilling(input: {
  providerAvailable?: boolean;
  storeConnected?: boolean;
  accountToken?: string | null;
  productId?: string | null;
}) {
  return input.providerAvailable === true &&
    input.storeConnected === true &&
    Boolean(input.accountToken) &&
    Boolean(input.productId);
}

export function billingSummary(entitlements: BillingEntitlements | null | undefined) {
  return {
    plan: entitlements?.plusSubscription ? "plus" as const : "free" as const,
    used: entitlements?.used ?? 0,
    capacity: entitlements?.capacity ?? 0,
    available: entitlements?.available ?? 0,
    purchasedSlots: entitlements?.purchasedGarageSlots ?? 0,
    premiumAi: entitlements?.premiumAi === true,
    lockedMotorcycles: entitlements?.lockedMotorcycles ?? 0,
  };
}

export function lockedMotorcycleIds(access: Pick<GarageAccess, "motorcycles"> | null | undefined): string[] {
  return (access?.motorcycles ?? [])
    .filter((motorcycle) => motorcycle.locked && motorcycle.accessType === "SUBSCRIPTION_ONLY")
    .map((motorcycle) => motorcycle.id)
    .sort();
}

export function primarySubscription(subscriptions: BillingSubscription[] | null | undefined): BillingSubscription | null {
  if (!subscriptions?.length) return null;
  const rank: Record<string, number> = {
    ACTIVE: 0,
    GRACE_PERIOD: 1,
    PAST_DUE: 2,
    CANCELED: 3,
    EXPIRED: 4,
    REVOKED: 5,
  };
  return [...subscriptions].sort((a, b) => (rank[a.status] ?? 99) - (rank[b.status] ?? 99) || a.id.localeCompare(b.id))[0] ?? null;
}

export function accessibleMotorcycleSelection(
  currentId: string | null,
  motorcycleIds: string[],
  access: Pick<GarageAccess, "motorcycles"> | null | undefined,
) {
  const accessible = new Set((access?.motorcycles ?? []).filter((item) => !item.locked).map((item) => item.id));
  if (currentId && motorcycleIds.includes(currentId) && accessible.has(currentId)) return currentId;
  return motorcycleIds.find((id) => accessible.has(id)) ?? null;
}