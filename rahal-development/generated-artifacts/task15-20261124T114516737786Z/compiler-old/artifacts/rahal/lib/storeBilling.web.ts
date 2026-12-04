import type { PurchaseEvidence, StoreProductIds } from "./storeBilling";

export type { PurchaseEvidence, StoreProductIds } from "./storeBilling";

// Web can show server-authoritative garage access, but cannot load the native
// ExpoIap module or start/restore purchases. Native builds retain storeBilling.ts.
export function useStoreBilling(_input: {
  accountToken: string | null | undefined;
  products: StoreProductIds;
  onVerify: (purchase: PurchaseEvidence) => Promise<void>;
  onError: (message: string) => void;
}) {
  return {
    provider: "google" as const,
    available: false,
    busy: false,
    purchase: async (_productId: string, _subscription: boolean): Promise<void> => {
      throw new Error("Native store billing requires an iOS or Android development build");
    },
    restore: async (): Promise<PurchaseEvidence[]> => {
      throw new Error("Native store billing requires an iOS or Android development build");
    },
  };
}