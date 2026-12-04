import { Feather } from "@expo/vector-icons";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth, useClerk, useSignIn, useSignUp, useSSO } from "@clerk/expo";
import { useSignInWithApple } from "@clerk/expo/apple";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, BackHandler, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useColors } from "@/hooks/useColors";
import { useLocalization } from "@/localization";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NATIVE_SSO_CALLBACK_PATH, nativeSsoCallbackDiagnostic, resolveOAuthCallback } from "@/lib/oauthCallback";
import { oauthBrowserOrigin } from "@/lib/oauthBrowserOrigin";
import { APP_SCHEME } from "@/lib/runtimeConfig";
import { PENDING_DISPLAY_NAME_KEY, splitDisplayName } from "@/lib/pendingDisplayName";
import { emailCodeFailure, recordAuthDiagnostic, type AuthDiagnosticCode } from "@/lib/authDiagnostics";
import { useGoogleAuthentication } from "@/hooks/useGoogleAuthentication";
import { GOOGLE_NATIVE_ERROR } from "@/lib/nativeGoogleAuthentication";
import { useGuestSession } from "@/context/GuestSessionContext";

WebBrowser.maybeCompleteAuthSession();

type AuthMode = "signin" | "signin-verify" | "signup" | "signup-verify" | "forgot";
type ForgotStep = "email" | "code" | "password";

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function providerErrorText(error: unknown) {
  if (!error || typeof error !== "object") return String(error ?? "");
  const candidate = error as { code?: string; longMessage?: string; message?: string; errors?: unknown[] };
  const nested = (candidate.errors ?? []).filter((item) => item && typeof item === "object") as Array<{
    code?: string; longMessage?: string; message?: string;
  }>;
  return [candidate.code, candidate.longMessage, candidate.message, ...nested.flatMap((item) => [item.code, item.longMessage, item.message])]
    .filter(Boolean).join(" ");
}

function isBreachedPasswordError(error: unknown) {
  return /breach|compromis|pwned|password_breached/i.test(providerErrorText(error));
}

function isPasswordLengthError(error: unknown) {
  return /password(?:s)?[^.]{0,80}(?:15|fifteen)\s*(?:characters?|chars?)|password_(?:length|too_short)|password.*length/i.test(providerErrorText(error));
}

function isDuplicateEmailError(error: unknown) {
  return /form_identifier_exists|identifier_(?:exists|already_exists)|email_address_(?:taken|exists)|email[^.]{0,60}(?:already|in use|taken)/i.test(providerErrorText(error));
}

function localizedAuthError(error: unknown, t: (key: string) => string, fallbackKey: string) {
  if (isDuplicateEmailError(error)) return t("auth.emailAlreadyRegistered");
  if (isBreachedPasswordError(error)) return t("auth.passwordBreached");
  if (isPasswordLengthError(error)) return t("auth.passwordMinimum");
  return t(fallbackKey);
}

function signupProviderError(result: unknown) {
  if (!result || typeof result !== "object") return result;
  const candidate = result as { error?: unknown; errors?: unknown[] };
  return candidate.error ?? (candidate.errors?.length ? { errors: candidate.errors } : result);
}

function hasProviderError(result: unknown) {
  if (!result || typeof result !== "object") return Boolean(result);
  const candidate = result as { error?: unknown; errors?: unknown[] };
  return Boolean(candidate.error || candidate.errors?.length);
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType = "default",
  testID,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "numeric";
  testID: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.mutedForeground }]}>{label}</Text>
      <TextInput
        testID={testID}
        style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
        autoCorrect={false}
      />
    </View>
  );
}

function SocialButton({ provider, onPress, disabled }: { provider: "Google" | "Apple"; onPress: () => void; disabled: boolean }) {
  const colors = useColors();
  const { t } = useLocalization();
  return (
    <Pressable
      testID={`auth-${provider.toLowerCase()}-button`}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.socialButton,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: disabled ? 0.6 : 1 },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.socialMark, { color: colors.foreground }]}>{provider === "Google" ? "G" : ""}</Text>
      <Text style={[styles.socialText, { color: colors.foreground }]}>{provider === "Google" ? t("auth.continueGoogle") : t("auth.continueApple")}</Text>
    </Pressable>
  );
}

