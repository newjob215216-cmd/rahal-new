import { completeGoogleSSO, markGoogleSessionForBootstrap, recordAuthDiagnostic } from './authDiagnostics.ts';

type HostedGoogleResult = Parameters<typeof completeGoogleSSO>[0];

/** Clerk owns the hosted callback; only the returned result is observable. */
export async function authenticateManagedDevelopmentGoogle(
  startHostedFlow: () => Promise<HostedGoogleResult>,
): Promise<void> {
  recordAuthDiagnostic('GOOGLE_TAPPED');
  recordAuthDiagnostic('GOOGLE_SSO_REQUESTED');
  try {
    const flow = await startHostedFlow();
    const outcome = recordAuthDiagnostic(await completeGoogleSSO(flow, recordAuthDiagnostic));
    if (outcome !== 'GOOGLE_SESSION_ACTIVATED' || !flow.createdSessionId) {
      throw new Error('Google session incomplete');
    }
    markGoogleSessionForBootstrap(flow.createdSessionId);
  } catch {
    recordAuthDiagnostic('GOOGLE_FLOW_FAILED');
    throw new Error('Managed Google sign-in failed');
  }
}