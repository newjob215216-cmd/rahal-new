import { getAvailablePurchases, useIAP, type Purchase } from "expo-iap";
import { Platform } from "react-native";
import React from "react";

export type StoreProductIds = { garageSlot?: string; plusSubscription?: string };
export type PurchaseEvidence = { productId: string; purchaseToken?: string; transactionId?: string };

function evidence(purchase: Purchase): PurchaseEvidence {
  return {
    productId: purchase.productId,
    purchaseToken: purchase.purchaseToken ?? undefined,
    transactionId: "transactionId" in purchase ? purchase.transactionId ?? undefined : purchase.id,
  };
}

export function useStoreBilling(input: {
  accountToken: string | null | undefined;
  products: StoreProductIds;
  onVerify: (purchase: PurchaseEvidence) => Promise<void>;
  onError: (message: string) => void;
}) {
  const verifying = React.useRef(new Set<string>());
  const iap = useIAP({
    onPurchaseSuccess: (purchase) => {
      if (verifying.current.has(purchase.id)) return;
      verifying.current.add(purchase.id);
      void input.onVerify(evidence(purchase))
        .then(() => iap.finishTransaction({
          purchase,
          isConsumable: purchase.productId === input.products.garageSlot,
        }))
        .catch((error) => input.onError(error instanceof Error ? error.message : "Purchase verification failed"))
        .finally(() => verifying.current.delete(purchase.id));
    },
    onPurchaseError: (error) => input.onError(error.message),
    onError: (error) => input.onError(error.message),
  });

  React.useEffect(() => {
    const skus = [input.products.garageSlot, input.products.plusSubscription].filter((item): item is string => Boolean(item));
    if (Platform.OS === "web" || !iap.connected || !skus.length) return;
    void iap.fetchProducts({ skus, type: "all" });
  }, [iap.connected, input.products.garageSlot, input.products.plusSubscription]);

  const purchase = React.useCallback(async (productId: string, subscription: boolean) => {
    if (Platform.OS === "web") throw new Error("Native store billing requires an iOS or Android development build");
    if (!input.accountToken || !iap.connected) throw new Error("Native store billing is not ready");
    await iap.requestPurchase(subscription ? {
      type: "subs",
      request: {
        apple: { sku: productId, appAccountToken: input.accountToken },
        google: { skus: [productId], obfuscatedAccountId: input.accountToken },
      },
    } : {
      type: "in-app",
      request: {
        apple: { sku: productId, appAccountToken: input.accountToken },
        google: { skus: [productId], obfuscatedAccountId: input.accountToken },
      },
    });
  }, [iap.connected, input.accountToken, iap.requestPurchase]);

  const restore = React.useCallback(async () => {
    if (Platform.OS === "web") throw new Error("Native store billing requires an iOS or Android development build");
    if (!iap.connected) throw new Error("Native store billing is not ready");
    return (await getAvailablePurchases()).map(evidence);
  }, [iap.connected]);

  return {
    provider: Platform.OS === "ios" ? "apple" as const : "google" as const,
    available: Platform.OS !== "web" && iap.connected && Boolean(input.accountToken),
    busy: verifying.current.size > 0,
    purchase,
    restore,
  };
}