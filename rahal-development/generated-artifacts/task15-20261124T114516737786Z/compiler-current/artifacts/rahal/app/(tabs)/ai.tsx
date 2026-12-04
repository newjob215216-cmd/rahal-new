import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView, useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  AiCapabilities,
  AiConversationInput,
  AiConversation,
  AiCreditCostsResponse,
  AiCreditState,
  AiMediaRequest,
  AiReceiptProposal,
  cancelAiReceiptProposal,
  commitAiReceiptProposal,
  AiMessage,
  analyzeAiImage,
  createAiConversation,
  deleteAiConversation,
  getAiCapabilities,
  getAiCreditCosts,
  getAiCredits,
  GroundedAiAnswer,
  GroundedAiEvidence,
  listAiMessages,
  listAiConversations,
  sendAiMessage,
  customFetch,
  getApiFailureKind,
} from "@workspace/api-client-react";
import { Screen } from "@/components/Screen";
import { useGarage } from "@/context/GarageContext";
import { useCapabilities, useCapabilityRouter } from "@/hooks/useCapabilities";
import { useMaintenance } from "@/context/MaintenanceContext";
import { useColors } from "@/hooks/useColors";
import { useLocalization } from "@/localization";
import { uploadPrivateMotorcycleFile } from "@/lib/privateUpload";
import { SmartScannerConsentControl } from "@/components/SmartScannerConsentControl";
import { decideSmartScannerConsent, getSmartScannerConsent } from "@/lib/smartScannerConsentApi";
import { createScannerConsentReadGuard, isScannerConsentDenial } from "@/lib/smartScannerConsentPresentation";
import {
  isSmartScannerAllowedForAccount,
  isReceiptPrompt,
  withFreshScannerPermission,
  type SmartScannerConsent,
  type SmartScannerDecision,
} from "@/lib/smartScannerConsentPolicy";
import { createInteractionGuard } from "@/lib/interactionGuard";
import { useVoiceTranscription } from "@/hooks/useVoiceTranscription";
import {
  aiContextKey,
  aiErrorKind,
  canSpendCredits,
  configuredCreditCost,
  formatResetLabel,
  shouldReuseRequestId,
} from "@/lib/aiPhase15Policy";

type ChatMessage = AiMessage & {
  attachmentUri?: string;
  attachmentPath?: string;
  attachmentMimeType?: string;
};
type PendingAsset = {
  uri: string;
  name: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  size?: number;
  kind: "image";
  receiptScan?: boolean;
};

type SelectedLocation = {
  label: string;
  latitude?: number;
  longitude?: number;
};

const CONVERSATIONS_KEY = "@rahal/ai-conversations";
function parseConversationIds(stored: string | null): Record<string, string> {
  if (!stored) return {};
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, string] =>
          typeof entry[1] === "string" && entry[1].trim().length > 0,
      ),
    );
  } catch {
    return {};
  }
}

async function removeStoredConversation(storageKey: string, contextId: string, id: string | null) {
  if (!id) return;
  const ids = parseConversationIds(await AsyncStorage.getItem(storageKey));
  if (ids[contextId] !== id) return;
  delete ids[contextId];
  await AsyncStorage.setItem(storageKey, JSON.stringify(ids));
}

function errorStatus(error: unknown): number | undefined {
  return typeof error === "object" && error !== null && "status" in error &&
    typeof error.status === "number"
    ? error.status
    : undefined;
}

function errorMessage(error: unknown, unavailableMessage: string) {
  if (getApiFailureKind(error) === "offline") return unavailableMessage;
  return error instanceof Error
    ? error.message
    : "RAHAL AI could not answer right now.";
}

function messageFromAnswer(answer: GroundedAiAnswer, conversationId: string): ChatMessage {
  return {
    id: `answer-${Date.now()}`,
    conversationId,
    role: "assistant",
    content: answer.answer,
    confidence: answer.confidence,
    knowledgeStatus: answer.knowledgeStatus,
    evidence: answer.evidence,
    conflicts: answer.conflicts,
    createdAt: new Date().toISOString(),
  };
}

function isSupportedImageType(type: string | undefined): PendingAsset["mimeType"] {
  if (type === "image/png") return "image/png";
  if (type === "image/webp") return "image/webp";
  return "image/jpeg";
}

function newRequestId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

async function analyzeVisionImage(input: {
  motorcycleId: string;
  objectPath: string;
  conversationId: string;
  requestId: string;
  content?: string;
}) {
  return customFetch<{ answer: string; credits: AiCreditState }>(
    "/api/ai/media/vision",
    { method: "POST", responseType: "json", body: JSON.stringify(input) },
  );
}

function isDangerousPrompt(value: string) {
  return /(brake|oil pressure|overheat|overheating|fuel leak|burning smell|tire damage|loss of control|فرامل|زيت|حرارة|تسرب الوقود|lastik|fren|yakıt kaçağı|aşırı ısın)/i.test(value);
}

export default function AiScreen() {
  return <AuthenticatedAiScreen />;
}

