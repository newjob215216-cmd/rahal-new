import { SMART_SCANNER_CONSENT_VERSION, type SmartScannerConsent } from "./smartScannerConsentPolicy.ts";

// Translation is shown only alongside this exact versioned server disclosure.
// Unknown/revised server text is never silently translated as the old policy.
export const SCANNER_CANONICAL_DISCLOSURE = "Smart Scanner sends your selected receipt image and its contents through RAHAL and private storage to OpenAI to extract service details for your request. Images may contain personal information. This permission is only for receipt extraction, not model training, product improvement, analytics, or other AI features. OpenAI processing and retention are subject to its service terms; no zero-retention guarantee is made. You can refuse and enter service details manually, or withdraw here before future requests. Withdrawal cannot recall data already sent.";

export function scannerDisclosureIsCurrent(consent: SmartScannerConsent | null) {
  return Boolean(consent?.purpose === "smart_scanner_external_ai_processing" &&
    consent.requiredVersion === SMART_SCANNER_CONSENT_VERSION && consent.disclosure.trim());
}

export function scannerDisclosureTranslation(consent: SmartScannerConsent | null, translation: string) {
  return scannerDisclosureIsCurrent(consent) && consent?.disclosure === SCANNER_CANONICAL_DISCLOSURE &&
    translation !== consent.disclosure ? translation : null;
}

export function scannerConsentNeedsReview(consent: SmartScannerConsent | null) {
  return consent?.state === "GRANTED" && (!consent.allowed ||
    consent.version !== SMART_SCANNER_CONSENT_VERSION || !scannerDisclosureIsCurrent(consent));
}

export function isScannerConsentDenial(error: unknown) {
  const value = error as { message?: unknown; data?: { code?: unknown } } | null;
  return value?.data?.code === "SMART_SCANNER_CONSENT_REQUIRED" ||
    (typeof value?.message === "string" && value.message.includes("SMART_SCANNER_CONSENT_REQUIRED"));
}

/** Latest request wins presentation only; this never creates permission. */
export function createScannerConsentReadGuard() {
  let revision = 0;
  return {
    invalidate() { revision++; },
    begin() {
      const ticket = ++revision;
      return () => ticket === revision;
    },
  };
}
