import { Feather } from "@expo/vector-icons";
import {
  getGetBillingStateQueryKey,
  getGetBillingReadinessQueryKey,
  getGetGarageAccessQueryKey,
  useGetBillingState,
  useGetBillingReadiness,
  useGetGarageAccess,
  useRestoreVerifiedPurchases,
  useSyncVerifiedPurchase,
} from "@workspace/api-client-react";
import { useAuth, useUser } from "@clerk/expo";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { Screen } from "@/components/Screen";
import { useColors } from "@/hooks/useColors";
import { useLocalization } from "@/localization";
import { billingProviderKey, billingStatusKey, billingSummary, canStartStoreBilling, lockedMotorcycleIds, primarySubscription } from "@/lib/billingPhase14";
import { useStoreBilling } from "@/lib/storeBilling";
import { saveBillingSnapshot } from "@/lib/billingCache";

function errorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const candidate = error as { status?: number; response?: { status?: number } };
  return candidate.status ?? candidate.response?.status;
}

export default function MonetizationScreen() {
  const colors = useColors();
  const { t, rtl, formatNumber, formatDate } = useLocalization();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const billing = useGetBillingState({ query: { queryKey: getGetBillingStateQueryKey(), enabled: Boolean(isSignedIn), staleTime: 30_000 } });
  const access = useGetGarageAccess({ query: { queryKey: getGetGarageAccessQueryKey(), enabled: Boolean(isSignedIn), staleTime: 30_000 } });
  const readiness = useGetBillingReadiness({ query: { queryKey: getGetBillingReadinessQueryKey(), enabled: Boolean(isSignedIn), staleTime: 30_000 } });
  const restore = useRestoreVerifiedPurchases();
  const syncPurchase = useSyncVerifiedPurchase();
  const [message, setMessage] = useState("");

  const summary = billingSummary(billing.data);
  const subscription = primarySubscription(billing.data?.subscriptions);
  const lockedIds = useMemo(() => lockedMotorcycleIds(access.data), [access.data]);
  const statusColor = subscription?.status === "ACTIVE"
    ? colors.success
    : subscription?.status === "GRACE_PERIOD" || subscription?.status === "PAST_DUE" || subscription?.status === "CANCELED"
      ? colors.warning
      : subscription ? colors.destructive : colors.mutedForeground;
  const refreshBilling = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: billing.queryKey }),
      queryClient.invalidateQueries({ queryKey: access.queryKey }),
    ]);
    const [nextBilling, nextAccess] = await Promise.all([billing.refetch(), access.refetch()]);
    if (user?.id && nextBilling.data && nextAccess.data) {
      await saveBillingSnapshot(user.id, nextBilling.data, nextAccess.data);
    }
  };
  const provider = Platform.OS === "ios" ? "apple" : "google";
  const providerReadiness = readiness.data?.providers.find((item) => item.provider === provider);
  const store = useStoreBilling({
    accountToken: providerReadiness?.available ? readiness.data?.accountToken : null,
    products: providerReadiness?.products ?? {},
    onVerify: async (purchase) => {
      await syncPurchase.mutateAsync({ data: { provider, ...purchase } });
      await refreshBilling();
      setMessage(t("billing.restoreSuccess"));
    },
    onError: (reason) => setMessage(reason || t("billing.restoreError")),
  });
  const canBuyPlus = canStartStoreBilling({
    providerAvailable: providerReadiness?.available,
    storeConnected: store.available,
    accountToken: readiness.data?.accountToken,
    productId: providerReadiness?.products.plusSubscription,
  });
  const canBuyGarage = canStartStoreBilling({
    providerAvailable: providerReadiness?.available,
    storeConnected: store.available,
    accountToken: readiness.data?.accountToken,
    productId: providerReadiness?.products.garageSlot,
  });

  const restorePurchases = async () => {
    if (restore.isPending) return;
    setMessage("");
    try {
      const purchases = await store.restore();
      await restore.mutateAsync({ data: { provider, purchases } });
      await refreshBilling();
      setMessage(t("billing.restoreSuccess"));
    } catch (error) {
      setMessage(errorStatus(error) === 503 ? t("billing.unconfigured") : t("billing.restoreError"));
    }
  };

  if (!isSignedIn) {
    return (
      <Screen>
        <Header onBack={() => router.back()} />
        <Text style={[styles.kicker, { color: colors.primary }]}>{t("billing.kicker")}</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>{t("billing.title")}</Text>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>{t("billing.serverAuthoritative")}</Text>
      </Screen>
    );
  }

  return (
    <Screen contentContainerStyle={styles.content}>
      <Header onBack={() => router.back()} />
      <Text style={[styles.kicker, { color: colors.primary, textAlign: rtl ? "right" : "left" }]}>{t("billing.kicker")}</Text>
      <Text style={[styles.title, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>{t("billing.title")}</Text>
      <Text style={[styles.body, { color: colors.mutedForeground, textAlign: rtl ? "right" : "left" }]}>{t("billing.subtitle")}</Text>

      {billing.isLoading ? <Text testID="billing-loading" style={[styles.body, { color: colors.mutedForeground }]}>{t("home.loading")}</Text> : null}
      {billing.isError ? (
        <View style={[styles.notice, { backgroundColor: colors.secondary }]}>
          <Feather name="shield" size={17} color={colors.warning} />
          <Text testID="billing-error" style={[styles.noticeText, { color: colors.secondaryForeground }]}>{errorStatus(billing.error) === 503 ? t("billing.unconfigured") : t("billing.restoreError")}</Text>
        </View>
      ) : null}

      {billing.data ? (
        <>
          <View testID="billing-summary-card" style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.cardHeader, { flexDirection: rtl ? "row-reverse" : "row" }]}>
              <View style={[styles.iconCircle, { backgroundColor: colors.accent }]}><Feather name="star" size={17} color={colors.accentForeground} /></View>
              <View style={styles.flex}>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>{t("billing.plan")}</Text>
                <Text testID="billing-current-plan" style={[styles.cardTitle, { color: colors.foreground }]}>{summary.plan === "plus" ? t("billing.plus") : t("billing.free")}</Text>
              </View>
              <Text style={[styles.stateText, { color: summary.plan === "plus" ? colors.success : colors.mutedForeground }]}>{summary.plan === "plus" ? t("billing.plus") : t("billing.free")}</Text>
            </View>
            <View style={styles.divider} />
            <View style={[styles.metricRow, { flexDirection: rtl ? "row-reverse" : "row" }]}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>{t("billing.garages")}</Text>
              <Text testID="billing-garage-usage" style={[styles.value, { color: colors.foreground }]}>{t("billing.capacity", { used: formatNumber(summary.used), capacity: formatNumber(summary.capacity) })}</Text>
            </View>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t("billing.usedAvailable", { used: formatNumber(summary.used), available: formatNumber(summary.available) })}</Text>
          </View>

          <InfoRow testID="billing-purchased-slots" label={t("billing.purchasedSlots")} value={formatNumber(summary.purchasedSlots)} />
          <InfoRow testID="billing-premium-ai" label={t("billing.premiumAi")} value={summary.premiumAi ? t("billing.enabled") : t("billing.notEnabled")} />
          <Text style={[styles.meta, { color: colors.mutedForeground, textAlign: rtl ? "right" : "left" }]}>{t("billing.aiBody")}</Text>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t("billing.subscription")}</Text>
            {subscription ? (
              <>
                <InfoRow label={t("billing.provider")} value={t(billingProviderKey(subscription.provider))} />
                <InfoRow testID="billing-state" label={t("billing.state")} value={t(billingStatusKey(subscription.status))} valueColor={statusColor} />
                {subscription.currentPeriodEndsAt ? <InfoRow label={t("billing.capacity")} value={formatDate(new Date(subscription.currentPeriodEndsAt))} /> : null}
              </>
            ) : (
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t("billing.noSubscription")}</Text>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: colors.secondary, borderColor: colors.secondary }]}>
            <View style={[styles.cardHeader, { flexDirection: rtl ? "row-reverse" : "row" }]}>
              <Feather name="lock" size={17} color={colors.warning} />
              <View style={styles.flex}>
                <Text style={[styles.sectionTitle, { color: colors.secondaryForeground }]}>{t("billing.locked")}</Text>
                <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t("billing.lockedBody", { count: formatNumber(summary.lockedMotorcycles) })}</Text>
              </View>
            </View>
            {lockedIds.map((id) => <Text testID={`billing-locked-${id}`} key={id} style={[styles.lockedId, { color: colors.secondaryForeground }]}>{t("billing.lockedId", { id })}</Text>)}
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t("billing.permanentBody")}</Text>
          </View>

          <View style={[styles.notice, { backgroundColor: colors.secondary }]}>
            <Feather name="server" size={17} color={colors.primary} />
            <Text style={[styles.noticeText, { color: colors.secondaryForeground }]}>{t("billing.serverAuthoritative")}</Text>
          </View>

          <View style={styles.actions}>
             {!providerReadiness?.available || !store.available ? (
               <Text testID="billing-checkout-unavailable" style={[styles.feedback, { color: colors.warning }]}>
                 {t("billing.checkoutNotConfigured")}
               </Text>
             ) : null}
            <Pressable
              testID="billing-upgrade-plus"
               disabled={!canBuyPlus}
               accessibilityState={{ disabled: !canBuyPlus }}
               onPress={() => providerReadiness?.products.plusSubscription && void store.purchase(providerReadiness.products.plusSubscription, true)}
               style={[styles.primaryButton, !store.available && styles.unavailableButton, { backgroundColor: store.available ? colors.primary : colors.secondary, borderColor: colors.border }]}
            >
               <Text style={[styles.buttonText, { color: store.available ? colors.primaryForeground : colors.mutedForeground }]}>{t("billing.upgrade")}</Text>
            </Pressable>
            <Pressable
              testID="billing-buy-garage"
               disabled={!canBuyGarage}
               accessibilityState={{ disabled: !canBuyGarage }}
               onPress={() => providerReadiness?.products.garageSlot && void store.purchase(providerReadiness.products.garageSlot, false)}
               style={[styles.secondaryButton, !store.available && styles.unavailableButton, { borderColor: colors.border, backgroundColor: colors.secondary }]}
            >
              <Text style={[styles.buttonText, { color: colors.mutedForeground }]}>{t("billing.buyGarage")}</Text>
            </Pressable>
          </View>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t("billing.restore")}</Text>
             <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t(billingProviderKey(provider))}</Text>
             <Pressable testID="billing-restore-purchases" onPress={() => void restorePurchases()} disabled={restore.isPending || !store.available} style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: restore.isPending || !store.available ? 0.6 : 1 }]}>
              <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>{restore.isPending ? t("billing.restoring") : t("billing.restore")}</Text>
            </Pressable>
            {message ? <Text testID="billing-restore-message" style={[styles.feedback, { color: message === t("billing.restoreSuccess") ? colors.success : colors.destructive }]}>{message}</Text> : null}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function Header({ onBack }: { onBack: () => void }) {
  const colors = useColors();
  const { rtl } = useLocalization();
  return (
    <View style={[styles.header, { flexDirection: rtl ? "row-reverse" : "row" }]}>
      <Pressable testID="billing-back" onPress={onBack} hitSlop={12}><Feather name={rtl ? "arrow-right" : "arrow-left"} size={21} color={colors.foreground} /></Pressable>
      <Text style={[styles.headerTitle, { color: colors.foreground }]}>RAHAL</Text>
      <View style={styles.headerSpacer} />
    </View>
  );
}

