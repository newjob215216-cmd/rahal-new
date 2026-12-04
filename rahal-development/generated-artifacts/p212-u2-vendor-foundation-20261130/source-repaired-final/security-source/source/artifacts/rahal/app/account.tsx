import { Feather } from "@expo/vector-icons";
import { bootstrapAccount, checkUsernameAvailability, customFetch, getGetBillingStateQueryKey, setAccountUsername, useConfirmMotorcycleOwnershipTransfer, useValidateMotorcycleTransferCredential, useGetBillingState, type TransferCredentialValidation } from "@workspace/api-client-react";
import { useAuth, useClerk, useUser } from "@clerk/expo";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useGarage } from "@/context/GarageContext";
import { useMaintenance } from "@/context/MaintenanceContext";
import { useColors } from "@/hooks/useColors";
import { useLocalization } from "@/localization";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSyncUserId } from "@/lib/syncIdentity";
import { capturePassportWork, acceptsPassportWork, invalidatePassportCache, drainPassportCleanup } from "@/lib/passportCacheLifecycle";
import {
  ensureMigrationSnapshot,
  keepMigrationSnapshot,
  retireMigrationSnapshot,
  type MigrationSnapshot,
  buildStagedMigration,
  canRetireStagedMigration,
  readMigrationStage,
  saveMigrationStagePath,
  clearMigrationStage,
} from "@workspace/history-sync";
import { uploadPrivateMotorcycleFile } from "@/lib/privateUpload";
import { billingSummary } from "@/lib/billingPhase14";
import { PENDING_DISPLAY_NAME_KEY, parsePendingDisplayName, splitDisplayName } from "@/lib/pendingDisplayName";
import { accountDeletionMessages, cancelAccountDeletion, collectPersonalExport, deletionAcknowledgementState, deletionOperationLabel, getAccountDeletion, recoveryRemaining, requestAccountDeletion, recoverDeletionMotorcycle, type AccountDeletionStatus, type PurchaseChannel } from "@/lib/accountDeletion";

function friendlyError(error: unknown, fallback: string) {
  if (error && typeof error === "object") {
    const candidate = error as { longMessage?: string; message?: string };
    return candidate.longMessage || candidate.message || fallback;
  }
  return fallback;
}

function providerErrorText(error: unknown) {
  if (!error || typeof error !== "object") return String(error ?? "");
  const candidate = error as { code?: string; longMessage?: string; message?: string; errors?: unknown[] };
  const nested = (candidate.errors ?? []).filter((item) => item && typeof item === "object") as Array<{
    code?: string; longMessage?: string; message?: string;
  }>;
  return [candidate.code, candidate.longMessage, candidate.message, ...nested.flatMap((item) => [item.code, item.longMessage, item.message])]
    .filter(Boolean).join(" ");
}

