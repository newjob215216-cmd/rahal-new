import { useSSO } from '@clerk/expo';
import { Platform } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import { APP_SCHEME } from '../lib/runtimeConfig';
import { NATIVE_SSO_CALLBACK_PATH, resolveOAuthCallback } from '../lib/oauthCallback';
import { oauthBrowserOrigin } from '../lib/oauthBrowserOrigin';
import { completeGoogleSSO, markGoogleSessionForBootstrap, recordAuthDiagnostic } from '../lib/authDiagnostics';

/** Web and iOS retain their existing browser Google flow; Android resolves .android.ts. */
export function useGoogleAuthentication() {
  const { startSSOFlow } = useSSO();
  return async () => {
    recordAuthDiagnostic('GOOGLE_TAPPED');
    let redirectReady = false;
    try {
      recordAuthDiagnostic('GOOGLE_SSO_REQUESTED');
      const redirectUrl = resolveOAuthCallback({
        platform: Platform.OS === 'web' ? 'web' : 'native',
        browserOrigin: oauthBrowserOrigin(Platform.OS === 'web' ? 'web' : 'native',
          () => typeof window !== 'undefined' ? window.location?.origin ?? null : null),
        configuredWebOrigin: process.env.EXPO_PUBLIC_WEB_ORIGIN,
        nativeRedirectUri: Platform.OS === 'web' ? undefined
          : AuthSession.makeRedirectUri({ scheme: APP_SCHEME, path: NATIVE_SSO_CALLBACK_PATH }),
      });
      redirectReady = true;
      recordAuthDiagnostic('SSO_STARTED');
      recordAuthDiagnostic('GOOGLE_FLOW_STARTED');
      const flow = await startSSOFlow({ strategy: 'oauth_google', redirectUrl });
      const outcome = recordAuthDiagnostic(await completeGoogleSSO(flow, recordAuthDiagnostic));
      if (outcome !== 'GOOGLE_SESSION_ACTIVATED') throw new Error('Google session incomplete');
      if (flow.createdSessionId) markGoogleSessionForBootstrap(flow.createdSessionId);
    } catch {
      recordAuthDiagnostic('GOOGLE_FLOW_FAILED');
      recordAuthDiagnostic(redirectReady ? 'GOOGLE_SSO_FLOW_STAGE_UNKNOWN' : 'GOOGLE_REDIRECT_CONFIG_FAILED');
      throw new Error('Google sign-in failed');
    }
  };
}