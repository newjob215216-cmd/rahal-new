import { useSSO } from '@clerk/expo';
import { useSignInWithGoogle } from '@clerk/expo/google';
import Constants from 'expo-constants';
import { authenticateNativeGoogle } from '../lib/nativeGoogleAuthentication';
import { authenticateManagedDevelopmentGoogle } from '../lib/managedDevelopmentGoogle';

export function useGoogleAuthentication() {
  const { startSSOFlow } = useSSO();
  const { startGoogleAuthenticationFlow } = useSignInWithGoogle();
  return async () => {
    // Replit-managed Development uses Clerk's hosted provider credentials.
    // Let the installed Clerk Expo hook choose its own redirect URI; never
    // construct an Android Google callback or require custom OAuth IDs here.
    if (process.env.EXPO_PUBLIC_APP_ENV !== 'production') {
      await authenticateManagedDevelopmentGoogle(() => startSSOFlow({ strategy: 'oauth_google' }));
      return;
    }
    const extra = Constants.expoConfig?.extra;
    const webClientId = extra?.EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID || process.env.EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID;
    const androidClientId = extra?.EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID || process.env.EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID;
    await authenticateNativeGoogle(Boolean(webClientId && androidClientId), startGoogleAuthenticationFlow);
  };
}