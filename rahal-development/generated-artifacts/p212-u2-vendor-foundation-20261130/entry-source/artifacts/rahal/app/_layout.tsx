import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Redirect, Stack, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ClerkLoaded, ClerkLoading, ClerkProvider, useAuth, useClerk } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { GarageProvider } from '@/context/GarageContext';
import { GuestSessionProvider, useGuestSession } from '@/context/GuestSessionContext';
import { guestRouteAllowed } from '@/lib/capabilities';
import { MaintenanceProvider } from '@/context/MaintenanceContext';
import { bootstrapAccount, getGetBillingStateQueryKey, getGetGarageAccessQueryKey, setAuthTokenGetter, setBaseUrl } from '@workspace/api-client-react';
import { HistoryProvider } from '@/context/HistoryContext';
import { consumeGoogleBootstrapForSession, recordAuthDiagnostic } from '@/lib/authDiagnostics';
import { HealthProvider } from '@/context/HealthContext';
import { PassportProvider } from '@/context/PassportContext';
import { SaleProvider } from '@/context/SaleContext';
import { LocationProvider } from '@/context/LocationContext';
import { LocalizationProvider, useLocalization } from '@/localization';
import { useUser } from '@clerk/expo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocaleCode, normalizeLocale } from '@/localization';
import { getSyncUserId, setSyncUserId } from '@/lib/syncIdentity';
import { getRuntimeConfig } from '@/lib/runtimeConfig';
import { PENDING_DISPLAY_NAME_KEY, parsePendingDisplayName, splitDisplayName } from '@/lib/pendingDisplayName';
import {
  ACCOUNT_BOOTSTRAP_TIMEOUT_MS,
  AUTH_TOKEN_STARTUP_TIMEOUT_MS,
  FONT_STARTUP_TIMEOUT_MS,
  isUnauthorizedAccountError,
  bypassStartupFailure,
  canRetryStartupFailure,
  canUseDevelopmentStartupBypass,
  resetStartupFailure,
  retryStartupFailure,
  type StartupFailureState,
  startupRedirect,
  startupRoute,
  waitForAuthToken,
  withStartupTimeout,
} from '@/lib/startupState';
// Importing the task module at startup registers the module-scope Expo task.
// The task itself is a no-op on web, where Ride uses navigator.geolocation.
import '@/lib/rideLocationTask';
import { readBillingSnapshot } from '@/lib/billingCache';
import {
  canUseDeveloperMockSession,
  DEVELOPMENT_MOCK_TOKEN,
  DEVELOPMENT_MOCK_USER_ID,
  setSessionMode,
} from '@/lib/sessionMode';

const runtimeConfig = getRuntimeConfig();
// Always replace the module-level value. This also clears a stale origin
// retained by Fast Refresh when the new runtime configuration is invalid.
setBaseUrl(runtimeConfig.apiBaseUrl);

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();
const StartupBypassContext = React.createContext<{
  state: StartupFailureState;
  bypass: () => void;
  retry: (phase: 'transport' | 'account') => void;
}>({
  state: resetStartupFailure(),
  bypass: () => undefined,
  retry: () => undefined,
});

function StartupBypassProvider({ children }: { children: React.ReactNode }) {
  const { userId } = useAuth();
  const [state, setState] = useState<StartupFailureState>(resetStartupFailure);
  const previousUserId = React.useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (previousUserId.current !== userId) {
      previousUserId.current = userId;
      setState(resetStartupFailure());
    }
  }, [userId]);

  const value = React.useMemo(() => ({
    state,
    bypass: () => setState((current) => bypassStartupFailure(current, runtimeConfig.environment)),
    retry: (phase: 'transport' | 'account') => setState((current) => retryStartupFailure(current, phase)),
  }), [state]);
  return <StartupBypassContext.Provider value={value}>{children}</StartupBypassContext.Provider>;
}