function AuthenticatedAiScreen() {
  const router = useCapabilityRouter();
  const { requireCapability } = useCapabilities();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, rtl, formatNumber, locale } = useLocalization();
  const { selectedMotorcycle, isSessionSignedIn, sessionUserId } = useGarage();
  const { refreshOverview } = useMaintenance();
  const isSignedIn = isSessionSignedIn && Boolean(sessionUserId);
  const userId = sessionUserId;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [lastRequestId, setLastRequestId] = useState<string | null>(null);
  const [lastLocationContext, setLastLocationContext] = useState<SelectedLocation | undefined>(undefined);
  const [credits, setCredits] = useState<AiCreditState | null>(null);
  const [creditCosts, setCreditCosts] = useState<AiCreditCostsResponse | null>(null);
  const [capabilities, setCapabilities] = useState<AiCapabilities | null>(null);
  const [creditsLoading, setCreditsLoading] = useState(false);
  const [creditsUnavailable, setCreditsUnavailable] = useState(false);
  const [showCreditUpsell, setShowCreditUpsell] = useState(false);
  const [capabilitiesLoading, setCapabilitiesLoading] = useState(false);
  const [capabilitiesUnavailable, setCapabilitiesUnavailable] = useState(false);
  const [pendingAsset, setPendingAsset] = useState<PendingAsset | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(null);
  const [showLocationChooser, setShowLocationChooser] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<{ key: string, text: string } | null>(null);
  const [locationInput, setLocationInput] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [assetLoading, setAssetLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<AiConversation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [receiptProposal, setReceiptProposal] = useState<AiReceiptProposal | null>(null);
  const [proposalBusy, setProposalBusy] = useState(false);
  const [scannerConsent, setScannerConsent] = useState<SmartScannerConsent | null>(null);
  const [scannerConsentAccountId, setScannerConsentAccountId] = useState<string | null>(null);
  const [scannerConsentLoading, setScannerConsentLoading] = useState(false);
  const [scannerConsentUnavailable, setScannerConsentUnavailable] = useState(false);
  const [scannerConsentBusy, setScannerConsentBusy] = useState(false);
  const [scannerConsentExpanded, setScannerConsentExpanded] = useState(false);
  const scannerReadGuard = useRef(createScannerConsentReadGuard());
  const scannerDecisionGuard = useRef(createInteractionGuard());
  const bikeId = selectedMotorcycle?.id;
  const tabBarReservation = Platform.OS === "web" ? 84 : 49 + insets.bottom;
  const keyboardVisible = useKeyboardState((keyboard) => keyboard.isVisible);
  const composerBottomPadding = Platform.OS === "web"
    ? tabBarReservation + 10
    : keyboardVisible ? 10 : tabBarReservation + 10;
  const contextId = aiContextKey(bikeId);
  const conversationStorageKey = `${CONVERSATIONS_KEY}:${userId ?? "signed-out"}`;
  const activeBikeRef = useRef(contextId);
  const sendInFlightRef = useRef(createInteractionGuard());
  const scannerAccountRef = useRef(userId ?? null);
  scannerAccountRef.current = userId ?? null;
  const {
    state: voiceState,
    toggle: toggleVoice,
    waveformLevel,
    waveformBars,
    durationSeconds: voiceDurationSeconds,
    disabled: voiceButtonDisabled,
  } = useVoiceTranscription({
    motorcycleId: selectedMotorcycle?.id ?? null,
    contextKey: contextId,
    enabled: isSignedIn && Boolean(selectedMotorcycle) && capabilities?.voice?.available === true && !capabilitiesUnavailable,
    blocked: loading || Boolean(pendingAsset),
    permissionMessage: t("ai.voicePermission"),
    unavailableMessage: t("ai.unavailable"),
    onAttempt: () => setError(null),
    onSuccess: (result) => {
      setError(null);
      setDraft((current) => current.trim() ? `${current.trim()} ${result.transcript}` : result.transcript);
      setCredits(result.credits);
    },
    onError: (message) => {
      setError(null);
      Alert.alert(t("ai.voiceStart"), message);
    },
  });

  // A conversation is intentionally reset at the motorcycle boundary. The
  // server still resolves and verifies the motorcycle from the conversation;
  // this local reset prevents stale messages being displayed during a switch.
  useEffect(() => {
    activeBikeRef.current = contextId;
    let active = true;
    setMessages([]);
    setConversationId(null);
    setError(null);
    setPendingAsset(null);
    setReceiptProposal(null);
    setSelectedLocation(null);
    setLastLocationContext(undefined);
    if (!isSignedIn) return () => {
      active = false;
    };
    void AsyncStorage.getItem(conversationStorageKey).then(async (stored) => {
      const id = parseConversationIds(stored)[contextId];
      if (!id || !active) return;
      try {
        const data = await listAiMessages(id);
        if (!active) return;
        setConversationId(id);
        setMessages(data);
      } catch (loadError) {
        if (errorStatus(loadError) === 404) await removeStoredConversation(conversationStorageKey, contextId, id);
        if (active && errorStatus(loadError) !== 404) setError(errorMessage(loadError, t("ai.unavailable")));
      }
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [contextId, conversationStorageKey, isSignedIn]);

  useEffect(() => {
    let active = true;
    setCredits(null);
    setCreditCosts(null);
    setCapabilities(null);
    setCreditsUnavailable(false);
    setCapabilitiesUnavailable(false);
    if (!isSignedIn) return () => { active = false; };
    setCreditsLoading(true);
    void getAiCredits().then((snapshot) => {
      if (active) setCredits(snapshot);
    }).catch((creditError) => {
      // Do not invent either a balance or an operation price when the
      // authoritative endpoint is unavailable.
      if (active) setCreditsUnavailable(errorStatus(creditError) !== 401);
    }).finally(() => {
      if (active) setCreditsLoading(false);
    });
    void getAiCreditCosts().then((costs) => {
      if (active) setCreditCosts(costs);
    }).catch(() => {
      if (active) setCreditCosts(null);
    });
    setCapabilitiesLoading(true);
    void getAiCapabilities().then((available) => {
      if (active) setCapabilities(available);
    }).catch(() => {
      if (active) {
        setCapabilities(null);
        setCapabilitiesUnavailable(true);
      }
    }).finally(() => {
      if (active) setCapabilitiesLoading(false);
    });
    return () => { active = false; };
  }, [isSignedIn]);

  const refreshScannerConsent = useCallback(async () => {
    const currentRead = scannerReadGuard.current.begin();
    if (!isSignedIn || !userId) {
      setScannerConsent(null);
      setScannerConsentAccountId(null);
      setScannerConsentUnavailable(false);
      return null;
    }
    setScannerConsentLoading(true);
    setScannerConsent(null);
    setScannerConsentAccountId(null);
    try {
      const status = await getSmartScannerConsent();
      if (scannerAccountRef.current !== userId || !currentRead()) return null;
      setScannerConsent(status);
      setScannerConsentAccountId(userId);
      setScannerConsentUnavailable(false);
      return status;
    } catch (error) {
      if (scannerAccountRef.current !== userId || !currentRead()) return null;
      setScannerConsentUnavailable(true);
      throw error;
    } finally {
      if (scannerAccountRef.current === userId && currentRead()) setScannerConsentLoading(false);
    }
  }, [isSignedIn, userId]);

  useEffect(() => {
    scannerAccountRef.current = userId ?? null;
    scannerReadGuard.current.invalidate();
    scannerDecisionGuard.current = createInteractionGuard();
    setScannerConsentBusy(false);
    setScannerConsent(null);
    setScannerConsentAccountId(null);
    setScannerConsentUnavailable(false);
    setScannerConsentExpanded(false);
    if (!isSignedIn || !userId) {
      setScannerConsentLoading(false);
      return;
    }
    void refreshScannerConsent().catch(() => {
      if (scannerAccountRef.current === userId) {
        setScannerConsentLoading(false);
        setScannerConsentUnavailable(true);
      }
    });
  }, [isSignedIn, refreshScannerConsent, userId]);

  const inspectScannerConsent = useCallback(async () => {
    setScannerConsentExpanded(true);
    try {
      await refreshScannerConsent();
    } catch {
      setScannerConsentUnavailable(true);
      setError(t("ai.scannerStatusUnavailable"));
    }
  }, [refreshScannerConsent, t]);

  const decideScannerConsent = useCallback(async (state: SmartScannerDecision) => {
    const guard = scannerDecisionGuard.current;
    if (!isSignedIn || !userId || !guard.tryAcquire()) return;
    scannerReadGuard.current.invalidate();
    setScannerConsentLoading(false);
    setScannerConsentBusy(true);
    try {
      const status = await decideSmartScannerConsent(state);
      if (scannerAccountRef.current === userId) {
        scannerReadGuard.current.invalidate();
        setScannerConsentLoading(false);
        setScannerConsent(status);
        setScannerConsentAccountId(userId);
        setScannerConsentUnavailable(false);
      }
    } catch {
      if (scannerAccountRef.current !== userId) return;
      setScannerConsentUnavailable(true);
      setError(t("ai.scannerDecisionUnavailable"));
      try { await refreshScannerConsent(); } catch { /* Keep the last explicit server state. */ }
    } finally {
      guard.release();
      if (scannerAccountRef.current === userId) setScannerConsentBusy(false);
    }
  }, [isSignedIn, refreshScannerConsent, t, userId]);

  const ensureConversation = useCallback(async () => {
    if (conversationId) return conversationId;
    if (!isSignedIn) throw new Error(t("ai.signIn"));
    const motorcycle = selectedMotorcycle ? {
      id: selectedMotorcycle.id,
      ...(selectedMotorcycle.engineSize.trim()
        ? { engineSize: selectedMotorcycle.engineSize.trim() }
        : {}),
      ...(selectedMotorcycle.variant && selectedMotorcycle.market
        ? {
            variant: selectedMotorcycle.variant,
            market: selectedMotorcycle.market,
            language: selectedMotorcycle.language ?? locale,
          }
        : {}),
      ...(selectedMotorcycle.catalogIdentity
        ? { model: selectedMotorcycle.catalogIdentity.model, year: selectedMotorcycle.catalogIdentity.year }
        : {}),
    } as AiConversationInput["motorcycle"] : undefined;
    const conversation = await createAiConversation(
      (selectedMotorcycle ? { locale, motorcycle } : { locale }) as AiConversationInput,
    );
    const stored = parseConversationIds(await AsyncStorage.getItem(conversationStorageKey));
    stored[contextId] = conversation.id;
    await AsyncStorage.setItem(conversationStorageKey, JSON.stringify(stored));
    setConversationId(conversation.id);
    return conversation.id;
  }, [contextId, conversationStorageKey, conversationId, isSignedIn, locale, selectedMotorcycle, t]);

  const chooseImage = useCallback(async (receiptScan = false) => {
    if (!requireCapability('canUseAI')) return;
    if (capabilities?.image?.available !== true || !selectedMotorcycle || assetLoading) return;
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(t("ai.photoPermission"));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPendingAsset({
      uri: asset.uri,
      name: asset.fileName ?? `motorcycle-photo-${Date.now()}.jpg`,
      mimeType: isSupportedImageType(asset.mimeType),
      size: asset.fileSize,
      kind: "image",
      ...(receiptScan ? { receiptScan: true } : {}),
    });
    setLastRequestId(null);
  }, [assetLoading, capabilities, selectedMotorcycle, t]);

  const startReceiptScanner = useCallback(async () => {
    if (!requireCapability("canUseAI")) return;
    if (!selectedMotorcycle || assetLoading || !isSignedIn) return;
    setScannerConsentExpanded(true);
    try {
      await withFreshScannerPermission(userId ?? null, () => scannerAccountRef.current, refreshScannerConsent, async () => {
        setScannerConsentExpanded(false);
        await chooseImage(true);
      });
    } catch (error) {
      if (isScannerConsentDenial(error)) {
        setError(t("ai.scannerApprovalRequired"));
        return;
      }
      setScannerConsentUnavailable(true);
      setError(t("ai.scannerStatusUnavailable"));
    }
  }, [assetLoading, chooseImage, isSignedIn, refreshScannerConsent, requireCapability, selectedMotorcycle, t, userId]);

  const unsupportedDocument = useCallback(() => {
    Alert.alert(t("ai.document"), t("ai.documentUnavailable"));
  }, [t]);

  const uploadAndAnalyze = useCallback(async (asset: PendingAsset, requestId: string, content: string, receipt: boolean, activeConversationId: string) => {
    const processAsset = async () => {
    const response = await fetch(asset.uri);
    if (!response.ok) throw new Error(t("ai.attachmentReadError"));
    const bytes = await response.blob();
    const uploaded = await uploadPrivateMotorcycleFile({
      motorcycleId: selectedMotorcycle!.id,
      name: asset.name,
      mimeType: asset.mimeType,
      bytes,
      ...(receipt ? { endpoint: "smart-scanner" as const } : {}),
    });
    const mediaRequest: AiMediaRequest = {
      motorcycleId: selectedMotorcycle!.id,
      objectPath: uploaded.objectPath,
      requestId,
    };
    if (receipt) {
      const result = await analyzeAiImage(mediaRequest);
      setReceiptProposal(result.proposal);
      return { objectPath: uploaded.objectPath, receipt: true, answer: null };
    }
    const result = await analyzeVisionImage({ ...mediaRequest, conversationId: activeConversationId, content: content || undefined });
    return { objectPath: uploaded.objectPath, receipt: false, answer: result.answer };
    };
    return receipt
      ? withFreshScannerPermission(userId ?? null, () => scannerAccountRef.current, refreshScannerConsent, processAsset)
      : processAsset();
  }, [selectedMotorcycle, t, userId, refreshScannerConsent]);

  const send = useCallback(async (prompt?: string, replayRequestId?: string, locationOverride?: SelectedLocation) => {
    if (!requireCapability('canUseAI')) return;
    const content = (prompt ?? draft).trim();
    if ((!content && !pendingAsset) || loading || !isSignedIn) return;
    if (!sendInFlightRef.current.tryAcquire()) return;
    try {
    // A failed capability/credit read is not permission to guess. The server
    // remains authoritative, but the client must not present a usable control
    // while it cannot establish that this operation is supported.
    if (
      capabilitiesLoading ||
      capabilitiesUnavailable ||
      capabilities?.text?.available !== true ||
      creditsLoading ||
      creditsUnavailable
    ) {
      setError(capabilitiesUnavailable || capabilities?.text?.available !== true
        ? t("ai.unavailable")
        : t("ai.creditsUnavailable"));
      return;
    }
    const requestContextKey = aiContextKey(selectedMotorcycle?.id);
    const receipt = Boolean(pendingAsset && (pendingAsset.receiptScan || isReceiptPrompt(content)));
    const expectedCost = configuredCreditCost(
      creditCosts?.costs ?? null,
      receipt ? "RECEIPT_OCR" : pendingAsset ? "IMAGE_ANALYSIS" : "TEXT_SIMPLE",
    );
    if (!canSpendCredits(credits, expectedCost)) {
       setShowCreditUpsell(true);
      return;
    }
    if (receipt) {
      let consent: SmartScannerConsent | null;
      try {
        consent = await refreshScannerConsent();
      } catch {
        setScannerConsentUnavailable(true);
        setScannerConsentExpanded(true);
        setError(t("ai.scannerStatusUnavailable"));
        return;
      }
      if (!isSmartScannerAllowedForAccount(consent, userId ?? null, scannerAccountRef.current)) {
        setScannerConsentExpanded(true);
        setError(t("ai.scannerConsentRequired"));
        return;
      }
    }
    setError(null);
    const requestId = replayRequestId ?? lastRequestId ?? newRequestId("ai-message");
    const requestLocation = locationOverride;
    setLastLocationContext(requestLocation);
    setLastPrompt(content);
    setLastRequestId(requestId);
    setDraft("");
    setAssetLoading(Boolean(pendingAsset));
    const userMessage: ChatMessage = {
      id: `local-${Date.now()}`,
      conversationId: conversationId ?? "",
      role: "user",
      // Captionless images remain visually captionless. The server supplies
      // the private Arabic provider instruction without exposing it in chat.
      content,
      ...(pendingAsset ? { attachmentUri: pendingAsset.uri, attachmentMimeType: pendingAsset.mimeType } : {}),
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, userMessage]);
    setLoading(true);
    let sentConversationId: string | null = null;
    try {
      const id = await ensureConversation();
      sentConversationId = id;
      if (activeBikeRef.current !== requestContextKey) return;
      if (pendingAsset) {
        const imageResult = await uploadAndAnalyze(pendingAsset, requestId, content, receipt, id);
        if (!imageResult.receipt && imageResult.answer) {
          setMessages((current) => [...current, {
            id: `vision-${Date.now()}`,
            conversationId: id,
            role: "assistant",
            content: imageResult.answer,
            confidence: "LOW",
            knowledgeStatus: "GENERAL_KNOWLEDGE",
            createdAt: new Date().toISOString(),
          }]);
        }
        setPendingAsset(null);
        setLastRequestId(null);
        setLoading(false);
        setAssetLoading(false);
        void getAiCredits().then(setCredits).catch(() => undefined);
        return;
      }
      if (activeBikeRef.current !== requestContextKey) return;
      const answer = await sendAiMessage(id, {
        content: content || t("ai.imageQuestion"),
        requestId,
        ...(requestLocation ? { locationContext: requestLocation } : {}),
      });
      if (activeBikeRef.current !== requestContextKey) return;
      setMessages((current) => [...current, messageFromAnswer(answer, id)]);
       setPendingAsset(null);
      setLastRequestId(null);
      void getAiCredits().then(setCredits).catch(() => undefined);
    } catch (sendError) {
      if (activeBikeRef.current !== requestContextKey) return;
      setMessages((current) => current.filter((message) => message.id !== userMessage.id));
      setDraft(content);
      const kind = aiErrorKind(sendError);
       if (isScannerConsentDenial(sendError)) {
         setScannerConsentExpanded(true);
         setError(t("ai.scannerConsentRequired"));
       }
       else if (kind === "credits") setShowCreditUpsell(true);
       else if (kind === "rate_limit") setError(t("ai.rateLimited"));
       else if (receipt) setError(t("ai.scannerProcessingFailed"));
      else if (kind === "unavailable") setError(t("ai.unavailable"));
      else setError(errorMessage(sendError, t("ai.unavailable")));
      if (!shouldReuseRequestId(sendError)) setLastRequestId(null);
      if (errorStatus(sendError) === 404) {
        await removeStoredConversation(conversationStorageKey, requestContextKey, sentConversationId ?? conversationId);
        setConversationId(null);
      }
      // A definitive provider failure is refunded by the server; refresh the
      // authoritative balance so the rider never sees a stale reservation.
      void getAiCredits().then(setCredits).catch(() => undefined);
    } finally {
      setAssetLoading(false);
      setLoading(false);
    }
    } finally {
      sendInFlightRef.current.release();
    }
  }, [
    conversationId,
    credits,
    creditCosts,
    draft,
    ensureConversation,
    isSignedIn,
    loading,
    lastRequestId,
    pendingAsset,
    conversationStorageKey,
    capabilitiesLoading,
    capabilitiesUnavailable,
    creditsLoading,
    creditsUnavailable,
    selectedMotorcycle,
    t,
    uploadAndAnalyze,
     refreshScannerConsent,
     userId,
     lastLocationContext,
  ]);

  const clear = useCallback(async () => {
    if (!requireCapability('canUseAI')) return;
    const id = conversationId;
    try {
      if (id) await deleteAiConversation(id);
      await removeStoredConversation(conversationStorageKey, contextId, id);
      setConversationId(null);
      setMessages([]);
      setError(null);
      setShowHistory(false);
    } catch (clearError) {
      if (errorStatus(clearError) === 404) {
        await removeStoredConversation(conversationStorageKey, contextId, id);
        setConversationId(null);
        setMessages([]);
        setError(null);
        return;
      }
      setError(errorMessage(clearError, t("ai.unavailable")));
    }
  }, [conversationStorageKey, contextId, conversationId]);

  const newChat = useCallback(async () => {
    await clear();
    setLastPrompt(null);
    setLastRequestId(null);
    setPendingAsset(null);
  }, [clear]);

  const loadConversationHistory = useCallback(async () => {
    if (!isSignedIn) return;
    setHistoryLoading(true);
    try {
      const rows = await listAiConversations();
      // Never offer a conversation from another motorcycle in the active
      // contextual mode. General history is similarly kept separate.
      setConversationHistory(rows.filter((row) =>
        row.motorcycleId === contextId || (contextId === "general" && !row.motorcycleId),
      ));
    } catch (historyError) {
      setError(errorMessage(historyError, t("ai.unavailable")));
    } finally {
      setHistoryLoading(false);
    }
  }, [contextId, isSignedIn]);

  const confidenceLabel = (confidence?: string) => {
    switch (confidence) {
      case "HIGH": return t("ai.confidenceHigh");
      case "MEDIUM": return t("ai.confidenceMedium");
      case "LOW": return t("ai.confidenceLow");
      case "INSUFFICIENT": return t("ai.confidenceInsufficient");
      default: return t("ai.confidenceUnknown");
    }
  };
  const statusLabel = (status?: string) => {
    switch (status) {
      case "MANUFACTURER_VERIFIED": return t("ai.statusManufacturerVerified");
      case "MANUFACTURER_SUPPORTED": return t("ai.statusManufacturerSupported");
      case "USER_REPORTED": return t("ai.statusUserReported");
      case "MIXED_EVIDENCE": return t("ai.statusMixedEvidence");
      case "GENERAL_KNOWLEDGE": return t("ai.statusGeneralKnowledge");
      case "INSUFFICIENT_EVIDENCE": return t("ai.statusInsufficientEvidence");
      default: return t("ai.statusUnknown");
    }
  };
  const verificationLabel = (state: string) => {
    switch (state) {
      case "VERIFIED": return t("ai.verificationVerified");
      case "OFFICIAL_SOURCE": return t("ai.verificationOfficial");
      case "MANUALLY_VERIFIED": return t("ai.verificationManual");
      case "SYSTEM_EXTRACTED": return t("ai.verificationExtracted");
      default: return t("ai.verificationUnverified");
    }
  };
  const evidenceDetails = (source: GroundedAiEvidence) => {
    const location = source.heading
      ? `${t("ai.heading")}: ${source.heading}${source.pageNumber ? ` · ${t("ai.page")} ${source.pageNumber}` : ""}`
      : source.pageNumber ? `${t("ai.page")} ${source.pageNumber}` : null;
    return [
      source.sourceTitle,
      location,
      `${t("ai.market")}: ${source.applicability.market}`,
      `${t("ai.language")}: ${source.applicability.language}`,
      `${t("ai.verification")}: ${verificationLabel(source.verificationState)}`,
    ].filter(Boolean).join(" · ");
  };

  const finishReceiptProposal = useCallback(async (action: "commit" | "cancel") => {
    if (!requireCapability('canUseAI')) return;
    if (!receiptProposal || receiptProposal.motorcycleId !== selectedMotorcycle?.id || proposalBusy) return;
    const proposalId = receiptProposal.id;
    setProposalBusy(true);
    try {
      if (action === "commit") {
        await commitAiReceiptProposal(proposalId);
        if (receiptProposal.motorcycleId) await refreshOverview(receiptProposal.motorcycleId);
      }
      else await cancelAiReceiptProposal(proposalId);
      if (activeBikeRef.current === contextId) setReceiptProposal(null);
      void getAiCredits().then(setCredits).catch(() => undefined);
    } catch (proposalError) {
      if (activeBikeRef.current === contextId) setError(errorMessage(proposalError, t("ai.unavailable")));
    } finally {
      setProposalBusy(false);
    }
  }, [contextId, proposalBusy, receiptProposal, refreshOverview, selectedMotorcycle]);


  const submitLocation = useCallback((loc: SelectedLocation) => {
    setSelectedLocation(loc);
    setShowLocationChooser(false);
    if (pendingPrompt) {
      void send(`${pendingPrompt.text} in ${loc.label}`, undefined, loc);
      setPendingPrompt(null);
    }
  }, [pendingPrompt, send]);

  const useCurrentLocation = useCallback(async () => {
    try {
      setLocationLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError(t("ai.locationPermission"));
        setLocationLoading(false);
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      const places = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      const place = places[0];
      const label = [place?.city, place?.district, place?.subregion, place?.region, place?.country]
        .find((value) => typeof value === "string" && value.trim())?.trim();
      if (!label) {
        setError(t("ai.locationPermission"));
        return;
      }
      submitLocation({ label, latitude: location.coords.latitude, longitude: location.coords.longitude });
    } catch (e) {
      setError(t("ai.locationPermission"));
    } finally {
      setLocationLoading(false);
    }
  }, [submitLocation, t]);

  const handlePromptTap = useCallback((promptKey: string, promptText: string) => {
    if ((promptKey === "riderSpots" || promptKey === "preRideWeather") && !selectedLocation) {
      setPendingPrompt({ key: promptKey, text: promptText });
      setShowLocationChooser(true);
      return;
    }
    const finalPrompt = selectedLocation && (promptKey === "riderSpots" || promptKey === "preRideWeather")
      ? `${promptText} in ${selectedLocation.label}`
      : promptText;
    void send(finalPrompt, undefined, (promptKey === "riderSpots" || promptKey === "preRideWeather") ? selectedLocation ?? undefined : undefined);
  }, [selectedLocation, send]);

  const prompts = useMemo(() => [
    { key: "faults", text: t("ai.faults") },
    { key: "riderSpots", text: t("ai.riderSpots") },
    { key: "preRideWeather", text: t("ai.preRideWeather") },
    ...(Number.isFinite(Number(selectedMotorcycle?.mileage)) && Number(selectedMotorcycle?.mileage) < 1500
      ? [{ key: "breakIn", text: t("ai.breakIn") }]
      : []),
  ], [selectedMotorcycle?.mileage, t]);
  const resetLabel = formatResetLabel(credits?.nextResetAt, locale);
  const canCompose = Boolean(
    isSignedIn &&
    !loading &&
    !sendInFlightRef.current.isHeld() &&
    !capabilitiesLoading &&
    !capabilitiesUnavailable &&
    capabilities?.text?.available === true &&
    !creditsLoading &&
    !creditsUnavailable,
  );
  const textCost = configuredCreditCost(creditCosts?.costs ?? null, "TEXT_SIMPLE");
  const dangerousPrompt = messages.some((message) => message.role === "user" && isDangerousPrompt(message.content));
  const creditRemaining = credits ? formatNumber(Math.max(0, credits.remaining)) : "—";
  const creditCapacity = credits ? formatNumber(Math.max(0, credits.cap ?? credits.allowance ?? 0)) : "—";
  const creditBadgeLabel = creditsLoading
    ? t("ai.creditsLoading")
    : creditsUnavailable
      ? t("ai.creditsUnavailable")
      : t("ai.creditBadgeAccessibility", { remaining: creditRemaining, capacity: creditCapacity });

  return (
    <Screen scroll={false} contentContainerStyle={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
        automaticOffset
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.messageListContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        >
          <View style={[styles.header, { flexDirection: rtl ? "row-reverse" : "row" }]}>
          <View style={[styles.aiMark, { backgroundColor: colors.primary }]}>
            <Feather name="cpu" size={19} color={colors.primaryForeground} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.kicker, { color: colors.primary }]}>{t("ai.kicker")}</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>{t("ai.title")}</Text>
          </View>
           <Pressable testID="ai-history" onPress={() => { setShowHistory((value) => !value); void loadConversationHistory(); }} hitSlop={10}>
            <Feather name="clock" size={18} color={colors.mutedForeground} />
          </Pressable>
           <Pressable testID="ai-new-chat" accessibilityRole="button" accessibilityLabel={t("ai.newChat")} onPress={() => void newChat()} hitSlop={10} style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
             <Feather name="plus" size={18} color={colors.primary} />
             <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 12 }}>{t("ai.newChat")}</Text>
           </Pressable>
          {!!messages.length && (
            <Pressable testID="ai-clear" onPress={() => void clear()} hitSlop={10}>
              <Feather name="trash-2" size={18} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

          <View testID="ai-mode-card" style={[styles.contextCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.contextTop, { flexDirection: rtl ? "row-reverse" : "row" }]}>
             <Text style={[styles.contextLabel, { color: colors.mutedForeground }]}>{selectedMotorcycle ? t("ai.context") : t("ai.generalMode")}</Text>
            <Text style={[styles.locked, { color: colors.primary }]}>{t("ai.serverLocked")}</Text>
          </View>
          <Text style={[styles.contextBike, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>
             {selectedMotorcycle ? `${selectedMotorcycle.manufacturer} ${selectedMotorcycle.model}` : t("ai.generalMode")}
          </Text>
          <Text style={[styles.contextMeta, { color: colors.mutedForeground, textAlign: rtl ? "right" : "left" }]}>
             {selectedMotorcycle ? `${formatNumber(selectedMotorcycle.mileage)} KM · ${selectedMotorcycle.year}` : t("ai.generalModeBody")}
          </Text>
        </View>

        <SmartScannerConsentControl
          consent={scannerConsentAccountId === userId ? scannerConsent : null}
          expanded={scannerConsentExpanded}
          busy={scannerConsentBusy}
          loading={scannerConsentLoading}
          savingLabel={t("ai.scannerSaving")}
          reviewLabel={t("ai.scannerReviewRequired")}
          disclosureTranslation={t("ai.scannerDisclosure")}
          statusUnavailable={scannerConsentUnavailable}
          rtl={rtl}
          title={t("ai.scannerTitle")}
          statusLabel={t("ai.scannerChecking")}
          absentLabel={t("ai.scannerNotDecided")}
          grantedLabel={t("ai.scannerGranted")}
          deniedLabel={t("ai.scannerDenied")}
          withdrawnLabel={t("ai.scannerWithdrawn")}
          inspectLabel={t("ai.scannerInspect")}
          scanLabel={t("ai.scannerEntry")}
          grantLabel={t("ai.scannerGrant")}
          refuseLabel={t("ai.scannerRefuse")}
          withdrawLabel={t("ai.scannerWithdraw")}
          dismissLabel={t("ai.scannerDismiss")}
          retryLabel={t("ai.scannerInspect")}
          unavailableLabel={t("ai.scannerStatusUnavailable")}
          manualEntryLabel={t("ai.scannerManualOption")}
          onInspect={() => void inspectScannerConsent()}
          onScan={() => void startReceiptScanner()}
          onDecision={(state) => void decideScannerConsent(state)}
          onDismiss={() => setScannerConsentExpanded(false)}
        />

        {!!textCost && <Text style={[styles.costHint, { color: colors.mutedForeground, textAlign: rtl ? "right" : "left" }]}>{t("ai.textCost", { count: textCost })}</Text>}
        {credits?.remaining === 0 && !!resetLabel && (
          <View style={[styles.renewal, { borderColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.renewalText, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>{t("ai.renewalBody", { date: resetLabel })}</Text>
          </View>
        )}
        {dangerousPrompt && (
          <View testID="ai-safety-notice" style={[styles.safety, { borderColor: colors.destructive, backgroundColor: colors.card }]}>
            <Feather name="alert-triangle" size={16} color={colors.destructive} />
            <Text style={[styles.safetyText, { color: colors.destructive, textAlign: rtl ? "right" : "left" }]}>{t("ai.dangerousState")}</Text>
          </View>
        )}

        {showHistory && (
          <View style={[styles.history, { borderColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.historyTitle, { color: colors.foreground }]}>{t("ai.history")}</Text>
            {historyLoading ? <ActivityIndicator size="small" color={colors.primary} /> :
              conversationHistory.length ? conversationHistory.map((item) => (
                <Pressable key={item.id} onPress={async () => {
                  try {
                    const requestedContext = contextId;
                    const loaded = await listAiMessages(item.id);
                    if (activeBikeRef.current !== requestedContext) return;
                    setConversationId(item.id);
                    const stored = parseConversationIds(await AsyncStorage.getItem(conversationStorageKey));
                    stored[contextId] = item.id;
                    await AsyncStorage.setItem(conversationStorageKey, JSON.stringify(stored));
                    setMessages(loaded);
                    setShowHistory(false);
                  } catch (loadError) { setError(errorMessage(loadError, t("ai.unavailable"))); }
                }} style={styles.historyRow}>
                  <Text style={[styles.historyBody, { color: colors.foreground }]} numberOfLines={1}>
                    {item.title || (item.motorcycleId ? t("ai.historyCurrent") : t("ai.generalMode"))}
                  </Text>
                  <Text style={[styles.historyMeta, { color: colors.mutedForeground }]} numberOfLines={1}>
                    {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString(locale) : ""}
                  </Text>
                </Pressable>
              )) : <Text style={[styles.historyBody, { color: colors.mutedForeground }]}>{t("ai.historyEmpty")}</Text>}
          </View>
        )}
        {receiptProposal && receiptProposal.motorcycleId === selectedMotorcycle?.id && (
          <View testID="ai-receipt-proposal" style={[styles.proposal, { borderColor: colors.primary, backgroundColor: colors.card }]}>
            <Text style={[styles.proposalTitle, { color: colors.foreground }]}>{t("ai.receiptProposal")}</Text>
            <Text style={[styles.proposalBody, { color: colors.mutedForeground }]}>
              {receiptProposal.ocrData.issuer} · {receiptProposal.ocrData.work}
            </Text>
            <Text style={[styles.proposalBody, { color: colors.mutedForeground }]}>
              {receiptProposal.ocrData.completedMileage} KM · {receiptProposal.ocrData.total} {receiptProposal.ocrData.currency} · 5 {t("ai.credits")}
            </Text>
            <View style={styles.proposalActions}>
              <Pressable testID="ai-receipt-commit" disabled={proposalBusy} onPress={() => void finishReceiptProposal("commit")} style={[styles.proposalButton, { backgroundColor: colors.primary }]}>
                <Text style={{ color: colors.primaryForeground, fontWeight: "700" }}>{t("ai.saveToDb")}</Text>
              </Pressable>
              <Pressable testID="ai-receipt-cancel" disabled={proposalBusy} onPress={() => void finishReceiptProposal("cancel")} style={[styles.proposalButton, { borderColor: colors.border, borderWidth: 1 }]}>
                <Text style={{ color: colors.foreground, fontWeight: "700" }}>{t("ai.cancelProposal")}</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* merged scrollview content */}
          {!messages.length && (
            <>
              <Text style={[styles.sectionTitle, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>{t("ai.ask")}</Text>
              <View style={styles.promptList}>

              {showLocationChooser && (
                <View style={[styles.locationChooser, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.locationTitle, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>{t("ai.locationRequired")}</Text>
                  <View style={[styles.locationInputRow, { flexDirection: rtl ? "row-reverse" : "row" }]}>
                    <TextInput
                      value={locationInput}
                      onChangeText={setLocationInput}
                      placeholder={t("ai.locationPlaceholder")}
                      placeholderTextColor={colors.mutedForeground}
                      style={[styles.locationInput, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? "right" : "left" }]}
                    />
                    <Pressable
                       onPress={() => { if (locationInput.trim()) submitLocation({ label: locationInput.trim() }); }}
                      style={[styles.locationButton, { backgroundColor: colors.primary, opacity: locationInput.trim() ? 1 : 0.5 }]}
                      disabled={!locationInput.trim()}
                      accessibilityRole="button"
                    >
                      <Feather name="check" size={18} color={colors.primaryForeground} />
                    </Pressable>
                  </View>
                  <Pressable onPress={useCurrentLocation} disabled={locationLoading} style={[styles.currentLocationBtn, { flexDirection: rtl ? "row-reverse" : "row" }]} accessibilityRole="button">
                    {locationLoading ? <ActivityIndicator size="small" color={colors.primary} /> : <Feather name="map-pin" size={14} color={colors.primary} />}
                    <Text style={{ color: colors.primary, fontWeight: "600", fontSize: 13 }}>{t("ai.currentLocation")}</Text>
                  </Pressable>
                </View>
              )}

                {prompts.map((prompt) => (
                  <Pressable
                    key={prompt.key}
                    testID={`ai-prompt-${prompt.key}`}
                    onPress={() => handlePromptTap(prompt.key, prompt.text)}
                    disabled={!canCompose} accessibilityRole="button" accessibilityState={{ disabled: !canCompose }}
                    style={[styles.prompt, { backgroundColor: colors.secondary, flexDirection: rtl ? "row-reverse" : "row", opacity: canCompose ? 1 : 0.55 }]}
                  >
                    <Text style={[styles.promptText, { color: colors.secondaryForeground, textAlign: rtl ? "right" : "left" }]}>{prompt.text}</Text>
                    <Feather name="arrow-up-right" size={16} color={colors.primary} />
                  </Pressable>
                ))}
              </View>
            </>
          )}
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.bubble,
                message.role === "user"
                  ? { alignSelf: rtl ? "flex-start" : "flex-end", backgroundColor: colors.primary }
                  : { alignSelf: rtl ? "flex-end" : "flex-start", backgroundColor: colors.secondary },
              ]}
            >
              {!!message.attachmentUri && (
                <Image
                  source={{ uri: message.attachmentUri }}
                  accessibilityLabel={t("ai.imageAttachment")}
                  resizeMode="cover"
                  style={styles.messageImage}
                />
              )}
              {!!message.content && (
                <Text style={[styles.messageText, { color: message.role === "user" ? colors.primaryForeground : colors.secondaryForeground, textAlign: rtl ? "right" : "left" }]}>{message.content}</Text>
              )}
              {message.role === "assistant" && (
                <>
                  <Text style={[styles.confidence, { color: colors.mutedForeground }]}>{t("ai.confidence")}: {confidenceLabel(message.confidence)}</Text>
                  {!!message.knowledgeStatus && <Text style={[styles.confidence, { color: colors.mutedForeground }]}>{t("ai.knowledgeStatus")}: {statusLabel(message.knowledgeStatus)}</Text>}
                  {message.knowledgeStatus === "INSUFFICIENT_EVIDENCE" && <Text style={[styles.notice, { color: colors.destructive }]}>{t("ai.insufficient")}</Text>}
                  {!!message.conflicts?.length && <Text style={[styles.notice, { color: colors.destructive }]}>{t("ai.conflicts", { count: message.conflicts.length })}</Text>}
                  {!!message.evidence?.length && (
                    <View style={styles.sources}>
                      <Text style={[styles.sourcesTitle, { color: colors.mutedForeground }]}>{t("ai.sources")}</Text>
                      {message.evidence.map((source, index) => (
                        <Text key={`${source.evidenceRef}-${index}`} style={[styles.source, { color: colors.primary }]}>{evidenceDetails(source)}</Text>
                      ))}
                    </View>
                  )}
                </>
              )}
            </View>
          ))}
          {loading && <View style={[styles.loading, { backgroundColor: colors.secondary }]}><ActivityIndicator size="small" color={colors.primary} /><Text style={[styles.loadingText, { color: colors.mutedForeground }]}>{t("ai.loading")}</Text></View>}
          {error && (
            <View testID="ai-error" style={[styles.error, { borderColor: colors.destructive }]}>
              <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
              {!!lastPrompt && <Pressable testID="ai-retry" onPress={() => void send(lastPrompt, lastRequestId ?? undefined, lastLocationContext)}><Text style={[styles.retry, { color: colors.primary }]}>{t("error.retry")}</Text></Pressable>}
            </View>
          )}
        </ScrollView>
        <Modal visible={showCreditUpsell} transparent animationType="slide" onRequestClose={() => setShowCreditUpsell(false)}>
          <View style={styles.modalBackdrop}>
            <View accessibilityViewIsModal style={[styles.upsellCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.upsellTitle, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>{t("ai.creditsUpsellTitle")}</Text>
              <Text style={[styles.upsellBody, { color: colors.mutedForeground, textAlign: rtl ? "right" : "left" }]}>{t("ai.creditsUpsellBody")}</Text>
              <Pressable accessibilityRole="button" testID="ai-upgrade-plus" onPress={() => { setShowCreditUpsell(false); router.push("/monetization"); }} style={[styles.upsellAction, { backgroundColor: colors.primary }]}>
                <Text style={{ color: colors.primaryForeground, fontWeight: "700", textAlign: "center" }}>{t("ai.creditsUpsellAction")}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" testID="ai-credit-cancel" onPress={() => setShowCreditUpsell(false)} style={styles.upsellCancel}>
                <Text style={{ color: colors.mutedForeground, fontWeight: "600", textAlign: "center" }}>{t("ai.cancel")}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
        <View
          style={[
            styles.dockedFooterContainer,
            { backgroundColor: colors.background, paddingBottom: composerBottomPadding },
          ]}
        >
          <View style={[styles.creditBadgeRow, { flexDirection: rtl ? "row-reverse" : "row" }]}>
            <Pressable
              testID="ai-credit-badge"
              accessibilityRole="button"
              accessibilityLabel={creditBadgeLabel}
              accessibilityHint={t("ai.creditBadgeHint")}
              onPress={() => router.push("/monetization")}
              style={({ pressed }) => [
                styles.creditBadge,
                {
                  borderColor: "rgba(211,174,91,0.34)",
                  backgroundColor: "rgba(176,138,63,0.14)",
                  flexDirection: rtl ? "row-reverse" : "row",
                  opacity: pressed ? 0.76 : 1,
                },
              ]}
            >
              <View style={[styles.creditBadgeIcon, { backgroundColor: "rgba(211,174,91,0.18)" }]}>
                <Feather name="zap" size={12} color={colors.primary} />
              </View>
              <Text style={[styles.creditBadgeLabel, { color: colors.mutedForeground }]}>AI</Text>
              <Text testID="ai-credit-balance" style={[styles.creditBadgeValue, { color: colors.foreground }]}>
                {creditRemaining} / {creditCapacity}
              </Text>
              <Feather name={rtl ? "chevron-left" : "chevron-right"} size={13} color={colors.primary} />
            </Pressable>
          </View>
          {!isSignedIn && <Pressable accessibilityRole="button" onPress={() => requireCapability('canUseAI')}><Text style={[styles.signInNote, { color: colors.primary }]}>{t("ai.signIn")}</Text></Pressable>}
          {selectedLocation && (
            <View style={[styles.locationChip, { backgroundColor: colors.secondary, flexDirection: rtl ? "row-reverse" : "row" }]}>
              <Feather name="map-pin" size={12} color={colors.secondaryForeground} />
               <Text style={{ color: colors.secondaryForeground, fontSize: 12, flex: 1 }}>{t("ai.locationContext")}: {selectedLocation.label}</Text>
              <Pressable onPress={() => setSelectedLocation(null)} hitSlop={8} accessibilityRole="button">
                <Feather name="x" size={14} color={colors.secondaryForeground} />
              </Pressable>
            </View>
          )}
        {pendingAsset && (
          <View style={[styles.attachment, { borderColor: colors.border, backgroundColor: colors.card, flexDirection: rtl ? "row-reverse" : "row" }]}>
            <Feather name="image" size={16} color={colors.primary} />
            <Text numberOfLines={1} style={[styles.attachmentText, { color: colors.foreground }]}>{pendingAsset.name}</Text>
            <Pressable onPress={() => setPendingAsset(null)} hitSlop={8}><Feather name="x" size={16} color={colors.mutedForeground} /></Pressable>
          </View>
        )}
        {voiceState === "recording" && (
          <View
            testID="ai-waveform"
            accessibilityRole="progressbar"
            accessibilityLabel={t("ai.voiceWaveform")}
            accessibilityValue={{ min: 0, max: 1, now: waveformLevel }}
            style={[styles.waveform, { borderColor: colors.border, backgroundColor: colors.secondary }]}
          >
            <View style={[styles.waveformBars, { flexDirection: rtl ? "row-reverse" : "row" }]}>
              {waveformBars.map((height, index) => (
                <View
                  key={`waveform-bar-${index}`}
                  style={[styles.waveformBar, { height, backgroundColor: colors.destructive }]}
                />
              ))}
            </View>
            <Text style={[styles.waveformText, { color: colors.mutedForeground, textAlign: rtl ? "right" : "left" }]}>
              {t("ai.voiceStop")} · {Math.floor(voiceDurationSeconds / 60)}:{String(voiceDurationSeconds % 60).padStart(2, "0")}
            </Text>
          </View>
        )}
        <View style={[styles.composer, { borderColor: colors.border, backgroundColor: colors.card, flexDirection: rtl ? "row-reverse" : "row" }]}>
          <View style={[styles.composerTools, { flexDirection: rtl ? "row-reverse" : "row" }]}>
            {!!selectedMotorcycle && capabilities?.image?.available === true && (
              <Pressable testID="ai-image" accessibilityRole="button" accessibilityLabel={t("ai.imageQuestion")} onPress={() => void chooseImage()} disabled={!canCompose || assetLoading} hitSlop={8}>
                <Feather name="image" size={18} color={colors.primary} />
              </Pressable>
            )}
            {!!selectedMotorcycle && capabilities?.voice?.available === true && (
              <Pressable
                testID="ai-microphone"
                accessibilityRole="button"
                accessibilityLabel={voiceState === "recording" ? t("ai.voiceStop") : t("ai.voiceStart")}
                accessibilityHint={t("ai.voiceHint")}
                onPress={() => void toggleVoice()}
                disabled={voiceButtonDisabled}
                accessibilityState={{
                  disabled: voiceButtonDisabled,
                  busy: voiceState === "transcribing",
                }}
                hitSlop={10}
                pressRetentionOffset={12}
                style={({ pressed }) => [
                  styles.voiceButton,
                  { opacity: voiceButtonDisabled ? 0.45 : pressed ? 0.55 : 1 },
                ]}
              >
                {voiceState === "transcribing"
                  ? <ActivityIndicator size="small" color={colors.primary} />
                  : <Feather name={voiceState === "recording" ? "square" : "mic"} size={18} color={voiceState === "recording" ? colors.destructive : colors.primary} />}
              </Pressable>
            )}
          </View>
          <TextInput
            testID="ai-input" accessibilityRole="search" accessibilityLabel={t("ai.placeholder")}
            value={draft}
            onChangeText={(value) => {
              setDraft(value);
              if (value) setLastRequestId(null);
            }}
            editable={canCompose}
            placeholder={t("ai.placeholder")}
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}
            multiline
          />
          <Pressable testID="ai-send" accessibilityRole="button" accessibilityLabel={t("ai.ask")} onPress={() => void send()} disabled={(!draft.trim() && !pendingAsset) || !canCompose} style={[styles.send, { backgroundColor: colors.primary, opacity: (!draft.trim() && !pendingAsset) || !canCompose ? 0.5 : 1 }]}><Feather name="send" size={17} color={colors.primaryForeground} /></Pressable>
        </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dockedFooterContainer: { flexShrink: 0, paddingTop: 10, paddingHorizontal: 20 },
  messageListContent: { gap: 10, paddingBottom: 12 },
  messageImage: { width: 220, height: 150, borderRadius: 12, marginBottom: 8 },
  locationChooser: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12, gap: 12 },
  locationTitle: { fontFamily: "Inter_700Bold", fontSize: 14 },
  locationInputRow: { gap: 8, alignItems: "center" },
  locationInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44, fontFamily: "Inter_400Regular", fontSize: 14 },
  locationButton: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  currentLocationBtn: { alignItems: "center", gap: 8, alignSelf: "flex-start", paddingVertical: 4 },
  locationChip: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 8, alignItems: "center", gap: 8 },
  screen: { flex: 1, paddingBottom: 0 },
  flex: { flex: 1 },
  header: { alignItems: "center", gap: 12 },
  aiMark: { width: 44, height: 44, borderRadius: 15, justifyContent: "center", alignItems: "center" },
  kicker: { fontFamily: "Inter_700Bold", fontSize: 10, letterSpacing: 1.6 },
  title: { fontFamily: "Inter_700Bold", fontSize: 25, letterSpacing: -0.7, marginTop: 4 },
  contextCard: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 5, marginTop: 16 },
  contextTop: { justifyContent: "space-between", alignItems: "center" },
  contextLabel: { fontFamily: "Inter_700Bold", fontSize: 10, letterSpacing: 1.3 },
  locked: { fontFamily: "Inter_600SemiBold", fontSize: 10 },
  contextBike: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
  contextMeta: { fontFamily: "Inter_400Regular", fontSize: 12 },
  creditBadgeRow: { alignItems: "center", justifyContent: "flex-end", marginBottom: 7 },
  creditBadge: { minHeight: 34, borderRadius: 17, borderWidth: 1, paddingStart: 7, paddingEnd: 9, alignItems: "center", gap: 6 },
  creditBadgeIcon: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  creditBadgeLabel: { fontFamily: "Inter_700Bold", fontSize: 9, letterSpacing: 1.1 },
  creditBadgeValue: { fontFamily: "Inter_700Bold", fontSize: 12, letterSpacing: 0.2 },
  costHint: { fontFamily: "Inter_400Regular", fontSize: 10, marginTop: 5 },
  renewal: { borderWidth: 1, borderRadius: 12, padding: 9, marginTop: 7 },
  renewalText: { fontFamily: "Inter_500Medium", fontSize: 11, lineHeight: 16 },
  safety: { borderWidth: 1, borderRadius: 12, padding: 10, marginTop: 8, flexDirection: "row", alignItems: "center", gap: 8 },
  safetyText: { fontFamily: "Inter_600SemiBold", fontSize: 11, flex: 1, lineHeight: 16 },
  history: { borderWidth: 1, borderRadius: 14, padding: 11, marginTop: 9, gap: 3 },
  historyTitle: { fontFamily: "Inter_700Bold", fontSize: 12 },
  historyBody: { fontFamily: "Inter_400Regular", fontSize: 12 },
  historyMeta: { fontFamily: "Inter_400Regular", fontSize: 10, marginTop: 3 },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  upsellCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 22, gap: 12 },
  upsellTitle: { fontFamily: "Inter_700Bold", fontSize: 21 },
  upsellBody: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21 },
  upsellAction: { minHeight: 48, borderRadius: 13, justifyContent: "center", paddingHorizontal: 14 },
  upsellCancel: { minHeight: 42, justifyContent: "center" },
  historyRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: "rgba(120,120,120,0.12)" },
  chat: { flex: 1, marginTop: 14 },
  chatContent: { gap: 10, paddingBottom: 12 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 18, marginBottom: 9 },
  promptList: { gap: 9 },
  prompt: { minHeight: 52, borderRadius: 15, paddingHorizontal: 15, alignItems: "center", justifyContent: "space-between" },
  promptText: { fontFamily: "Inter_500Medium", fontSize: 13, flex: 1 },
  proposal: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 8, marginBottom: 10 },
  proposalTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  proposalBody: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 },
  proposalActions: { flexDirection: "row", gap: 8, marginTop: 4 },
  proposalButton: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  bubble: { maxWidth: "90%", borderRadius: 16, padding: 12, gap: 5 },
  messageText: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  confidence: { fontFamily: "Inter_700Bold", fontSize: 10, marginTop: 2 },
  notice: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  sources: { borderTopWidth: 1, borderTopColor: "rgba(120,120,120,0.2)", paddingTop: 5, marginTop: 3, gap: 3 },
  sourcesTitle: { fontFamily: "Inter_700Bold", fontSize: 10 },
  source: { fontFamily: "Inter_500Medium", fontSize: 11 },
  loading: { alignSelf: "flex-start", borderRadius: 14, padding: 11, flexDirection: "row", gap: 8, alignItems: "center" },
  loadingText: { fontFamily: "Inter_400Regular", fontSize: 12 },
  error: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 6 },
  errorText: { fontFamily: "Inter_400Regular", fontSize: 12 },
  retry: { fontFamily: "Inter_700Bold", fontSize: 12 },
  signInNote: { fontFamily: "Inter_400Regular", fontSize: 12, marginBottom: 8 },
  attachment: { borderWidth: 1, borderRadius: 12, padding: 8, marginBottom: 7, alignItems: "center", gap: 8 },
  attachmentText: { fontFamily: "Inter_500Medium", fontSize: 12, flex: 1 },
  composer: { borderWidth: 1, borderRadius: 18, padding: 7, alignItems: "flex-end", gap: 7 },
  waveform: { borderWidth: 1, borderRadius: 14, minHeight: 48, paddingHorizontal: 12, paddingVertical: 7, marginBottom: 7, flexDirection: "row", alignItems: "center", gap: 10 },
  waveformBars: { flex: 1, height: 32, alignItems: "center", justifyContent: "center", gap: 3 },
  waveformBar: { width: 3, minHeight: 4, borderRadius: 3 },
  waveformText: { fontFamily: "Inter_600SemiBold", fontSize: 10, minWidth: 44 },
  composerTools: { alignItems: "center", gap: 9, paddingHorizontal: 3, paddingBottom: 5 },
  voiceButton: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", zIndex: 2 },
  input: { fontFamily: "Inter_400Regular", fontSize: 14, flex: 1, minHeight: 38, maxHeight: 105, paddingHorizontal: 5, paddingVertical: 7 },
  send: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center" },
});