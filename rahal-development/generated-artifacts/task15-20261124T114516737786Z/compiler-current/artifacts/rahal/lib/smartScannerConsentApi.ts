import { customFetch } from "@workspace/api-client-react";
import {
  SMART_SCANNER_CONSENT_VERSION,
  type SmartScannerConsent,
  type SmartScannerDecision,
} from "./smartScannerConsentPolicy";

const CONSENT_URL = "/api/account/consents/smart-scanner";

export function getSmartScannerConsent() {
  return customFetch<SmartScannerConsent>(CONSENT_URL, { method: "GET", responseType: "json" });
}

export function decideSmartScannerConsent(state: SmartScannerDecision) {
  return customFetch<SmartScannerConsent>(CONSENT_URL, {
    method: "PUT",
    responseType: "json",
    body: JSON.stringify({ state, version: SMART_SCANNER_CONSENT_VERSION }),
  });
}