export default function AuthScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { entry, mode: requestedMode } = useLocalSearchParams<{ entry?: string; mode?: string }>();
  const { session: guestSession, enterGuest } = useGuestSession();
  const showClose = entry === "guest" || entry === "protected";
  const { isSignedIn } = useAuth();
  const { user: currentUser } = useClerk();
  const { signIn, fetchStatus: signInFetchStatus } = useSignIn();
  const { signUp, fetchStatus: signUpFetchStatus } = useSignUp();
  const { startSSOFlow } = useSSO();
  const authenticateGoogle = useGoogleAuthentication();
  const { startAppleAuthenticationFlow } = useSignInWithApple();
  const { t, rtl } = useLocalization();
  const [mode, setMode] = useState<AuthMode>(requestedMode === "signup" ? "signup" : "signin");
  const [forgotStep, setForgotStep] = useState<ForgotStep>("email");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [diagnosticCode, setDiagnosticCode] = useState<AuthDiagnosticCode | null>(null);
  const [pendingDisplayName, setPendingDisplayName] = useState<{ firstName: string; lastName: string } | null>(null);

  const isFetching = busy || signInFetchStatus === "fetching" || signUpFetchStatus === "fetching";

  useEffect(() => {
    if (!currentUser || !pendingDisplayName) return;
    let cancelled = false;
    void currentUser
      .update({
        firstName: pendingDisplayName.firstName,
        lastName: pendingDisplayName.lastName || undefined,
      })
      .then(() => {
        if (!cancelled) setPendingDisplayName(null);
      })
      .catch(() => {
        // The verified session remains valid even if this optional profile
        // handoff is temporarily unavailable; account bootstrap can retry it.
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser, pendingDisplayName]);

  const close = useCallback(() => {
    if (!showClose) return;
    if (router.canDismiss()) router.dismiss();
    else if (router.canGoBack()) router.back();
    else router.replace(guestSession ? "/(tabs)" as never : "/auth" as never);
  }, [guestSession, showClose]);

  useEffect(() => {
    if (Platform.OS !== "android" || !showClose) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [close, showClose]);

  const exploreAsGuest = useCallback(async () => {
    setError("");
    try {
      await enterGuest();
      router.replace("/(tabs)" as never);
    } catch {
      setError(t("guest.localStorageError"));
    }
  }, [enterGuest, t]);

  const signInWithProvider = useCallback(
    async (provider: "oauth_apple") => {
      setError("");
      setDiagnosticCode(null);
      setBusy(true);
      try {
        const redirectUrl = resolveOAuthCallback({
          platform: Platform.OS === "web" ? "web" : "native",
          // React Native can define `window` without a browser `location`.
          // Never read location on native: doing so fails before SSO starts.
          browserOrigin: oauthBrowserOrigin(Platform.OS === "web" ? "web" : "native",
            () => typeof window !== "undefined" ? window.location?.origin ?? null : null),
          configuredWebOrigin: process.env.EXPO_PUBLIC_WEB_ORIGIN,
          nativeRedirectUri: Platform.OS === "web"
            ? undefined
            : AuthSession.makeRedirectUri({ scheme: APP_SCHEME, path: NATIVE_SSO_CALLBACK_PATH }),
        });
        if (Platform.OS !== "web") {
          console.info(`[RAHAL_AUTH:${nativeSsoCallbackDiagnostic(redirectUrl)}]`);
        }
        const flow = await startSSOFlow({
          strategy: provider,
          redirectUrl,
        });
        const { createdSessionId, setActive, signIn: providerSignIn, signUp: providerSignUp } = flow;
        if (createdSessionId && setActive) {
          await setActive({ session: createdSessionId });
        } else {
          const status = providerSignUp?.status ?? providerSignIn?.status;
          setError(
            status === "missing_requirements"
              ? t("auth.providerNeedsDetails")
              : t("auth.retryProvider"),
          );
        }
      } catch (providerError) {
        setError(localizedAuthError(providerError, t, "auth.retryProvider"));
      } finally {
        setBusy(false);
      }
    },
    [startSSOFlow, t],
  );

  const signInWithGoogle = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    setBusy(true);
    try {
      await authenticateGoogle();
    } catch {
      setError(Platform.OS === "android" ? GOOGLE_NATIVE_ERROR : t('auth.googleRetry'));
    } finally {
      setBusy(false);
    }
  }, [authenticateGoogle, t]);

  const signInWithApple = useCallback(async () => {
    // The native Apple ID-token exchange is required on iOS. Other platforms
    // retain the existing browser OAuth flow.
    if (Platform.OS !== "ios") {
      await signInWithProvider("oauth_apple");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const { createdSessionId, setActive, signIn: appleSignIn, signUp: appleSignUp } =
        await startAppleAuthenticationFlow();
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      } else {
        const status = appleSignUp?.status ?? appleSignIn?.status;
        setError(
          status === "missing_requirements"
            ? t("auth.providerNeedsDetails")
            : t("auth.retryProvider"),
        );
      }
    } catch (appleError) {
      if ((appleError as { code?: string } | null)?.code !== "ERR_REQUEST_CANCELED") {
        setError(localizedAuthError(appleError, t, "auth.retryProvider"));
      }
    } finally {
      setBusy(false);
    }
  }, [signInWithProvider, startAppleAuthenticationFlow, t]);

  const startSignIn = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    if (!validEmail(email)) {
      setError(t("auth.validEmail"));
      return;
    }
    setBusy(true);
    try {
      const createResult = await signIn.create({ identifier: email.trim() });
      if (createResult.error) {
        setDiagnosticCode(recordAuthDiagnostic('EMAIL_SIGNIN_CREATION_FAILED'));
        setError(localizedAuthError(createResult.error, t, "auth.signInError"));
        return;
      }
      const codeResult = await signIn.emailCode.sendCode();
      if (hasProviderError(codeResult)) {
        setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_SEND_FAILED'));
        setError(localizedAuthError(codeResult.error, t, "auth.verificationSendError"));
        return;
      }
      recordAuthDiagnostic('EMAIL_CODE_SENT');
      setCode("");
      setMode("signin-verify");
    } catch (signInError) {
      setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_SEND_FAILED'));
      setError(localizedAuthError(signInError, t, "auth.verificationSendError"));
    } finally {
      setBusy(false);
    }
  }, [email, signIn, t]);

  const verifySignInCode = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    if (!code.trim()) {
      setError(t("auth.enterEmailCode"));
      return;
    }
    setBusy(true);
    try {
      const result = await signIn.emailCode.verifyCode({ code: code.trim() });
      if (hasProviderError(result)) {
        setDiagnosticCode(recordAuthDiagnostic(emailCodeFailure(result.error ?? result)));
        setError(localizedAuthError(result.error, t, "auth.invalidCode"));
      } else if (signIn.status === "complete") {
        recordAuthDiagnostic('EMAIL_CODE_VERIFIED');
        try {
          await signIn.finalize();
          recordAuthDiagnostic('EMAIL_SESSION_ACTIVATED');
        } catch {
          setDiagnosticCode(recordAuthDiagnostic('EMAIL_SESSION_ACTIVATION_FAILED'));
          setError(t("auth.signInError"));
        }
      } else {
        setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_VERIFICATION_FAILED'));
        setError(t("auth.providerNeedsDetails"));
      }
    } catch (verifyError) {
      setDiagnosticCode(recordAuthDiagnostic(emailCodeFailure(verifyError)));
      setError(localizedAuthError(verifyError, t, "auth.invalidCode"));
    } finally {
      setBusy(false);
    }
  }, [code, signIn, t]);

  const resendSignInCode = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    setBusy(true);
    try {
      const result = await signIn.emailCode.sendCode();
      if (hasProviderError(result)) {
        setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_RESEND_FAILED'));
        setError(localizedAuthError(result.error, t, "auth.verificationSendError"));
      } else recordAuthDiagnostic('EMAIL_CODE_RESENT');
    } catch (resendError) {
      setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_RESEND_FAILED'));
      setError(localizedAuthError(resendError, t, "auth.verificationSendError"));
    } finally {
      setBusy(false);
    }
  }, [signIn, t]);

  const submitSignUp = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    if (!fullName.trim()) {
      setError(t("auth.fullNameRequired"));
      return;
    }
    if (!validEmail(email)) {
      setError(t("auth.validEmail"));
      return;
    }
    if (password.length < 15) {
      setError(t("auth.passwordMinimum"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.passwordConfirmation"));
      return;
    }
    setBusy(true);
    try {
      const result = await signUp.password({
        emailAddress: email.trim(),
        password,
      });
      const providerError = signupProviderError(result);
      const resultWithErrors = result as typeof result & { errors?: unknown[] };
      if (result.error || (resultWithErrors.errors && resultWithErrors.errors.length > 0)) {
        setDiagnosticCode(recordAuthDiagnostic('EMAIL_SIGNUP_CREATION_FAILED'));
        setError(localizedAuthError(providerError, t, "auth.createError"));
        return;
      }
      const codeResult = await signUp.verifications.sendEmailCode();
      if (hasProviderError(codeResult)) {
        setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_SEND_FAILED'));
        setError(localizedAuthError(codeResult.error, t, "auth.verificationSendError"));
        return;
      }
      recordAuthDiagnostic('EMAIL_CODE_SENT');
      setCode("");
      setMode("signup-verify");
    } catch (signUpError) {
      setDiagnosticCode(recordAuthDiagnostic('EMAIL_SIGNUP_CREATION_FAILED'));
      setError(localizedAuthError(signUpError, t, "auth.createError"));
    } finally {
      setBusy(false);
    }
  }, [confirmPassword, email, fullName, password, signUp, t]);

  const verifySignUpCode = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    if (!code.trim()) {
      setError(t("auth.enterEmailCode"));
      return;
    }
    setBusy(true);
    let verified = false;
    try {
      const result = await signUp.verifications.verifyEmailCode({ code: code.trim() });
      if (hasProviderError(result)) {
        setDiagnosticCode(recordAuthDiagnostic(emailCodeFailure(result.error ?? result)));
        setError(localizedAuthError(result.error, t, "auth.verificationError"));
      } else if (signUp.status === "complete") {
        verified = true;
        recordAuthDiagnostic('EMAIL_CODE_VERIFIED');
        const { firstName, lastName } = splitDisplayName(fullName);
        // This runs only after email verification has produced a session.
        // Never use the name as a username or send it in signUp.password.
        if (firstName) {
          setPendingDisplayName({ firstName, lastName });
          // Persist before finalize: root bootstrap can observe the new session
          // immediately and must have the Unicode name on its first POST.
          const pending = {
            email: email.trim(),
            fullName: fullName.trim(),
            nonce: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
            createdAt: Date.now(),
          };
          await AsyncStorage.setItem(PENDING_DISPLAY_NAME_KEY, JSON.stringify(pending));
          try {
            await signUp.finalize();
            recordAuthDiagnostic('EMAIL_SESSION_ACTIVATED');
          } catch (finalizeError) {
            setDiagnosticCode(recordAuthDiagnostic('EMAIL_SESSION_ACTIVATION_FAILED'));
            const current = await AsyncStorage.getItem(PENDING_DISPLAY_NAME_KEY);
            if (current === JSON.stringify(pending)) await AsyncStorage.removeItem(PENDING_DISPLAY_NAME_KEY);
            throw finalizeError;
          }
        } else {
          try {
            await signUp.finalize();
            recordAuthDiagnostic('EMAIL_SESSION_ACTIVATED');
          } catch {
            setDiagnosticCode(recordAuthDiagnostic('EMAIL_SESSION_ACTIVATION_FAILED'));
            setError(t("auth.verificationError"));
          }
        }
      } else {
        setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_VERIFICATION_FAILED'));
        setError(t("auth.verificationError"));
      }
    } catch (verifyError) {
      setDiagnosticCode(recordAuthDiagnostic(verified ? 'EMAIL_SESSION_ACTIVATION_FAILED' : emailCodeFailure(verifyError)));
      setError(localizedAuthError(verifyError, t, "auth.verificationError"));
    } finally {
      setBusy(false);
    }
  }, [code, currentUser, fullName, signUp, t]);

  const resendSignUpCode = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    setBusy(true);
    try {
      const result = await signUp.verifications.sendEmailCode();
      if (hasProviderError(result)) {
        setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_RESEND_FAILED'));
        setError(localizedAuthError(result.error, t, "auth.verificationSendError"));
      } else recordAuthDiagnostic('EMAIL_CODE_RESENT');
    } catch (resendError) {
      setDiagnosticCode(recordAuthDiagnostic('EMAIL_CODE_RESEND_FAILED'));
      setError(localizedAuthError(resendError, t, "auth.verificationSendError"));
    } finally {
      setBusy(false);
    }
  }, [signUp, t]);

  const startForgotPassword = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    if (!validEmail(email)) {
      setError(t("auth.validEmail"));
      return;
    }
    setBusy(true);
    try {
      const startResult = await signIn.create({ identifier: email.trim() });
      if (hasProviderError(startResult)) {
        setError(localizedAuthError(startResult.error, t, "auth.resetError"));
        return;
      }
      const codeResult = await signIn.resetPasswordEmailCode.sendCode();
      if (hasProviderError(codeResult)) {
        setError(localizedAuthError(codeResult.error, t, "auth.resetError"));
        return;
      }
      setForgotStep("code");
    } catch (forgotError) {
      setError(localizedAuthError(forgotError, t, "auth.resetError"));
    } finally {
      setBusy(false);
    }
  }, [email, signIn, t]);

  const verifyForgotCode = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    if (!code.trim()) {
      setError(t("auth.enterEmailCode"));
      return;
    }
    setBusy(true);
    try {
      const result = await signIn.resetPasswordEmailCode.verifyCode({ code: code.trim() });
      if (hasProviderError(result)) {
        setError(localizedAuthError(result.error, t, "auth.invalidCode"));
      } else {
        setForgotStep("password");
      }
    } catch (verifyError) {
      setError(localizedAuthError(verifyError, t, "auth.invalidCode"));
    } finally {
      setBusy(false);
    }
  }, [code, signIn, t]);

  const finishForgotPassword = useCallback(async () => {
    setError("");
    setDiagnosticCode(null);
    if (password.length < 15) {
      setError(t("auth.passwordMinimum"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.passwordConfirmation"));
      return;
    }
    setBusy(true);
    try {
      const result = await signIn.resetPasswordEmailCode.submitPassword({
        password,
        signOutOfOtherSessions: true,
      });
      if (hasProviderError(result)) {
        const providerError = signupProviderError(result);
        setError(isBreachedPasswordError(providerError)
          ? t("auth.passwordBreached")
          : isPasswordLengthError(providerError)
            ? t("auth.passwordMinimum")
            : t("auth.resetError"));
      } else if (signIn.status === "complete") {
        await signIn.finalize();
         Alert.alert(t("auth.passwordUpdated"), t("auth.passwordChanged"));
        router.dismiss();
      } else {
        setError(t("auth.resetError"));
      }
    } catch (passwordError) {
      setError(localizedAuthError(passwordError, t, "auth.resetError"));
    } finally {
      setBusy(false);
    }
  }, [confirmPassword, password, signIn, t]);

  const title = useMemo(() => {
    if (mode === "signup") return t("auth.createTitle");
    if (mode === "signin-verify") return t("auth.checkEmail");
    if (mode === "signup-verify") return t("auth.checkEmail");
    if (mode === "forgot") {
      if (forgotStep === "code") return t("auth.checkEmail");
      if (forgotStep === "password") return t("auth.newPassword");
      return t("auth.resetTitle");
    }
    return t("auth.welcome");
  }, [forgotStep, mode, t]);

  if (isSignedIn) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top, direction: rtl ? "rtl" : "ltr" }]}>
        <Header title={t("account.title")} onClose={close} showClose={showClose} />
        <View style={styles.signedIn}>
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Text style={[styles.avatarText, { color: colors.accentForeground }]}>RA</Text>
          </View>
          <Text style={[styles.signedTitle, { color: colors.foreground }]}>{t("auth.signedIn")}</Text>
          <Text style={[styles.signedBody, { color: colors.mutedForeground }]}>{t("auth.signedInBody")}</Text>
          <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => router.replace("/account" as never)}>
            <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>{t("auth.openSettings")}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top, direction: rtl ? "rtl" : "ltr" }]}>
      <Header title="RAHAL" onClose={close} showClose={showClose} />
      <KeyboardAwareScrollViewCompat contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 30 }]} bottomOffset={24}>
        <Text style={[styles.kicker, { color: colors.primary }]}>RAHAL</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, textAlign: rtl ? "right" : "left" }]}>
          {mode === "signup"
            ? t("auth.signUpIntro")
            : mode === "signin-verify"
              ? t("auth.signInCodeSent", { email: email.trim() })
            : mode === "signup-verify"
               ? t("auth.verifyCodeSent", { email: email.trim() })
            : mode === "forgot"
              ? t("auth.resetIntro")
              : t("auth.signInIntro")}
        </Text>

        {mode === "signup" ? (
          <>
            <Field label={t("auth.fullName")} value={fullName} onChangeText={setFullName} placeholder={t("auth.yourName")} testID="auth-full-name" />
            <Field label={t("auth.email")} value={email} onChangeText={setEmail} placeholder={t("auth.emailPlaceholder")} keyboardType="email-address" testID="auth-signup-email" />
            <Field label={t("auth.password")} value={password} onChangeText={setPassword} placeholder={t("auth.minPassword")} secureTextEntry testID="auth-signup-password" />
            <Field label={t("auth.confirmPassword")} value={confirmPassword} onChangeText={setConfirmPassword} placeholder={t("auth.repeatPassword")} secureTextEntry testID="auth-confirm-password" />
            <PrimaryButton label={isFetching ? t("auth.creating") : t("auth.createAccount")} onPress={() => void submitSignUp()} disabled={isFetching} testID="auth-create-account" />
            <View nativeID="clerk-captcha" />
            <SocialButton provider="Google" onPress={() => void signInWithGoogle()} disabled={isFetching} />
            <SocialButton provider="Apple" onPress={() => void signInWithApple()} disabled={isFetching} />
            <InlineSwitch text={t("auth.alreadyAccount")} action={t("auth.signIn")} onPress={() => { setError(""); setMode("signin"); }} />
          </>
        ) : mode === "signin-verify" ? (
          <>
            <Field label={t("auth.verificationCode")} value={code} onChangeText={setCode} placeholder={t("auth.codePlaceholder")} keyboardType="numeric" testID="auth-signin-code" />
            <PrimaryButton label={isFetching ? t("auth.checkingCode") : t("auth.signIn")} onPress={() => void verifySignInCode()} disabled={isFetching} testID="auth-signin-verify" />
             <InlineSwitch text={t("auth.resendQuestion")} action={t("auth.resend")} onPress={() => void resendSignInCode()} />
            <InlineSwitch text={t("auth.differentEmail")} action={t("auth.startOver")} onPress={() => { setError(""); setCode(""); setMode("signin"); }} />
          </>
        ) : mode === "signup-verify" ? (
          <>
            <Field label={t("auth.verificationCode")} value={code} onChangeText={setCode} placeholder={t("auth.codePlaceholder")} keyboardType="numeric" testID="auth-signup-code" />
            <PrimaryButton label={isFetching ? t("auth.checkingCode") : t("auth.verifyCode")} onPress={() => void verifySignUpCode()} disabled={isFetching} testID="auth-signup-verify" />
             <InlineSwitch text={t("auth.resendQuestion")} action={t("auth.resend")} onPress={() => void resendSignUpCode()} />
            <InlineSwitch text={t("auth.differentEmail")} action={t("auth.startOver")} onPress={() => { setError(""); setCode(""); setMode("signup"); }} />
          </>
        ) : mode === "forgot" ? (
          <ForgotPasswordFields
            step={forgotStep}
            email={email}
            code={code}
            password={password}
            confirmPassword={confirmPassword}
            setEmail={setEmail}
            setCode={setCode}
            setPassword={setPassword}
            setConfirmPassword={setConfirmPassword}
            isFetching={isFetching}
            start={startForgotPassword}
            verify={verifyForgotCode}
            finish={finishForgotPassword}
            backToSignIn={() => { setError(""); setMode("signin"); setForgotStep("email"); }}
          />
        ) : (
          <>
            <Field label={t("auth.email")} value={email} onChangeText={setEmail} placeholder={t("auth.emailPlaceholder")} keyboardType="email-address" testID="auth-email" />
             <PrimaryButton label={isFetching ? t("auth.sendingCode") : t("auth.emailSignIn")} onPress={() => void startSignIn()} disabled={isFetching} testID="auth-submit" />
            <Divider />
            <SocialButton provider="Google" onPress={() => void signInWithGoogle()} disabled={isFetching} />
            <SocialButton provider="Apple" onPress={() => void signInWithApple()} disabled={isFetching} />
            <InlineSwitch text={t("auth.noAccount")} action={t("auth.createAccount")} onPress={() => { setError(""); setMode("signup"); }} />
            <Pressable
              testID="auth-explore-guest"
              onPress={() => void exploreAsGuest()}
              disabled={isFetching}
              style={styles.inlineSwitch}
            >
              <Text style={[styles.linkText, { color: colors.primary }]}>{t("auth.exploreGuest")}</Text>
            </Pressable>
          </>
        )}
        {error ? <Text testID={__DEV__ && diagnosticCode ? `auth-diagnostic-${diagnosticCode}` : "auth-error"} accessibilityRole="alert" style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function Header({ title, onClose, showClose }: { title: string; onClose: () => void; showClose: boolean }) {
  const colors = useColors();
  const { rtl, t } = useLocalization();
  return (
    <View style={[styles.header, { direction: rtl ? "rtl" : "ltr" }]}>
      {showClose ? <Pressable
        testID="auth-close"
        accessibilityRole="button"
        accessibilityLabel={t("common.close")}
        onPress={onClose}
        hitSlop={8}
        style={({ pressed }) => [styles.closeButton, pressed && { backgroundColor: colors.secondary }]}
      ><Feather name="x" size={22} color={colors.foreground} /></Pressable> : <View style={styles.closeButton} pointerEvents="none" />}
      <Text style={[styles.headerTitle, { color: colors.foreground }]}>{title}</Text>
      <View style={styles.closeButton} pointerEvents="none" />
    </View>
  );
}

function PrimaryButton({ label, onPress, disabled, testID }: { label: string; onPress: () => void; disabled: boolean; testID: string }) {
  const colors = useColors();
  return (
    <Pressable testID={testID} onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.button, { backgroundColor: colors.primary, opacity: disabled ? 0.6 : 1 }, pressed && styles.pressed]}>
      <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>{label}</Text>
    </Pressable>
  );
}

