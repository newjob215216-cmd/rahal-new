// This app intentionally overrides Clerk Expo's useSSO default. In the
// installed stable hook, omitting redirectUrl calls Expo makeRedirectUri with
// path "sso-callback"; it does NOT select com.rahal.app://callback.
// The corresponding Clerk Native Application must allowlist rahal://auth as
// a custom Mobile SSO redirect for the instance used by the Android APK.
export const NATIVE_SSO_CALLBACK_PATH = "auth";
export const NATIVE_SSO_CALLBACK_MODE = "CUSTOM";
export const NATIVE_SSO_CALLBACK_SHAPE = "rahal://auth";

/** Log only fixed shapes, never an actual callback URL or its parameters. */
export function nativeSsoCallbackDiagnostic(uri: string): string {
  const shape = uri === NATIVE_SSO_CALLBACK_SHAPE ? NATIVE_SSO_CALLBACK_SHAPE : "UNEXPECTED";
  return `CALLBACK_MODE=${NATIVE_SSO_CALLBACK_MODE};CALLBACK_SHAPE=${shape}`;
}

type OAuthCallbackOptions = {
  platform: "web" | "native";
  browserOrigin?: string | null;
  configuredWebOrigin?: string | null;
  nativeRedirectUri?: string;
};

function normalizedConfiguredOrigin(configuredWebOrigin: string | null | undefined): string | null {
  const value = configuredWebOrigin?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && value === url.origin ? url.origin : null;
  } catch {
    return null;
  }
}

export function approvedWebOrigin(
  browserOrigin: string | null | undefined,
  configuredWebOrigin: string | null | undefined,
): string | null {
  if (!browserOrigin) return null;
  try {
    const url = new URL(browserOrigin);
    const approvedOrigin = normalizedConfiguredOrigin(configuredWebOrigin);
    return approvedOrigin !== null && url.protocol === "https:" && url.origin === approvedOrigin
      ? url.origin
      : null;
  } catch {
    return null;
  }
}

export function resolveOAuthCallback(options: OAuthCallbackOptions): string {
  if (options.platform === "native") {
    if (!options.nativeRedirectUri) {
      throw new Error("Native OAuth requires an app-scheme redirect URI.");
    }
    return options.nativeRedirectUri;
  }
  const origin = approvedWebOrigin(options.browserOrigin, options.configuredWebOrigin);
  if (!origin) {
    throw new Error("Web OAuth requires a browser origin matching EXPO_PUBLIC_WEB_ORIGIN.");
  }
  return `${origin}/auth`;
}