export default function AccountScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const { user, isLoaded } = useUser();
  const { motorcycles, rides, clearGarage, clearLocalAccount, refreshHistory } = useGarage();
  const { schedules, records } = useMaintenance();
  const { t, language, rtl } = useLocalization();
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const deleteGuard = useRef(false);
  const [deletePanelOpen, setDeletePanelOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletionSnapshot, setDeletionSnapshot] = useState<{
    owner: string; receivedAt: number; status: AccountDeletionStatus | null;
  } | null>(null);
  const deletionOwner = isSignedIn ? user?.id ?? null : null;
  const deletionScope = useRef({ owner: deletionOwner });
  if (deletionScope.current.owner !== deletionOwner) deletionScope.current = { owner: deletionOwner };
  const deletionStatus = deletionOwner && deletionSnapshot?.owner === deletionOwner ? deletionSnapshot.status : null;
  const [purchaseChannels, setPurchaseChannels] = useState<{ owner: string; values: PurchaseChannel[] } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [deletionMessage, setDeletionMessage] = useState("");
  const deletionText = accountDeletionMessages(language.code);
  const refreshDeletion = async () => {
    const scope = deletionScope.current;
    if (!scope.owner) return;
    try {
      const response = await getAccountDeletion();
      if (deletionScope.current !== scope) return;
      const receivedAt = Date.now();
      setDeletionSnapshot({ owner: scope.owner, receivedAt, status: response.request });
      setPurchaseChannels({ owner: scope.owner, values: response.purchaseChannels });
      setNow(receivedAt);
      setDeletionMessage("");
    } catch {
      if (deletionScope.current === scope) setDeletionMessage(deletionText.unavailable);
    }
  };
  useEffect(() => {
    setDeletionMessage("");
    setDeleteConfirmation("");
    setDeletePanelOpen(false);
    setDeleteBusy(false);
    deleteGuard.current = false;
    if (deletionOwner) void refreshDeletion();
  // Intentionally load for a signed-in account; no cached state is authority.
  }, [deletionOwner]);
  useEffect(() => {
    if (!deletionStatus?.canCancel) return;
    const tick = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(tick);
  }, [deletionStatus?.canCancel]);
  const remaining = deletionStatus ? recoveryRemaining(deletionStatus, deletionSnapshot!.receivedAt, now) : null;
  const remainingMinutes = remaining === null ? null : Math.ceil(remaining / 60_000);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutMessage, setSignOutMessage] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [bootstrapMessage, setBootstrapMessage] = useState("");
  const [bootstrapBusy, setBootstrapBusy] = useState(false);
  const [bootstrapRetry, setBootstrapRetry] = useState(0);
  const [transferCredential, setTransferCredential] = useState("");
  const [transferValidation, setTransferValidation] = useState<TransferCredentialValidation | null>(null);
  const [transferMessage, setTransferMessage] = useState("");
  const [snapshot, setSnapshot] = useState<MigrationSnapshot | null>(null);
  const [username, setUsername] = useState("");
  const [usernameDraft, setUsernameDraft] = useState("");
  const [usernameBusy, setUsernameBusy] = useState(false);
  const [usernameMessage, setUsernameMessage] = useState("");
  const validateTransfer = useValidateMotorcycleTransferCredential();
  const confirmTransfer = useConfirmMotorcycleOwnershipTransfer();
  const billingPreview = useGetBillingState({ query: { queryKey: getGetBillingStateQueryKey(), enabled: Boolean(isSignedIn), staleTime: 30_000 } });
  // Account changes render before effects clear state; never expose the prior
  // account's immutable migration snapshot during that transition.
  const legacy = snapshot?.userId === user?.id ? snapshot?.payload ?? null : null;

  const email = user?.primaryEmailAddress?.emailAddress ?? "";
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || t("account.rider");
  const hasLocalGarage = (legacy?.motorcycles.length ?? 0) > 0;
  const connectedProviders = useMemo(
    () => user?.externalAccounts.map((account) => account.provider.replace(/^oauth_/, "")) ?? [],
    [user?.externalAccounts],
  );
  const billingPlan = billingSummary(billingPreview.data);
  const signOutRedirectUrl = Platform.OS === "web" && globalThis.location?.origin
    ? `${globalThis.location.origin}/auth`
    : undefined;
  const trashCopy = {
    ar: { title: "سلة المحذوفات", value: "استرجع الرحلات خلال 7 أيام والدراجات خلال 30 يوم" },
    sa: { title: "سلة المحذوفات", value: "استرجع الرحلات خلال 7 أيام والدراجات خلال 30 يوم" },
    tr: { title: "Çöp Kutusu", value: "Sürüşleri 7, motosikletleri 30 gün içinde geri yükleyin" },
  }[language.code as "ar" | "sa" | "tr"] ?? {
    title: "Trash",
    value: "Restore rides for 7 days and motorcycles for 30 days",
  };

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user || !email) return;
    let cancelled = false;
    setBootstrapBusy(true);
    setBootstrapMessage(t("account.bootstrapLoading"));
    void (async () => {
      let bootstrapName = fullName;
      let pendingConsumed = false;
      try {
        const raw = await AsyncStorage.getItem(PENDING_DISPLAY_NAME_KEY);
        const pending = parsePendingDisplayName(raw);
        if (pending?.email.toLowerCase() === email.toLowerCase()) {
          pendingConsumed = true;
          bootstrapName = pending.fullName;
          const { firstName, lastName } = splitDisplayName(bootstrapName);
          await user.update({ firstName, lastName: lastName || undefined });
        }
      } catch {
        // Clerk profile handoff is best-effort; never block account access.
      }
      if (cancelled) return;
      try {
        const result = await bootstrapAccount({ email, fullName: bootstrapName });
        if (cancelled) return;
        const accountResult = result as typeof result & { username?: string | null };
        setUsername((previous) => previous || accountResult.username || "");
        setUsernameDraft((previous) => previous || accountResult.username || "");
        setBootstrapMessage(t("account.bootstrapSuccess"));
        if (pendingConsumed) {
          try {
            await AsyncStorage.removeItem(PENDING_DISPLAY_NAME_KEY);
          } catch {
            // Profile bootstrap succeeded; stale local handoff data can be
            // safely reconsidered the next time the account screen opens.
          }
        }
      } catch {
        if (!cancelled) setBootstrapMessage(t("account.bootstrapError"));
      } finally {
        if (!cancelled) setBootstrapBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [bootstrapRetry, email, fullName, isLoaded, isSignedIn, t, user]);
  useEffect(() => {
    setSnapshot(null);
    if (!isSignedIn || !user?.id) return;
    void ensureMigrationSnapshot(AsyncStorage, user.id).then(setSnapshot).catch(() => undefined);
  }, [isSignedIn, user?.id]);

  const syncGarage = async () => {
    if (!email || syncing) return;
    setSyncing(true);
    setSyncMessage("");
    try {
      await bootstrapAccount({ email, fullName, preferredLocale: language.code === "ar-SA" ? "sa" : language.code });
      if (!snapshot || snapshot.userId !== user?.id || !user?.id) throw new Error("Migration snapshot is unavailable");
      let stagedPaths = await readMigrationStage(AsyncStorage, user.id);
      const unstaged = buildStagedMigration(snapshot, stagedPaths);
      // Establish owner-scoped motorcycle rows before requesting bike-bound upload claims.
      if (unstaged.pending.length) {
        await customFetch("/api/account/migrate", {
          method: "POST", responseType: "json", body: JSON.stringify(unstaged.payload),
        });
      }
      for (const task of unstaged.pending) {
        const response = await fetch(task.uri);
        if (!response.ok) throw new Error(`Could not read local attachment ${task.uri}`);
        const bytes = await response.blob();
        const mimeType = (["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(bytes.type)
          ? bytes.type : task.target === "receiptUrl" ? "application/pdf" : "image/jpeg") as "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
        const ticket = await uploadPrivateMotorcycleFile({
          motorcycleId: `${user.id}:${task.motorcycleId}`,
          name: task.uri.split("/").pop() || task.key,
          mimeType,
          bytes,
        });
        stagedPaths = await saveMigrationStagePath(AsyncStorage, user.id, task.key, ticket);
      }
      const staged = buildStagedMigration(snapshot, stagedPaths);
      if (!staged.ready) throw new Error("Local attachments are still pending");
      const result = await customFetch<{ migratedMotorcycles: number }>("/api/account/migrate", {
        method: "POST", responseType: "json", body: JSON.stringify(staged.payload),
      }).catch(async (error) => {
        if ((error as any)?.status === 400) await clearMigrationStage(AsyncStorage, user.id);
        throw error;
      });
      setSyncMessage(
        result.migratedMotorcycles > 0
          ? `${result.migratedMotorcycles} motorcycle${result.migratedMotorcycles === 1 ? "" : "s"} synced to your RAHAL account.`
          : t("account.noDuplicates"),
      );
      if (canRetireStagedMigration(staged, true)) {
        setSnapshot(await retireMigrationSnapshot(AsyncStorage, user.id));
        refreshHistory();
      }
    } catch (error) {
      setSyncMessage(friendlyError(error, t("account.cloudUnavailable")));
    } finally {
      setSyncing(false);
    }
  };

  const confirmKeepLocal = () => Alert.alert(
    "Keep this device local?",
    "Your garage will stay only on this device until you choose migration later.",
    [{ text: t("common.cancel"), style: "cancel" }, { text: "Keep local", onPress: () => {
      if (user?.id) void keepMigrationSnapshot(AsyncStorage, user.id).then(setSnapshot);
      setSyncMessage("Local data kept for now. You can sync this snapshot later.");
    } }],
  );

  const updatePassword = async () => {
    setPasswordMessage("");
    if (newPassword.length < 15) {
      setPasswordMessage(t("auth.passwordMinimum"));
      return;
    }
    setPasswordBusy(true);
    try {
      await user?.updatePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMessage(t("account.updated"));
    } catch (error) {
      const details = providerErrorText(error);
      setPasswordMessage(
        /breach|compromis|pwned|password_breached/i.test(details)
          ? t("auth.passwordBreached")
          : /password(?:s)?[^.]{0,80}(?:15|fifteen)\s*(?:characters?|chars?)|password_(?:length|too_short)|password.*length/i.test(details)
            ? t("auth.passwordMinimum")
            : t("account.changePasswordError"),
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  const saveUsername = async () => {
    const candidate = usernameDraft.normalize("NFKC").trim();
    setUsernameMessage("");
    if (!candidate) {
      setUsernameMessage("account.usernameOptional");
      return;
    }
    if (candidate.length < 3 || candidate.length > 32) {
      setUsernameMessage("account.usernameFormat");
      return;
    }
    setUsernameBusy(true);
    try {
      const availability = await checkUsernameAvailability({ username: candidate });
      if (!availability.available) {
        setUsernameMessage("account.usernameTaken");
        return;
      }
      const saved = await setAccountUsername({ username: availability.username ?? candidate });
      setUsername(saved.username);
      setUsernameDraft(saved.username);
      setUsernameMessage("account.usernameSaved");
    } catch (error) {
      const status = (error as { status?: number })?.status;
      const code = (error as { code?: string })?.code;
      setUsernameMessage(
        status === 409 || code === "USERNAME_TAKEN"
          ? "account.usernameConflict"
          : status === 429 || code === "USERNAME_RATE_LIMITED"
            ? "account.usernameRateLimited"
            : code === "PROFANE_USERNAME" || code === "RESERVED_USERNAME"
              ? "account.usernameUnavailable"
              : "account.usernameSaveError",
      );
    } finally {
      setUsernameBusy(false);
    }
  };

  const performDelete = async () => {
    const scope = deletionScope.current;
    if (!scope.owner || deletionStatus || deleteGuard.current || deleteConfirmation !== "DELETE MY ACCOUNT") return;
    deleteGuard.current = true;
    setDeleteBusy(true);
    try {
      const response = await requestAccountDeletion();
      if (deletionScope.current !== scope) return;
      const acknowledgement = deletionAcknowledgementState(response, deletionStatus, language.code);
      const receivedAt = Date.now();
      setDeletionSnapshot({ owner: scope.owner, receivedAt, status: acknowledgement.status });
      setNow(receivedAt);
      setDeleteConfirmation("");
      setDeletionMessage(acknowledgement.message);
    } catch (error) {
      await refreshDeletion();
      if (deletionScope.current === scope) setDeletionMessage((error as { status?: number }).status === 403
        ? deletionText.reauth : deletionText.error);
    } finally {
      if (deletionScope.current === scope) { setDeleteBusy(false); deleteGuard.current = false; }
    }
  };

  const performCancelDeletion = async () => {
    const scope = deletionScope.current;
    if (!scope.owner || !deletionStatus?.canCancel || !remaining || deleteGuard.current) return;
    deleteGuard.current = true;
    setDeleteBusy(true);
    try {
      await cancelAccountDeletion(deletionStatus.id);
      if (deletionScope.current !== scope) return;
      setDeletionSnapshot({ owner: scope.owner, receivedAt: Date.now(), status: null });
      setDeletionMessage(deletionText.canceled);
    } catch (error) {
      await refreshDeletion();
      if (deletionScope.current === scope) setDeletionMessage(
        (error as { status?: number }).status === 403 ? deletionText.reauth : deletionText.cancelError);
    } finally {
      if (deletionScope.current === scope) { setDeleteBusy(false); deleteGuard.current = false; }
    }
  };

  const performPersonalExport = async () => {
    const scope = deletionScope.current;
    if (!scope.owner || deleteGuard.current ||
        (deletionStatus && (!deletionStatus.canCancel || !remaining))) return;
    deleteGuard.current = true;
    setDeleteBusy(true);
    try {
      const body = await collectPersonalExport(() => deletionScope.current === scope);
      if (deletionScope.current !== scope) return;
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(new Blob([body], { type: "application/json" }));
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "rahal-personal-data.json";
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1_000);
      } else {
        if (!await Sharing.isAvailableAsync() || deletionScope.current !== scope) throw new Error("EXPORT_SHARE_UNAVAILABLE");
        const file = new File(Paths.cache, `rahal-personal-data-${Date.now()}.json`);
        file.create();
        try { file.write(body); await Sharing.shareAsync(file.uri, { mimeType: "application/json" }); }
        finally { file.delete(); }
      }
    } catch (error) {
      if (deletionScope.current === scope) setDeletionMessage(
        (error as { status?: number }).status === 403 ? deletionText.reauth : deletionText.exportError);
    } finally {
      if (deletionScope.current === scope) { setDeleteBusy(false); deleteGuard.current = false; }
    }
  };

  const validateIncomingTransfer = async () => {
    if (validateTransfer.isPending || !transferCredential.trim()) return;
    setTransferMessage("");
    setTransferValidation(null);
    try {
      const result = await validateTransfer.mutateAsync({ data: { credential: transferCredential.trim() } });
      setTransferValidation(result);
      setTransferMessage("Transfer code verified. Review the motorcycle before accepting.");
    } catch (error) {
      setTransferMessage(friendlyError(error, "That transfer code is unavailable."));
    }
  };

  const acceptIncomingTransfer = async () => {
    if (!transferValidation || confirmTransfer.isPending) return;
    const account = getSyncUserId();
    if (!account) return;
    const passportContext = capturePassportWork(account, '');
    setTransferMessage("");
    try {
      const result = await confirmTransfer.mutateAsync({
        credentialId: transferValidation.credentialId,
        data: {
          credential: transferCredential.trim(),
          operationId: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
        },
      });
      if (getSyncUserId() !== account || !acceptsPassportWork(passportContext, false)) return;
      invalidatePassportCache(account, result.motorcycle.id);
      void drainPassportCleanup(AsyncStorage, account).catch(() => {});
      setTransferMessage(`${result.motorcycle.manufacturer} ${result.motorcycle.model} is now in your garage.`);
      setTransferCredential("");
      setTransferValidation(null);
      refreshHistory();
    } catch (error) {
      setTransferMessage(friendlyError(error, "The transfer could not be completed."));
    }
  };

  const performSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutMessage("");
    try {
      await signOut(signOutRedirectUrl ? { redirectUrl: signOutRedirectUrl } : undefined);
      // Web Clerk redirects itself; native/webview flows need an explicit
      // route settlement after the promise resolves.
      if (!signOutRedirectUrl) router.replace("/auth" as never);
    } catch {
      setSignOutMessage(t("account.signOutError"));
    } finally {
      setSigningOut(false);
    }
  };

  if (!isSignedIn || !user) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <Header onClose={() => router.back()} />
        <View style={styles.emptyAccount}>
          <Text style={[styles.title, { color: colors.foreground }]}>{t("account.title")}</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>{t("account.body")}</Text>
          <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => router.replace("/auth" as never)}>
            <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>{t("auth.signIn")} / {t("auth.createAccount")}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Header onClose={() => router.back()} />
      <KeyboardAwareScrollViewCompat contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]} bottomOffset={24}>
        <Text style={[styles.kicker, { color: colors.primary }]}>{t("account.kicker")}</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>{t("account.title")}</Text>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>{t("account.body")}</Text>

        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Text style={[styles.avatarText, { color: colors.accentForeground }]}>{fullName.slice(0, 2).toUpperCase()}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={[styles.profileName, { color: colors.foreground }]}>{fullName}</Text>
            <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>{email}</Text>
            <Text style={[styles.verified, { color: user.primaryEmailAddress?.verification?.status === "verified" ? colors.success : colors.mutedForeground }]}>
              {user.primaryEmailAddress?.verification?.status === "verified" ? t("account.verified") : t("account.emailUnverified")}
            </Text>
          </View>
        </View>

        {bootstrapMessage ? (
          <View accessibilityRole="summary">
            <Text testID="account-bootstrap-status" accessibilityRole="alert" style={[styles.sectionNote, { color: bootstrapMessage === t("account.bootstrapError") ? colors.destructive : colors.mutedForeground }]}>
              {bootstrapMessage}
            </Text>
            {bootstrapMessage === t("account.bootstrapError") ? (
              <Pressable
                testID="account-bootstrap-retry"
                onPress={() => setBootstrapRetry((attempt) => attempt + 1)}
                disabled={bootstrapBusy}
                style={[styles.smallButton, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, opacity: bootstrapBusy ? 0.6 : 1 }]}
              >
                <Text style={[styles.smallButtonText, { color: colors.foreground }]}>{bootstrapBusy ? t("account.bootstrapLoading") : t("startup.retryAccount")}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <Pressable
          testID="account-plan-row"
          onPress={() => router.push("/monetization" as never)}
          style={({ pressed }) => [styles.planRow, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rtl ? "row-reverse" : "row" }, pressed && { opacity: 0.78 }]}
        >
          <View style={[styles.planIcon, { backgroundColor: colors.accent }]}><Feather name="credit-card" size={17} color={colors.accentForeground} /></View>
          <View style={styles.flex}>
            <Text style={[styles.settingTitle, { color: colors.foreground }]}>{t("account.planAccess")}</Text>
            <Text style={[styles.settingValue, { color: colors.mutedForeground }]}>
              {billingPreview.isLoading ? t("home.loading") : `${billingPlan.plan === "plus" ? t("billing.plus") : t("billing.free")} · ${t("billing.usedAvailable", { used: billingPlan.used, available: billingPlan.available })}`}
            </Text>
          </View>
          <Feather name={rtl ? "chevron-left" : "chevron-right"} size={17} color={colors.mutedForeground} />
        </Pressable>

        {hasLocalGarage ? (
          <View style={[styles.syncCard, { backgroundColor: colors.secondary }]}>
            <View style={styles.syncHeading}><Feather name="upload-cloud" size={18} color={colors.primary} /><Text style={[styles.cardTitle, { color: colors.secondaryForeground }]}>{t("account.localFound")}</Text></View>
             <Text style={[styles.cardBody, { color: colors.mutedForeground }]}>{t("account.syncQuestion", { count: legacy?.motorcycles.length ?? 0, plural: legacy?.motorcycles.length === 1 ? "" : "s" })}</Text>
            <Pressable testID="sync-local-garage" onPress={() => void syncGarage()} disabled={syncing} style={[styles.smallButton, { backgroundColor: colors.primary, opacity: syncing ? 0.6 : 1 }]}>
              <Text style={[styles.smallButtonText, { color: colors.primaryForeground }]}>{syncing ? t("account.syncing") : t("account.confirmSync")}</Text>
            </Pressable>
             <Pressable testID="keep-local-garage" onPress={confirmKeepLocal} disabled={syncing} style={[styles.smallButton, { borderColor: colors.border, borderWidth: 1 }]}>
               <Text style={[styles.smallButtonText, { color: colors.secondaryForeground }]}>{t('account.keepLocal')}</Text>
             </Pressable>
            {syncMessage ? <Text style={[styles.cardBody, { color: colors.mutedForeground }]}>{syncMessage}</Text> : null}
          </View>
        ) : null}
        <Section title={t('account.receiveMotorcycle')}>
          <Text style={[styles.sectionNote, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{t('account.transferHelp')}</Text>
          <TextInput
            testID="transfer-credential-input"
            style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
            value={transferCredential}
            onChangeText={(value) => { setTransferCredential(value); setTransferValidation(null); }}
              placeholder="RAHAL-XFER-…"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {transferValidation ? (
            <View style={[styles.transferPreview, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.transferBike, { color: colors.secondaryForeground }]}>{transferValidation.motorcycle.manufacturer} {transferValidation.motorcycle.model} · {transferValidation.motorcycle.modelYear}</Text>
              <Text style={[styles.transferExpiry, { color: colors.mutedForeground }]}>{t('account.transferExpiry', { date: new Date(transferValidation.expiresAt).toLocaleString() })}</Text>
              <Pressable testID="accept-transfer" onPress={() => void acceptIncomingTransfer()} disabled={confirmTransfer.isPending} style={[styles.smallButton, { backgroundColor: colors.primary, opacity: confirmTransfer.isPending ? 0.6 : 1 }]}>
                <Text style={[styles.smallButtonText, { color: colors.primaryForeground }]}>{confirmTransfer.isPending ? t('account.accepting') : t('account.accept')}</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable testID="validate-transfer" onPress={() => void validateIncomingTransfer()} disabled={!transferCredential.trim() || validateTransfer.isPending} style={[styles.smallButton, { backgroundColor: colors.primary, opacity: !transferCredential.trim() || validateTransfer.isPending ? 0.6 : 1 }]}>
              <Text style={[styles.smallButtonText, { color: colors.primaryForeground }]}>{validateTransfer.isPending ? t('account.checking') : t('account.reviewTransfer')}</Text>
            </Pressable>
          )}
          {transferMessage ? <Text style={[styles.sectionNote, { color: transferValidation || transferMessage.includes("now in") ? colors.success : colors.destructive }]}>{transferMessage}</Text> : null}
        </Section>

        <Section title={t("language.settings")}>
          <Pressable testID="account-language" onPress={() => router.push("/language" as never)} style={[styles.settingRow, { flexDirection: rtl ? "row-reverse" : "row" }]}>
            <Feather name="globe" size={17} color={colors.primary} />
            <View style={styles.flex}>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>{t("language.title")}</Text>
              <Text style={[styles.settingValue, { color: colors.mutedForeground }]}>{language.nativeName}</Text>
            </View>
            <Feather name={rtl ? "chevron-left" : "chevron-right"} size={17} color={colors.mutedForeground} />
          </Pressable>
        </Section>
        <Section title={t("account.profile")}>
          <SettingRow icon="user" title={t("account.fullName")} value={fullName} />
          <SettingRow icon="mail" title={t("account.email")} value={email} />
          <View style={styles.usernameBlock}>
            <Text style={[styles.settingTitle, { color: colors.foreground }]}>{t("account.usernameTitle")}</Text>
            <Text style={[styles.sectionNote, { color: colors.mutedForeground }]}>{t("account.usernameHint")}</Text>
            <TextInput
              testID="account-username"
              value={usernameDraft}
              onChangeText={(value) => { setUsernameDraft(value); setUsernameMessage(""); }}
              placeholder={t("account.usernamePlaceholder")}
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
            />
            <Pressable testID="account-username-save" onPress={() => void saveUsername()} disabled={usernameBusy} style={[styles.smallButton, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, opacity: usernameBusy ? 0.6 : 1 }]}>
              <Text style={[styles.smallButtonText, { color: colors.foreground }]}>{usernameBusy ? t("account.usernameChecking") : username ? t("account.usernameUpdate") : t("account.usernameSave")}</Text>
            </Pressable>
            {usernameMessage ? <Text style={[styles.sectionNote, { color: usernameMessage === "account.usernameSaved" ? colors.success : colors.destructive }]}>{t(usernameMessage)}</Text> : null}
          </View>
        </Section>
        <Section title={t("account.connected")}>
          <SettingRow icon="globe" title="Google" value={connectedProviders.includes("google") ? t("account.connectedStatus") : t("account.notConnected")} />
          <SettingRow icon="smartphone" title="Apple" value={connectedProviders.includes("apple") ? t("account.connectedStatus") : t("account.notConnected")} />
          <Text style={[styles.sectionNote, { color: colors.mutedForeground }]}>{t("account.providerNote")}</Text>
        </Section>
        <Section title={t("account.security")}>
          <Text style={[styles.sectionNote, { color: colors.mutedForeground }]}>{t("account.changePasswordNote")}</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]} value={currentPassword} onChangeText={setCurrentPassword} placeholder={t("account.currentPassword")} placeholderTextColor={colors.mutedForeground} secureTextEntry />
          <TextInput style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]} value={newPassword} onChangeText={setNewPassword} placeholder={t("account.newPassword")} placeholderTextColor={colors.mutedForeground} secureTextEntry />
          <Pressable testID="change-password" onPress={() => void updatePassword()} disabled={passwordBusy} style={[styles.smallButton, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, opacity: passwordBusy ? 0.6 : 1 }]}>
            <Text style={[styles.smallButtonText, { color: colors.foreground }]}>{passwordBusy ? t("account.updating") : t("account.changePassword")}</Text>
          </Pressable>
          {passwordMessage ? <Text style={[styles.sectionNote, { color: passwordMessage === t("account.updated") ? colors.success : colors.destructive }]}>{passwordMessage}</Text> : null}
        </Section>
        <Section title={t("account.notifications")}>
          <SettingRow icon="bell" title={t("account.reminders")} value={t("account.phase2")} />
        </Section>
        <Section title={t("account.privacy")}>
          <SettingRow icon="lock" title={t("account.privateData")} value={t("account.protected")} />
          <Pressable
            testID="general-trash"
            accessibilityRole="button"
            onPress={() => router.push("/ride-trash" as never)}
            style={[styles.settingRow, { flexDirection: rtl ? "row-reverse" : "row" }]}
          >
            <Feather name="trash-2" size={17} color={colors.primary} />
            <View style={styles.flex}>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>{trashCopy.title}</Text>
              <Text style={[styles.settingValue, { color: colors.mutedForeground }]}>{trashCopy.value}</Text>
            </View>
            <Feather name={rtl ? "chevron-left" : "chevron-right"} size={17} color={colors.mutedForeground} />
          </Pressable>
        </Section>
        <Pressable
          testID="sign-out"
          onPress={() => void performSignOut()}
          disabled={signingOut}
          accessibilityState={{ disabled: signingOut }}
          style={[styles.signOutButton, { borderColor: colors.border, opacity: signingOut ? 0.6 : 1 }]}
        >
          <Feather name="log-out" size={17} color={colors.foreground} />
          <Text style={[styles.smallButtonText, { color: colors.foreground }]}>{signingOut ? "Signing out…" : t("account.signOut")}</Text>
        </Pressable>
        {signOutMessage ? <Text accessibilityRole="alert" style={[styles.sectionNote, { color: colors.destructive }]}>{signOutMessage}</Text> : null}
        <Pressable testID="delete-account" accessibilityRole="button" onPress={() => setDeletePanelOpen(true)} style={styles.deleteButton}>
          <Text style={[styles.deleteText, { color: colors.destructive }]}>{deleteBusy ? t("account.updating") : t("account.delete")}</Text>
        </Pressable>
        {(deletePanelOpen || deletionStatus) && (
          <View testID="account-deletion-panel" style={[styles.syncCard, { backgroundColor: colors.secondary, gap: 12 }]}>
            <Text style={[styles.cardBody, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>{deletionText.disclosure}</Text>
            <Text testID="account-deletion-billing" style={[styles.cardBody, { color: colors.foreground }]}>{deletionText.billing}</Text>
            {(purchaseChannels?.owner === deletionOwner && purchaseChannels?.values?.length
              ? purchaseChannels.values : ["UNKNOWN"] as const).map(channel => (
              <Text key={channel} style={[styles.sectionNote, { color: colors.foreground }]}>{deletionText.channels[channel]}</Text>
            ))}
            <Pressable accessibilityRole="button" testID="account-deletion-verify" disabled={deleteBusy || signingOut}
              onPress={() => void performSignOut()}>
              <Text style={[styles.smallButtonText, { color: colors.primary }]}>{deletionText.signIn}</Text>
            </Pressable>
            {(!deletionStatus || (deletionStatus.canCancel && Boolean(remaining))) && (
              <Pressable testID="export-account-data" accessibilityRole="button" disabled={deleteBusy}
                onPress={() => void performPersonalExport()}>
                <Text style={[styles.smallButtonText, { color: colors.primary }]}>{deletionText.export}</Text>
              </Pressable>
            )}
            {deletionStatus ? (
              <>
                <Text testID="account-deletion-status" accessibilityRole="alert" accessibilityLiveRegion="polite"
                  style={[styles.cardBody, { color: colors.destructive, textAlign: rtl ? "right" : "left" }]}>
                  {deletionStatus.deletionComplete ? deletionText.deleted
                    : deletionStatus.legacyReviewRequired ? deletionText.legacy
                    : deletionStatus.lifecycleState === "DELETION_REQUESTED" ? deletionText.requested
                    : remaining === 0 ? deletionText.blocked : deletionText.pending}
                </Text>
                {remainingMinutes !== null ? (
                  <Text testID="account-deletion-countdown" style={[styles.sectionNote, { color: colors.foreground }]}>
                    {deletionText.recovery}: {Math.floor(remainingMinutes / 1440)} {deletionText.day}{" "}
                    {Math.floor(remainingMinutes / 60) % 24} {deletionText.hour}{" "}
                    {remainingMinutes % 60} {deletionText.minute}
                  </Text>
                ) : null}
                {deletionStatus.canCancel && Boolean(remaining) ? (
                  <Pressable accessibilityRole="button" testID="cancel-account-deletion" disabled={deleteBusy}
                    onPress={() => void performCancelDeletion()}>
                    <Text style={[styles.smallButtonText, { color: colors.primary }]}>{deletionText.cancel}</Text>
                  </Pressable>
                ) : null}
                {deletionStatus.operations.map((operation) => (
                  <Text key={operation.category} style={[styles.sectionNote, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>
                    {deletionOperationLabel(language.code, operation.category, operation.status)}
                  </Text>
                ))}
                {deletionStatus.recoveryMotorcycles?.map((bike) => (
                  <Pressable key={bike.id} disabled={deleteBusy} accessibilityRole="button"
                    onPress={() => {
                      setDeleteBusy(true);
                      void recoverDeletionMotorcycle(bike.id, bike.revision)
                        .then(() => refreshDeletion())
                        .catch(() => setDeletionMessage(deletionText.error))
                        .finally(() => setDeleteBusy(false));
                    }}>
                    <Text style={{ color: colors.primary }}>
                      {language.code.startsWith("ar") ? "استرجاع الدراجة للسماح بنقل الملكية" :
                        language.code === "tr" ? "Mülkiyet devri için motosikleti geri yükle" :
                          "Restore motorcycle to allow ownership transfer"}: {bike.model}
                    </Text>
                  </Pressable>
                ))}
              </>
            ) : <>
            <Text style={[styles.sectionNote, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>{deletionText.confirm}</Text>
            <TextInput testID="account-deletion-confirmation" accessibilityLabel={deletionText.confirm}
              placeholder="DELETE MY ACCOUNT" autoCapitalize="characters" autoCorrect={false}
              value={deleteConfirmation} onChangeText={setDeleteConfirmation}
              style={[styles.input, { color: colors.foreground, borderColor: colors.border }]} />
            <Pressable testID="account-deletion-submit" accessibilityRole="button"
              accessibilityState={{ disabled: deleteBusy || deleteConfirmation !== "DELETE MY ACCOUNT", busy: deleteBusy }}
              disabled={deleteBusy || deleteConfirmation !== "DELETE MY ACCOUNT"}
              onPress={() => void performDelete()} style={styles.deleteButton}>
              <Text style={[styles.deleteText, { color: colors.destructive }]}>{deletionText.submit}</Text>
            </Pressable>
            </>}
            <Pressable accessibilityRole="button" accessibilityLabel={deletionText.inspect}
              onPress={() => void refreshDeletion()}><Text style={[styles.smallButtonText, { color: colors.primary }]}>{deletionText.inspect}</Text></Pressable>
            {!!deletionMessage && <Text accessibilityRole="alert" style={[styles.sectionNote, { color: colors.destructive }]}>{deletionMessage}</Text>}
          </View>
        )}
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function Header({ onClose }: { onClose: () => void }) {
  const colors = useColors();
  return <View style={styles.header}><Pressable onPress={onClose} hitSlop={12}><Feather name="x" size={22} color={colors.foreground} /></Pressable><Text style={[styles.headerTitle, { color: colors.foreground }]}>RAHAL</Text><View style={{ width: 22 }} /></View>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useColors();
  return <View style={styles.section}><Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title}</Text><View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>{children}</View></View>;
}

function SettingRow({ icon, title, value }: { icon: keyof typeof Feather.glyphMap; title: string; value: string }) {
  const colors = useColors();
  return <View style={styles.settingRow}><Feather name={icon} size={17} color={colors.primary} /><View style={styles.flex}><Text style={[styles.settingTitle, { color: colors.foreground }]}>{title}</Text><Text style={[styles.settingValue, { color: colors.mutedForeground }]}>{value}</Text></View></View>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 58, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
  content: { paddingHorizontal: 20, paddingTop: 28, gap: 18 },
  kicker: { fontFamily: "Inter_700Bold", fontSize: 12, letterSpacing: 2.2 },
  title: { fontFamily: "Inter_700Bold", fontSize: 28, letterSpacing: -0.8 },
  body: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21 },
  profileCard: { borderWidth: 1, borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "center", gap: 13 },
  avatar: { width: 52, height: 52, borderRadius: 26, justifyContent: "center", alignItems: "center" },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 15 },
  flex: { flex: 1 },
  profileName: { fontFamily: "Inter_700Bold", fontSize: 16 },
  profileEmail: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 3 },
  verified: { fontFamily: "Inter_600SemiBold", fontSize: 11, marginTop: 7 },
  syncCard: { borderRadius: 18, padding: 16, gap: 11 },
  syncHeading: { flexDirection: "row", alignItems: "center", gap: 9 },
  cardTitle: { fontFamily: "Inter_700Bold", fontSize: 14 },
  cardBody: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18 },
  smallButton: { minHeight: 44, borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  smallButtonText: { fontFamily: "Inter_700Bold", fontSize: 12 },
  section: { gap: 8 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 11, letterSpacing: 1.3, textTransform: "uppercase" },
  sectionCard: { borderRadius: 17, borderWidth: 1, paddingHorizontal: 15 },
  usernameBlock: { paddingVertical: 12 },
  settingRow: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: "rgba(128, 128, 128, 0.12)" },
  settingTitle: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  settingValue: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 3 },
  planRow: { minHeight: 70, borderRadius: 17, borderWidth: 1, paddingHorizontal: 15, gap: 12, alignItems: "center" },
  planIcon: { width: 34, height: 34, borderRadius: 17, justifyContent: "center", alignItems: "center" },
  sectionNote: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18, paddingVertical: 12 },
  transferPreview: { borderRadius: 13, padding: 13, gap: 7 },
  transferBike: { fontFamily: "Inter_700Bold", fontSize: 13 },
  transferExpiry: { fontFamily: "Inter_400Regular", fontSize: 11 },
  input: { minHeight: 50, borderRadius: 13, borderWidth: 1, paddingHorizontal: 14, fontFamily: "Inter_500Medium", fontSize: 13, marginVertical: 6 },
  signOutButton: { minHeight: 50, borderRadius: 14, borderWidth: 1, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 8 },
  deleteButton: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  deleteText: { fontFamily: "Inter_700Bold", fontSize: 13 },
  button: { minHeight: 54, borderRadius: 16, justifyContent: "center", alignItems: "center", marginTop: 8, paddingHorizontal: 16 },
  buttonText: { fontFamily: "Inter_700Bold", fontSize: 14 },
  emptyAccount: { flex: 1, paddingHorizontal: 24, justifyContent: "center", gap: 14 },
});