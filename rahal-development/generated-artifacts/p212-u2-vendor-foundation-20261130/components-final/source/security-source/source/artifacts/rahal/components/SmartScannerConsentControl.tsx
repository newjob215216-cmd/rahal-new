import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { scannerDisclosureAction, type SmartScannerConsent } from "@/lib/smartScannerConsentPolicy";
import { scannerConsentNeedsReview, scannerDisclosureIsCurrent, scannerDisclosureTranslation } from "@/lib/smartScannerConsentPresentation";

type Props = {
  consent: SmartScannerConsent | null;
  expanded: boolean;
  busy: boolean;
  loading: boolean;
  savingLabel: string;
  reviewLabel: string;
  disclosureTranslation: string;
  statusUnavailable: boolean;
  rtl: boolean;
  title: string;
  statusLabel: string;
  absentLabel: string;
  grantedLabel: string;
  deniedLabel: string;
  withdrawnLabel: string;
  inspectLabel: string;
  scanLabel: string;
  grantLabel: string;
  refuseLabel: string;
  withdrawLabel: string;
  dismissLabel: string;
  retryLabel: string;
  unavailableLabel: string;
  manualEntryLabel: string;
  onInspect: () => void;
  onScan: () => void;
  onDecision: (state: "GRANTED" | "DENIED" | "WITHDRAWN") => void;
  onDismiss: () => void;
};

export function SmartScannerConsentControl(props: Props) {
  const colors = useColors();
  const { consent, expanded, busy, loading, rtl } = props;
  const blocked = busy || loading;
  const decisionBlocked = blocked || props.statusUnavailable || !scannerDisclosureIsCurrent(consent);
  const translation = scannerDisclosureTranslation(consent, props.disclosureTranslation);
  const status = busy ? props.savingLabel : loading
    ? props.statusLabel
    : props.statusUnavailable ? props.unavailableLabel
    : scannerConsentNeedsReview(consent) ? props.reviewLabel
    : consent?.state === "GRANTED" && consent.allowed ? props.grantedLabel
      : consent?.state === "DENIED" ? props.deniedLabel
        : consent?.state === "WITHDRAWN" ? props.withdrawnLabel
          : props.absentLabel;
  const actionStyle = {
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 11,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  };
  const actionText = { color: colors.primaryForeground, fontFamily: "Inter_600SemiBold", fontSize: 12 };
  const quietText = { color: colors.primary, fontFamily: "Inter_600SemiBold", fontSize: 12 };

  return (
    <View testID="smart-scanner-consent" style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, marginTop: 10, backgroundColor: colors.card, gap: 9 }}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
        <Feather name="file-text" size={16} color={colors.primary} />
        <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_700Bold", fontSize: 13, textAlign: rtl ? "right" : "left" }}>{props.title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={props.inspectLabel} accessibilityState={{ disabled: blocked, expanded }} onPress={props.onInspect} disabled={blocked} hitSlop={8} style={actionStyle}>
          <Text style={quietText}>{props.inspectLabel}</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text testID="smart-scanner-state" accessibilityRole="alert" accessibilityLiveRegion="polite" accessibilityState={{ busy: blocked }} style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11, flex: 1, textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" }}>{status}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={props.scanLabel} accessibilityState={{ disabled: blocked }} testID="smart-scanner-entry" onPress={props.onScan} disabled={blocked} style={[actionStyle, { backgroundColor: colors.primary, opacity: blocked ? 0.55 : 1 }]}>
          <Text style={actionText}>{props.scanLabel}</Text>
        </Pressable>
      </View>
      <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 15, textAlign: rtl ? "right" : "left" }}>{props.manualEntryLabel}</Text>
      {expanded && (
        <View accessibilityLiveRegion="polite" style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 9, gap: 9 }}>
          {translation && <Text testID="smart-scanner-disclosure-translation" selectable style={{ color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18, textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" }}>{translation}</Text>}
          {consent?.disclosure
            ? <Text testID="smart-scanner-disclosure" selectable style={{ color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18, textAlign: "left", writingDirection: "ltr" }}>{consent.disclosure}</Text>
            : <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18, textAlign: rtl ? "right" : "left" }}>{props.unavailableLabel}</Text>}
          {consent?.disclosure ? (
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 7 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={props.grantLabel} accessibilityState={{ disabled: decisionBlocked }} testID="smart-scanner-grant" onPress={() => { if (!decisionBlocked) props.onDecision("GRANTED"); }} disabled={decisionBlocked} style={[actionStyle, { backgroundColor: colors.primary, opacity: decisionBlocked ? 0.55 : 1 }]}>
                <Text style={actionText}>{props.grantLabel}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={props.refuseLabel} accessibilityState={{ disabled: decisionBlocked }} testID="smart-scanner-refuse" onPress={() => { if (!decisionBlocked) props.onDecision("DENIED"); }} disabled={decisionBlocked} style={[actionStyle, { borderWidth: 1, borderColor: colors.border }]}>
                <Text style={{ ...quietText, color: colors.foreground }}>{props.refuseLabel}</Text>
              </Pressable>
              {consent.state === "GRANTED" && (
                <Pressable accessibilityRole="button" accessibilityLabel={props.withdrawLabel} accessibilityState={{ disabled: blocked }} testID="smart-scanner-withdraw" onPress={() => { if (!blocked) props.onDecision("WITHDRAWN"); }} disabled={blocked} style={[actionStyle, { borderWidth: 1, borderColor: colors.border }]}>
                  <Text style={{ ...quietText, color: colors.foreground }}>{props.withdrawLabel}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel={props.dismissLabel} accessibilityState={{ disabled: busy }} testID="smart-scanner-dismiss" onPress={() => {
                if (busy) return;
                void scannerDisclosureAction("DISMISS", async state => props.onDecision(state));
                props.onDismiss();
              }} disabled={busy} style={[actionStyle]}>
                <Text style={quietText}>{props.dismissLabel}</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable accessibilityRole="button" testID="smart-scanner-retry" accessibilityLabel={props.retryLabel} accessibilityState={{ disabled: blocked }} onPress={props.onInspect} disabled={blocked} style={[actionStyle, { alignSelf: rtl ? "flex-end" : "flex-start" }]}>
              <Text style={quietText}>{props.retryLabel}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
