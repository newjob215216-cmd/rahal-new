export const SMART_SCANNER_CONSENT_VERSION = "2026-10-25.1";

export type SmartScannerConsentState = "ABSENT" | "GRANTED" | "DENIED" | "WITHDRAWN";
export type SmartScannerDecision = Exclude<SmartScannerConsentState, "ABSENT">;

export type SmartScannerConsent = {
  purpose: "smart_scanner_external_ai_processing";
  requiredVersion: string;
  disclosure: string;
  state: SmartScannerConsentState;
  version: string | null;
  decidedAt: string | null;
  allowed: boolean;
};

const RECEIPT_CONTEXT = /(?:receipt|invoice|service\s+(?:receipt|document)|workshop\s+bill|maintenance\s+bill|فاتورة|إيصال|ايصال|صورة\s+(?:الفاتورة|الإيصال)|مستند\s+صيانة|فاتورة\s+الصيانة|fatura|fiş|servis\s+belgesi|bakım\s+faturası)/iu;

export function isReceiptPrompt(value: string) {
  return RECEIPT_CONTEXT.test(value);
}

export function isSmartScannerAllowedForAccount(
  consent: SmartScannerConsent | null,
  consentAccountId: string | null,
  currentAccountId: string | null,
) {
  return Boolean(
    currentAccountId &&
    consentAccountId === currentAccountId &&
    consent?.purpose === "smart_scanner_external_ai_processing" &&
    consent?.state === "GRANTED" &&
    consent.allowed &&
    consent.requiredVersion === SMART_SCANNER_CONSENT_VERSION &&
    consent.version === SMART_SCANNER_CONSENT_VERSION,
  );
}

/** Fresh server admission only. Never persists, retries or queues a grant. */
export async function withFreshScannerPermission<T>(
  accountId: string | null,
  currentAccount: () => string | null,
  readConsent: () => Promise<SmartScannerConsent | null>,
  operation: () => Promise<T>,
): Promise<T> {
  const consent = await readConsent();
  if (!isSmartScannerAllowedForAccount(consent, accountId, currentAccount())) {
    throw new Error("SMART_SCANNER_CONSENT_REQUIRED");
  }
  return operation();
}

/** Closing is deliberately not a persisted refusal or grant. */
export async function scannerDisclosureAction(
  action: SmartScannerDecision | "DISMISS",
  persist: (state: SmartScannerDecision) => Promise<unknown>,
) {
  if (action !== "DISMISS") await persist(action);
}
