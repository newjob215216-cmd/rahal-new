import { markGoogleSessionForBootstrap, recordAuthDiagnostic } from './authDiagnostics.ts';

export const GOOGLE_NATIVE_ERROR = 'تعذر تسجيل الدخول باستخدام Google. تأكد من إعداد Google وحاول مرة أخرى.';

type NativeResult = {
  createdSessionId?: string | null;
  setActive?: ((input: { session: string }) => Promise<unknown>) | null;
};

/** Only observable SDK boundaries: no claims about account picker or token exchange. */
export async function authenticateNativeGoogle(
  configured: boolean,
  startGoogleAuthenticationFlow: () => Promise<NativeResult>,
): Promise<void> {
  recordAuthDiagnostic('GOOGLE_TAPPED');
  if (!configured) {
    recordAuthDiagnostic('GOOGLE_NATIVE_CONFIGURATION_MISSING');
    throw new Error(GOOGLE_NATIVE_ERROR);
  }
  recordAuthDiagnostic('GOOGLE_NATIVE_REQUESTED');
  let flow: NativeResult;
  try {
    flow = await startGoogleAuthenticationFlow();
  } catch {
    recordAuthDiagnostic('GOOGLE_NATIVE_FLOW_STAGE_UNKNOWN');
    throw new Error(GOOGLE_NATIVE_ERROR);
  }
  recordAuthDiagnostic('GOOGLE_NATIVE_RETURNED');
  if (!flow.createdSessionId || !flow.setActive) {
    recordAuthDiagnostic('GOOGLE_NATIVE_NO_SESSION');
    throw new Error(GOOGLE_NATIVE_ERROR);
  }
  recordAuthDiagnostic('GOOGLE_SESSION_CREATED');
  try {
    await flow.setActive({ session: flow.createdSessionId });
  } catch {
    recordAuthDiagnostic('GOOGLE_SESSION_ACTIVATION_FAILED');
    throw new Error(GOOGLE_NATIVE_ERROR);
  }
  recordAuthDiagnostic('GOOGLE_SESSION_ACTIVATED');
  markGoogleSessionForBootstrap(flow.createdSessionId);
}