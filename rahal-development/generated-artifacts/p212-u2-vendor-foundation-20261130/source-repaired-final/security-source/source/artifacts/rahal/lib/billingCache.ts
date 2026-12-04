import AsyncStorage from "@react-native-async-storage/async-storage";
import type { BillingState, GarageAccess } from "@workspace/api-client-react";

const key = (userId: string) => `@rahal/billing-server-snapshot/${encodeURIComponent(userId)}`;

export type BillingSnapshot = {
  userId: string;
  savedAt: number;
  billing: BillingState;
  access: GarageAccess;
};

export async function saveBillingSnapshot(userId: string, billing: BillingState, access: GarageAccess) {
  await AsyncStorage.setItem(key(userId), JSON.stringify({ userId, savedAt: Date.now(), billing, access }));
}

export async function readBillingSnapshot(userId: string): Promise<BillingSnapshot | null> {
  const raw = await AsyncStorage.getItem(key(userId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as BillingSnapshot;
    return parsed.userId === userId ? parsed : null;
  } catch {
    await AsyncStorage.removeItem(key(userId));
    return null;
  }
}

export async function clearBillingSnapshot(userId: string) {
  await AsyncStorage.removeItem(key(userId));
}