function InfoRow({ label, value, valueColor, testID }: { label: string; value: string; valueColor?: string; testID?: string }) {
  const colors = useColors();
  const { rtl } = useLocalization();
  return (
    <View testID={testID} style={[styles.metricRow, { flexDirection: rtl ? "row-reverse" : "row" }]}>
      <Text style={[styles.label, { color: colors.mutedForeground, textAlign: rtl ? "right" : "left" }]}>{label}</Text>
      <Text style={[styles.value, { color: valueColor ?? colors.foreground, textAlign: rtl ? "left" : "right" }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  header: { minHeight: 40, alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  headerTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
  headerSpacer: { width: 22 },
  kicker: { fontFamily: "Inter_700Bold", fontSize: 11, letterSpacing: 1.8 },
  title: { fontFamily: "Inter_700Bold", fontSize: 27, letterSpacing: -0.7 },
  body: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21 },
  card: { borderRadius: 18, borderWidth: 1, padding: 15, gap: 9 },
  cardHeader: { alignItems: "center", gap: 11 },
  iconCircle: { width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center" },
  flex: { flex: 1 },
  label: { fontFamily: "Inter_500Medium", fontSize: 12 },
  cardTitle: { fontFamily: "Inter_700Bold", fontSize: 18, marginTop: 3 },
  stateText: { fontFamily: "Inter_700Bold", fontSize: 12 },
  divider: { height: 1, backgroundColor: "rgba(128,128,128,0.14)", marginVertical: 3 },
  metricRow: { minHeight: 28, alignItems: "center", justifyContent: "space-between", gap: 10 },
  value: { flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 12 },
  meta: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 14 },
  lockedId: { fontFamily: "Inter_500Medium", fontSize: 12 },
  notice: { borderRadius: 15, padding: 13, flexDirection: "row", alignItems: "center", gap: 9 },
  noticeText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 12, lineHeight: 18 },
  actions: { gap: 9 },
  primaryButton: { minHeight: 46, borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  secondaryButton: { minHeight: 46, borderRadius: 13, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  unavailableButton: { opacity: 0.7 },
  buttonText: { fontFamily: "Inter_700Bold", fontSize: 12 },
  feedback: { fontFamily: "Inter_500Medium", fontSize: 12, lineHeight: 18 },
  providerRow: { gap: 9 },
  providerButton: { flex: 1, minHeight: 42, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});