function RootLayoutNav() {
  const { isSignedIn } = useAuth();
  const { session: guestSession, isReady: guestReady } = useGuestSession();
  const { t } = useLocalization();
  const { state: startupFailure, bypass } = React.useContext(StartupBypassContext);
  const segments: readonly string[] = useSegments();
  const onAuthRoute = segments[0] === 'auth';
  const onGuestRoute = segments[0] === 'guest';
  const onPublicPassportRoute = Platform.OS === 'web' && segments[0] === 'passport' &&
    (segments[1] === 'share' || (segments[1] === '[bikeId]' && !segments[2]));
  const canStartDeveloperSession = canUseDeveloperMockSession(runtimeConfig.environment, __DEV__);
  const developerSessionActive = canStartDeveloperSession && startupFailure.bypassed;
  const sessionIsSignedIn = Boolean(isSignedIn || developerSessionActive);
  // A guest opt-in exists only for the lifetime of this provider.
  const guestRoute = Boolean(guestSession) && guestRouteAllowed(segments);
  const protectedGuestRoute = !sessionIsSignedIn && Boolean(guestSession) && !guestRoute && !onPublicPassportRoute;
  const redirect = startupRedirect(sessionIsSignedIn, onAuthRoute, onGuestRoute, onPublicPassportRoute, guestRoute);
  const canExplore = guestReady && (sessionIsSignedIn || Boolean(guestSession));

  return (
    <AccountLocaleBridge>
      <>
      <Stack screenOptions={{ headerShown: false, headerBackTitle: 'Back' }}>
        <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
        <Stack.Screen name="guest" options={{ headerShown: false }} />
        <Stack.Protected guard={canExplore}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add-bike" options={{ presentation: 'modal' }} />
        <Stack.Screen name="bike/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="bike/[id]/edit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="language" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={sessionIsSignedIn}>
        <Stack.Screen name="ride-history/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="ride-history/[id]/[rideId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="maintenance/[bikeId]/index" options={{ presentation: 'card' }} />
        <Stack.Screen name="maintenance/[bikeId]/[scheduleId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="maintenance/[bikeId]/add" options={{ presentation: 'card' }} />
        <Stack.Screen name="history/[bikeId]/index" options={{ presentation: 'card' }} />
        <Stack.Screen name="health/[bikeId]/index" options={{ presentation: 'card' }} />
        <Stack.Screen name="passport/[bikeId]/share" options={{ presentation: 'modal' }} />
        <Stack.Screen name="sale/[bikeId]/index" options={{ presentation: 'card' }} />
        <Stack.Screen name="sale/[bikeId]/create" options={{ presentation: 'card' }} />
        <Stack.Screen name="history/[bikeId]/add" options={{ presentation: 'modal' }} />
        <Stack.Screen name="history/[bikeId]/event/[eventId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="account" options={{ presentation: 'modal' }} />
        <Stack.Screen name="recently-deleted" options={{ presentation: 'card' }} />
        <Stack.Screen name="ride-trash" options={{ presentation: 'card' }} />
        <Stack.Screen name="monetization" options={{ presentation: 'card' }} />
        </Stack.Protected>
        <Stack.Protected guard={sessionIsSignedIn || Platform.OS === 'web'}>
        <Stack.Screen name="passport/[bikeId]/index" options={{ presentation: 'card' }} />
        </Stack.Protected>
        <Stack.Screen name="passport/share/[publicShareId]" options={{ presentation: 'card' }} />
      </Stack>
      {/* Redirects are siblings, never a replacement for the root navigator.
          Protected groups prevent denied route effects from mounting meanwhile. */}
      {protectedGuestRoute ? <Redirect href={{ pathname: '/auth', params: { entry: 'protected' } }} />
        : redirect ? <Redirect href={redirect} /> : null}
      {canStartDeveloperSession && !guestSession && onAuthRoute ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('startup.continueGarage')}
          onPress={bypass}
          style={{ position: 'absolute', left: 20, right: 20, bottom: 24, alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#2563EB', backgroundColor: '#F8FAFC', paddingHorizontal: 18, paddingVertical: 12 }}>
          <Text style={{ color: '#2563EB', fontWeight: '700' }}>{t('startup.continueGarage')}</Text>
        </Pressable>
      ) : null}
      </>
    </AccountLocaleBridge>
  );
}

export default function RootLayout() {
  const [legacyGuestCleaned, setLegacyGuestCleaned] = useState(false);
  const [legacyGuestCleanupFailed, setLegacyGuestCleanupFailed] = useState(false);
  useEffect(() => {
    // Delete the superseded persisted guest cache without ever reading/migrating it.
    void AsyncStorage.multiRemove(['@rahal/guest/session/v1', '@rahal/guest/motorcycles/v1'])
      .then(() => setLegacyGuestCleaned(true))
      .catch(() => setLegacyGuestCleanupFailed(true));
  }, []);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [fontTimedOut, setFontTimedOut] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError || fontTimedOut) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, fontTimedOut]);

  useEffect(() => {
    if (fontsLoaded || fontError) return;
    const timeout = setTimeout(() => setFontTimedOut(true), FONT_STARTUP_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [fontError, fontsLoaded]);

  const contentWithConfiguration = !legacyGuestCleaned
    ? <StartupGate failure={legacyGuestCleanupFailed ? 'startup.accountError' : null} loadingMessage="startup.preparing" />
    : runtimeConfig.errors.length > 0
    ? <ConfigurationGate errors={runtimeConfig.errors} />
    : <DomainProviders><RootLayoutNav /></DomainProviders>;

  const authenticatedContent = runtimeConfig.clerkPublishableKey ? (
    <ClerkAuthTokenBridge>
      {contentWithConfiguration}
    </ClerkAuthTokenBridge>
  ) : contentWithConfiguration;

  return (
    <SafeAreaProvider>
      <LocalizationProvider>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <GestureHandlerRootView>
              <KeyboardProvider>
                {!fontsLoaded ? (
                  <StartupGate
                    failure={fontError || fontTimedOut ? 'startup.fontFailure' : null}
                    loadingMessage="startup.preparing"
                  />
                ) : runtimeConfig.clerkPublishableKey ? (
                  <ClerkProvider
                    publishableKey={runtimeConfig.clerkPublishableKey}
                    tokenCache={tokenCache}
                    proxyUrl={runtimeConfig.clerkProxyUrl}
                  >
                    <ClerkLoading><AuthLoadingGate /></ClerkLoading>
                    <ClerkLoaded><StartupBypassProvider>{authenticatedContent}</StartupBypassProvider></ClerkLoaded>
                  </ClerkProvider>
                ) : (
                  contentWithConfiguration
                )}
              </KeyboardProvider>
            </GestureHandlerRootView>
          </QueryClientProvider>
        </ErrorBoundary>
      </LocalizationProvider>
    </SafeAreaProvider>
  );
}

function DomainProviders({ children }: { children: React.ReactNode }) {
  return (
    <GuestSessionProvider><GarageProvider>
      <MaintenanceProvider>
        <HistoryProvider>
          <HealthProvider>
            <PassportProvider>
              <SaleProvider><LocationProvider>{children}</LocationProvider></SaleProvider>
            </PassportProvider>
          </HealthProvider>
        </HistoryProvider>
      </MaintenanceProvider>
    </GarageProvider></GuestSessionProvider>
  );
}

function StartupGate({
  failure,
  loadingMessage,
}: {
  failure: string | null;
  loadingMessage: string;
}) {
  const { t } = useLocalization();
  return (
    <View
      accessibilityRole={failure ? 'alert' : 'progressbar'}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#F8FAFC' }}
    >
      {!failure ? <ActivityIndicator size="large" color="#2563EB" /> : null}
      <Text style={{ color: '#111827', fontSize: 18, fontWeight: '700', textAlign: 'center', marginTop: 16 }}>
        {failure ? t(failure) : t(loadingMessage)}
      </Text>
      <Text style={{ color: '#4B5563', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 }}>
        {failure ? t('startup.reloadBody') : t('common.loading')}
      </Text>
      {failure ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => globalThis.location?.reload()}
          style={{ marginTop: 18, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, backgroundColor: '#2563EB' }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{t('startup.reload')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function AuthLoadingGate() {
  const { t } = useLocalization();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setTimedOut(true), 15_000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <View
      accessibilityRole={timedOut ? 'alert' : 'progressbar'}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#F8FAFC' }}
    >
      {!timedOut ? <ActivityIndicator size="large" color="#2563EB" /> : null}
      {timedOut ? (
        <>
          <Text style={{ color: '#111827', fontSize: 18, fontWeight: '700', textAlign: 'center' }}>
            {t('startup.authUnavailable')}
          </Text>
          <Text style={{ color: '#4B5563', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 }}>
            {t('startup.authUnavailableBody')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => globalThis.location?.reload()}
            style={{ marginTop: 18, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, backgroundColor: '#2563EB' }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{t('startup.reload')}</Text>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

function ConfigurationGate({ errors }: { errors: string[] }) {
  const { t } = useLocalization();
  return (
    <View
      accessibilityRole="alert"
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#101316' }}
    >
      <Text style={{ color: '#F8FAFC', fontSize: 20, fontWeight: '700', textAlign: 'center' }}>
        {t('startup.configTitle')}
      </Text>
      <Text style={{ color: '#CBD5E1', fontSize: 14, lineHeight: 21, marginTop: 12, textAlign: 'center' }}>
        {t('startup.configBody')}
      </Text>
      {errors.map((error) => (
        <Text key={error} style={{ color: '#FCA5A5', fontSize: 13, lineHeight: 19, marginTop: 8, textAlign: 'center' }}>
          {error}
        </Text>
      ))}
    </View>
  );
}

function ClerkAuthTokenBridge({ children }: { children: React.ReactNode }) {
  // Legacy source-contract terms: Retry sign-in / Continue to Garage (development only)
  // remain catalog-backed through startup.retrySignIn/startup.continueGarage.
  const { t } = useLocalization();
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const { state: startupFailure, bypass, retry } = React.useContext(StartupBypassContext);
  const [transportState, setTransportState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attachedUserId, setAttachedUserId] = useState<string | null | undefined>(undefined);

  React.useEffect(() => {
    let active = true;
    setTransportState('loading');
    setAttachedUserId(undefined);
    if (startupFailure.bypassed) {
      const developmentMockEnabled = canUseDeveloperMockSession(runtimeConfig.environment, __DEV__);
      setAuthTokenGetter(developmentMockEnabled ? async () => DEVELOPMENT_MOCK_TOKEN : null);
      setSessionMode(developmentMockEnabled
        ? { kind: 'developer', userId: DEVELOPMENT_MOCK_USER_ID }
        : { kind: 'guest' });
      setSyncUserId(developmentMockEnabled ? DEVELOPMENT_MOCK_USER_ID : null);
      queryClient.clear();
      setAttachedUserId(developmentMockEnabled ? DEVELOPMENT_MOCK_USER_ID : null);
      setTransportState('ready');
      return () => { active = false; };
    }
    if (!isLoaded) return () => { active = false; };
    if (!isSignedIn) {
      setAuthTokenGetter(null);
      setSessionMode({ kind: 'guest' });
      setSyncUserId(null);
      queryClient.clear();
      setAttachedUserId(null);
      setTransportState('ready');
      return () => { active = false; };
    }
    const prepareTransport = async () => {
      try {
        await waitForAuthToken(() => getToken(), AUTH_TOKEN_STARTUP_TIMEOUT_MS);
        if (!active || !userId) return;
        // Use the active Clerk session on every supported Expo platform,
        // including web. The getter is evaluated per request so token rotation
        // does not leave the shared client holding a stale bearer.
        setAuthTokenGetter(() => getToken());
        setSessionMode({ kind: 'clerk', userId });
        // Publish the owner identity only after its bearer transport is ready.
        // Domain providers remain gated until both belong to the same session.
        setSyncUserId(userId);
        queryClient.clear();
        void readBillingSnapshot(userId).then((snapshot) => {
          if (!snapshot || userId !== getSyncUserId()) return;
          queryClient.setQueryData(getGetBillingStateQueryKey(), snapshot.billing);
          queryClient.setQueryData(getGetGarageAccessQueryKey(), snapshot.access);
        });
        setAttachedUserId(userId);
        setTransportState('ready');
      } catch (error) {
        if (!active) return;
        recordAuthDiagnostic('AUTH_TRANSPORT_FAILED');
        setAuthTokenGetter(null);
        setSessionMode({ kind: 'guest' });
        setSyncUserId(null);
        setAttachedUserId(undefined);
        setTransportState('error');
      }
    };
    void prepareTransport();
    return () => {
      active = false;
      setAuthTokenGetter(null);
    };
  }, [getToken, isLoaded, isSignedIn, startupFailure.attempts.transport, startupFailure.bypassed, userId]);

  React.useEffect(() => {
    return () => {
      setSyncUserId(null);
      setSessionMode({ kind: 'guest' });
      queryClient.clear();
    };
  }, []);

  const developmentMockEnabled = startupFailure.bypassed &&
    canUseDeveloperMockSession(runtimeConfig.environment, __DEV__);
  const expectedUserId = developmentMockEnabled
    ? DEVELOPMENT_MOCK_USER_ID
    : startupFailure.bypassed || !isSignedIn
      ? null
      : userId ?? null;
  const sessionAttached = transportState === 'ready' && attachedUserId === expectedUserId;
  if (sessionAttached) return children;
  if (transportState === 'error') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#F8FAFC' }}>
        <Text style={{ color: '#111827', fontSize: 18, fontWeight: '700', textAlign: 'center' }}>
          {t('startup.authAttention')}
        </Text>
        <Text style={{ color: '#4B5563', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 }}>
          {t('startup.authAttentionBody')}
        </Text>
        {canRetryStartupFailure(startupFailure, 'transport') ? (
          <Pressable accessibilityRole="button" onPress={() => retry('transport')}
            style={{ marginTop: 18, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, backgroundColor: '#2563EB' }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{t('startup.retrySignIn')}</Text>
          </Pressable>
        ) : null}
        {canUseDevelopmentStartupBypass(runtimeConfig.environment) ? (
          <Pressable accessibilityRole="button" onPress={bypass}
            style={{ marginTop: 12, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: '#2563EB' }}>
            <Text style={{ color: '#2563EB', fontWeight: '700' }}>{t('startup.continueGarage')}</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  return <AuthLoadingGate />;
}

function AccountLocaleBridge({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();
  const { getToken, sessionId } = useAuth();
  const { signOut } = useClerk();
  const { state: startupFailure, bypass, retry } = React.useContext(StartupBypassContext);
  const { setLocale } = useLocalization();
  const { t } = useLocalization();
  const [bootstrapState, setBootstrapState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [authorizationFailed, setAuthorizationFailed] = useState(false);
  const retryingRef = React.useRef(false);
  const readyUserIdRef = React.useRef<string | null>(null);
  const previousUserIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !user || startupFailure.bypassed) {
      if (isLoaded && !user && previousUserIdRef.current) {
        void AsyncStorage.removeItem(PENDING_DISPLAY_NAME_KEY);
      }
      readyUserIdRef.current = null;
      setBootstrapState('idle');
      setBootstrapError(null);
      setAuthorizationFailed(false);
      return;
    }
    previousUserIdRef.current = user.id;
    if (readyUserIdRef.current === user.id) return;
    let active = true;
    setBootstrapState('loading');
    setBootstrapError(null);
    setAuthorizationFailed(false);
    retryingRef.current = true;
    const bootstrap = async () => {
      recordAuthDiagnostic('ACCOUNT_BOOTSTRAP_STARTED');
      try {
        const email = user.primaryEmailAddress?.emailAddress;
        if (!email) throw new Error('Your account has no verified email address.');
        const pendingRaw = await AsyncStorage.getItem(PENDING_DISPLAY_NAME_KEY);
        const pending = parsePendingDisplayName(pendingRaw);
        if (pendingRaw && !pending) await AsyncStorage.removeItem(PENDING_DISPLAY_NAME_KEY);
        let bootstrapFullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || undefined;
        const pendingMatches = pending?.email.toLowerCase() === email.toLowerCase();
        if (pendingMatches && pending) {
          bootstrapFullName = pending.fullName;
          try {
            const { firstName, lastName } = splitDisplayName(pending.fullName);
            await user.update({ firstName, lastName: lastName || undefined });
          } catch {
            // The authoritative bootstrap still carries the Unicode name.
          }
        } else if (pending) {
          // Never leak a previous identity's pending profile into this account.
          await AsyncStorage.removeItem(PENDING_DISPLAY_NAME_KEY);
        }
        // Bootstrap must carry a fresh Clerk bearer even if another provider
        // has replaced the shared client getter during a startup remount.
        const token = await waitForAuthToken(() => getToken(), AUTH_TOKEN_STARTUP_TIMEOUT_MS)
          .catch(() => { throw Object.assign(new Error('Authentication session is not ready.'), { status: 401 }); });
        if (!active) return;
        const result = await withStartupTimeout(
          bootstrapAccount({
            email,
            fullName: bootstrapFullName,
          }, { headers: { Authorization: `Bearer ${token}` } }),
          ACCOUNT_BOOTSTRAP_TIMEOUT_MS,
          'Account setup timed out.',
        );
        if (!active) return;
        if (pendingMatches) await AsyncStorage.removeItem(PENDING_DISPLAY_NAME_KEY);
        // The API may contain a legacy `sa` preference. Normalize it before
        // it reaches the picker or the platform direction settings.
        const nextLocale = normalizeLocale(result.preferredLocale) as LocaleCode;
        await setLocale(nextLocale);
        if (active) {
          readyUserIdRef.current = user.id;
          setBootstrapState('ready');
          recordAuthDiagnostic('ACCOUNT_BOOTSTRAP_READY');
          recordAuthDiagnostic('ACCOUNT_BOOTSTRAPPED');
          if (consumeGoogleBootstrapForSession(sessionId ?? null)) recordAuthDiagnostic('GOOGLE_ACCOUNT_BOOTSTRAPPED');
        }
      } catch (error) {
        // Bootstrap is an account boundary, not an optional preference sync.
        // Keep the failure visible instead of rendering a partially initialized
        // account or silently falling back to local-only data.
        if (!active) return;
        // A rejected session is not an offline failure. Never allow a cached
        // snapshot to turn an unauthorized account into an authenticated app.
        const unauthorized = isUnauthorizedAccountError(error);
        recordAuthDiagnostic(unauthorized ? 'ACCOUNT_BOOTSTRAP_UNAUTHORIZED' : 'ACCOUNT_BOOTSTRAP_FAILED');
        const cachedBilling = unauthorized ? null : await readBillingSnapshot(user.id).catch(() => null);
        if (active && cachedBilling) {
          queryClient.setQueryData(getGetBillingStateQueryKey(), cachedBilling.billing);
          queryClient.setQueryData(getGetGarageAccessQueryKey(), cachedBilling.access);
          readyUserIdRef.current = user.id;
          setBootstrapState('ready');
          setBootstrapError(null);
        } else if (active) {
          setAuthorizationFailed(unauthorized);
          setBootstrapError(t(unauthorized ? 'startup.sessionExpired' : 'startup.accountError'));
          setBootstrapState('error');
        }
      } finally {
        if (active) retryingRef.current = false;
      }
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, [
    getToken,
    isLoaded,
    setLocale,
    user?.firstName,
    user?.id,
    user?.lastName,
    user?.primaryEmailAddress?.emailAddress,
    startupFailure.attempts.account,
    startupFailure.bypassed,
  ]);

  if (startupFailure.bypassed) return children;
  if (user && bootstrapState !== 'ready') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#F8FAFC' }}>
        {bootstrapState === 'loading' ? <ActivityIndicator size="large" color="#2563EB" /> : null}
        <Text style={{ color: '#111827', fontSize: 18, fontWeight: '700', textAlign: 'center', marginTop: 16 }}>
            {bootstrapState === 'error' ? t('startup.accountAttention') : t('startup.accountPreparing')}
        </Text>
        <Text style={{ color: '#4B5563', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 }}>
          {bootstrapError ?? t('startup.accountPreparingBody')}
        </Text>
        {bootstrapState === 'error' ? (
          <>
          {canRetryStartupFailure(startupFailure, 'account') ? <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (retryingRef.current) return;
              retryingRef.current = true;
              setBootstrapError(null);
              setBootstrapState('loading');
              retry('account');
            }}
            style={{ marginTop: 18, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, backgroundColor: '#2563EB' }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{t('startup.retryAccount')}</Text>
          </Pressable> : null}
          {authorizationFailed ? (
            <Pressable accessibilityRole="button" onPress={() => {
              const redirectUrl = Platform.OS === 'web' && globalThis.location?.origin
                ? `${globalThis.location.origin}/auth` : undefined;
              void signOut(redirectUrl ? { redirectUrl } : undefined)
                .then(() => { if (!redirectUrl) router.replace('/auth' as never); })
                .catch(() => setBootstrapError(t('startup.authAttentionBody')));
            }} style={{ marginTop: 12, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: '#2563EB' }}>
              <Text style={{ color: '#2563EB', fontWeight: '700' }}>{t('startup.signInAgain')}</Text>
            </Pressable>
          ) : null}
          {canUseDevelopmentStartupBypass(runtimeConfig.environment) ? (
            <Pressable accessibilityRole="button" onPress={bypass}
              style={{ marginTop: 12, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: '#2563EB' }}>
              <Text style={{ color: '#2563EB', fontWeight: '700' }}>{t('startup.continueGarage')}</Text>
            </Pressable>
          ) : null}
          </>
        ) : null}
      </View>
    );
  }

  return children;
}
