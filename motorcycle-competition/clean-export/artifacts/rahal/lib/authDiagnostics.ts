/** Fixed, data-free event names. Never send errors, callback URLs, or credentials here. */
export type AuthDiagnosticCode =
  | 'GOOGLE_NATIVE_CONFIGURATION_MISSING'
  | 'GOOGLE_NATIVE_REQUESTED'
  | 'GOOGLE_NATIVE_RETURNED'
  | 'GOOGLE_NATIVE_FLOW_STAGE_UNKNOWN'
  | 'GOOGLE_NATIVE_NO_SESSION'
  | 'GOOGLE_FLOW_STARTED'
  | 'GOOGLE_PROVIDER_OPENED'
  | 'GOOGLE_CALLBACK_RECEIVED'
  | 'GOOGLE_SESSION_CREATED'
  | 'GOOGLE_ACCOUNT_BOOTSTRAPPED'
  | 'GOOGLE_FLOW_FAILED'
  | 'GOOGLE_TAPPED'
  | 'SSO_STARTED'
  | 'BROWSER_RESULT'
  | 'CALLBACK_RECEIVED'
  | 'SESSION_CREATED'
  | 'SESSION_ACTIVATED'
  | 'ACCOUNT_BOOTSTRAPPED'
  | 'GOOGLE_SSO_REQUESTED'
  | 'GOOGLE_REDIRECT_CONFIG_FAILED'
  | 'GOOGLE_PROVIDER_NOT_OPENED'
  | 'GOOGLE_PROVIDER_NO_CALLBACK'
  | 'GOOGLE_CALLBACK_NO_SESSION'
  | 'GOOGLE_SSO_FLOW_STAGE_UNKNOWN'
  | 'GOOGLE_SESSION_ACTIVATION_FAILED'
  | 'GOOGLE_SESSION_ACTIVATED'
  | 'EMAIL_CODE_SENT'
  | 'EMAIL_CODE_SEND_FAILED'
  | 'EMAIL_SIGNIN_CREATION_FAILED'
  | 'EMAIL_SIGNUP_CREATION_FAILED'
  | 'EMAIL_CODE_RESENT'
  | 'EMAIL_CODE_RESEND_FAILED'
  | 'EMAIL_CODE_INVALID'
  | 'EMAIL_CODE_EXPIRED'
  | 'EMAIL_CODE_VERIFICATION_FAILED'
  | 'EMAIL_CODE_VERIFIED'
  | 'EMAIL_SESSION_ACTIVATION_FAILED'
  | 'EMAIL_SESSION_ACTIVATED'
  | 'AUTH_TRANSPORT_FAILED'
  | 'ACCOUNT_BOOTSTRAP_STARTED'
  | 'ACCOUNT_BOOTSTRAP_FAILED'
  | 'ACCOUNT_BOOTSTRAP_UNAUTHORIZED'
  | 'ACCOUNT_BOOTSTRAP_READY';

export function recordAuthDiagnostic(code: AuthDiagnosticCode): AuthDiagnosticCode {
  // A literal code is the entire log payload: no provider exception, session,
  // email, callback URL, verification code, or bearer is ever included.
  console.info(`[RAHAL_AUTH:${code}]`);
  return code;
}

export function emailCodeFailure(error: unknown): 'EMAIL_CODE_INVALID' | 'EMAIL_CODE_EXPIRED' | 'EMAIL_CODE_VERIFICATION_FAILED' {
  if (!error || typeof error !== 'object') return 'EMAIL_CODE_VERIFICATION_FAILED';
  const nested = (error as { errors?: unknown[] }).errors;
  const codes = [error, ...(Array.isArray(nested) ? nested : [])]
    .map((entry) => entry && typeof entry === 'object' ? (entry as { code?: unknown }).code : null)
    .filter((code): code is string => typeof code === 'string');
  if (codes.some((code) => /expired/i.test(code))) return 'EMAIL_CODE_EXPIRED';
  if (codes.some((code) => /invalid|incorrect|verification_failed|code_mismatch/i.test(code))) return 'EMAIL_CODE_INVALID';
  return 'EMAIL_CODE_VERIFICATION_FAILED';
}

export function googleBrowserOutcome(
  result: { type: string } | null | undefined,
): 'GOOGLE_PROVIDER_NOT_OPENED' | 'GOOGLE_PROVIDER_NO_CALLBACK' | null {
  if (!result) return 'GOOGLE_PROVIDER_NOT_OPENED';
  return result.type === 'success' ? null : 'GOOGLE_PROVIDER_NO_CALLBACK';
}

const GOOGLE_BOOTSTRAP_MARKER_TTL_MS = 2 * 60 * 1000;
const GOOGLE_BOOTSTRAP_MARKER_LIMIT = 32;
const googleBootstrapMarkers = new Map<string, number>();

export function markGoogleSessionForBootstrap(sessionId: string): void {
  const now = Date.now();
  for (const [markedSessionId, expiresAt] of googleBootstrapMarkers) {
    if (expiresAt <= now) googleBootstrapMarkers.delete(markedSessionId);
  }
  if (!sessionId) return;
  googleBootstrapMarkers.delete(sessionId);
  while (googleBootstrapMarkers.size >= GOOGLE_BOOTSTRAP_MARKER_LIMIT) {
    const oldestSessionId = googleBootstrapMarkers.keys().next().value;
    if (oldestSessionId === undefined) break;
    googleBootstrapMarkers.delete(oldestSessionId);
  }
  googleBootstrapMarkers.set(sessionId, now + GOOGLE_BOOTSTRAP_MARKER_TTL_MS);
}

export function consumeGoogleBootstrapForSession(sessionId: string | null): boolean {
  const now = Date.now();
  for (const [markedSessionId, expiresAt] of googleBootstrapMarkers) {
    if (expiresAt <= now) googleBootstrapMarkers.delete(markedSessionId);
  }
  if (!sessionId) return false;
  const expiresAt = googleBootstrapMarkers.get(sessionId);
  if (expiresAt === undefined) return false;
  googleBootstrapMarkers.delete(sessionId);
  return expiresAt > now;
}

export async function completeGoogleSSO(result: {
  authSessionResult?: { type: string } | null;
  createdSessionId?: string | null;
  setActive?: ((input: { session: string }) => Promise<unknown>) | null;
}, onStage?: (code: AuthDiagnosticCode) => void): Promise<AuthDiagnosticCode> {
  if (result.authSessionResult) {
    onStage?.('BROWSER_RESULT');
    onStage?.('GOOGLE_PROVIDER_OPENED');
  }
  const browserFailure = googleBrowserOutcome(result.authSessionResult);
  if (browserFailure) return browserFailure;
  onStage?.('CALLBACK_RECEIVED');
  onStage?.('GOOGLE_CALLBACK_RECEIVED');
  if (result.createdSessionId) {
    onStage?.('SESSION_CREATED');
    onStage?.('GOOGLE_SESSION_CREATED');
  }
  if (!result.createdSessionId || !result.setActive) return 'GOOGLE_CALLBACK_NO_SESSION';
  try {
    await result.setActive({ session: result.createdSessionId });
    onStage?.('SESSION_ACTIVATED');
    return 'GOOGLE_SESSION_ACTIVATED';
  } catch {
    return 'GOOGLE_SESSION_ACTIVATION_FAILED';
  }
}