function Divider() {
  const colors = useColors();
  const { t } = useLocalization();
  return <View style={styles.divider}><View style={[styles.dividerLine, { backgroundColor: colors.border }]} /><Text style={[styles.dividerText, { color: colors.mutedForeground }]}>{t("auth.orContinue")}</Text><View style={[styles.dividerLine, { backgroundColor: colors.border }]} /></View>;
}

function InlineSwitch({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  const colors = useColors();
  return <View style={styles.inlineSwitch}><Text style={[styles.switchText, { color: colors.mutedForeground }]}>{text}</Text><Pressable onPress={onPress} hitSlop={8}><Text style={[styles.linkText, { color: colors.primary }]}>{action}</Text></Pressable></View>;
}

function ForgotPasswordFields({
  step,
  email,
  code,
  password,
  confirmPassword,
  setEmail,
  setCode,
  setPassword,
  setConfirmPassword,
  isFetching,
  start,
  verify,
  finish,
  backToSignIn,
}: {
  step: ForgotStep;
  email: string;
  code: string;
  password: string;
  confirmPassword: string;
  setEmail: (value: string) => void;
  setCode: (value: string) => void;
  setPassword: (value: string) => void;
  setConfirmPassword: (value: string) => void;
  isFetching: boolean;
  start: () => void;
  verify: () => void;
  finish: () => void;
  backToSignIn: () => void;
}) {
  const { t } = useLocalization();
  if (step === "email") {
    return <>
      <Field label={t("auth.email")} value={email} onChangeText={setEmail} placeholder={t("auth.emailPlaceholder")} keyboardType="email-address" testID="auth-forgot-email" />
      <PrimaryButton label={isFetching ? t("auth.sendingCode") : t("auth.emailReset")} onPress={start} disabled={isFetching} testID="auth-forgot-submit" />
      <InlineSwitch text={t("auth.remembered")} action={t("auth.signIn")} onPress={backToSignIn} />
    </>;
  }
  if (step === "code") {
    return <>
      <Field label={t("auth.verificationCode")} value={code} onChangeText={setCode} placeholder={t("auth.codePlaceholder")} keyboardType="numeric" testID="auth-reset-code" />
      <PrimaryButton label={isFetching ? t("auth.checkingCode") : t("auth.verifyCode")} onPress={verify} disabled={isFetching} testID="auth-reset-verify" />
      <InlineSwitch text={t("auth.differentEmail")} action={t("auth.startOver")} onPress={backToSignIn} />
    </>;
  }
  return <>
    <Field label={t("auth.password")} value={password} onChangeText={setPassword} placeholder={t("auth.minPassword")} secureTextEntry testID="auth-new-password" />
    <Field label={t("auth.confirmPassword")} value={confirmPassword} onChangeText={setConfirmPassword} placeholder={t("auth.repeatPassword")} secureTextEntry testID="auth-new-password-confirm" />
    <PrimaryButton label={isFetching ? t("auth.updatingPassword") : t("auth.updatePassword")} onPress={finish} disabled={isFetching} testID="auth-reset-finish" />
  </>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 58, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  closeButton: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
  form: { paddingHorizontal: 20, paddingTop: 28, gap: 16 },
  kicker: { fontFamily: "Inter_700Bold", fontSize: 12, letterSpacing: 2.2 },
  title: { fontFamily: "Inter_700Bold", fontSize: 29, letterSpacing: -0.9, maxWidth: 350 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21, maxWidth: 350, marginBottom: 4 },
  field: { gap: 7 },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  input: { minHeight: 54, borderRadius: 15, borderWidth: 1, paddingHorizontal: 15, fontFamily: "Inter_500Medium", fontSize: 14 },
  button: { minHeight: 54, borderRadius: 16, justifyContent: "center", alignItems: "center", marginTop: 1 },
  buttonText: { fontFamily: "Inter_700Bold", fontSize: 14 },
  linkText: { fontFamily: "Inter_700Bold", fontSize: 13 },
  socialButton: { minHeight: 52, borderRadius: 15, borderWidth: 1, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 10 },
  socialMark: { fontFamily: "Inter_700Bold", fontSize: 18, width: 22, textAlign: "center" },
  socialText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  divider: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 1 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontFamily: "Inter_500Medium", fontSize: 11 },
  inlineSwitch: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 5, paddingVertical: 3 },
  switchText: { fontFamily: "Inter_400Regular", fontSize: 13 },
  error: { fontFamily: "Inter_600SemiBold", fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 2 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  signedIn: { alignItems: "center", justifyContent: "center", flex: 1, paddingHorizontal: 30, gap: 14 },
  avatar: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 19 },
  signedTitle: { fontFamily: "Inter_700Bold", fontSize: 24 },
  signedBody: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21, textAlign: "center", maxWidth: 310 },
});