/**
 * Values prefixed with EXPO_PUBLIC_ are intentionally the only environment
 * values read by the client. Private credentials stay on the API server and
 * are never safe to reference from an Expo bundle.
 */
export const APP_SCHEME = "rahal";

export type RuntimeConfig = {
  apiBaseUrl: string | null;
  clerkPublishableKey: string | null;
  clerkProxyUrl: string | undefined;
  environment: "development" | "preview" | "production";
  errors: string[];
};

type RuntimeEnvironment = Record<string, string | undefined>;

function runtimeEnvironment(environment: RuntimeEnvironment): RuntimeConfig["environment"] {
  const value = environment.EXPO_PUBLIC_APP_ENV ?? environment.NODE_ENV;
  if (value === "production") return "production";
  if (value === "preview") return "preview";
  return "development";
}

function isDevelopmentHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return /^(localhost|[^.]+\.localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[?::1\]?)$/.test(host) ||
    host.endsWith(".replit.dev") ||
    host.includes(".expo.");
}

function validateApiUrl(rawValue: string | undefined, environment: RuntimeConfig["environment"], fullUrl: boolean) {
  const raw = rawValue?.trim();
  if (!raw) return { value: null, error: `The ${environment} API URL is not configured.` };
  const candidate = fullUrl ? raw : `https://${raw}`;
  if (!fullUrl && (raw.includes("://") || /[/?#\s]/.test(raw))) {
    return { value: null, error: "The API domain must be a hostname, not a URL or path." };
  }
  if (fullUrl && /[?#\s]/.test(raw)) {
    return { value: null, error: "The API URL must be a valid HTTP(S) origin." };
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return { value: null, error: "The API URL must use HTTP or HTTPS." };
    }
    if (url.username || url.password || url.pathname.replace(/\/+$/, "") || url.search || url.hash) {
      return { value: null, error: "The API URL must be an origin without credentials or a path." };
    }
    if (!url.hostname || (fullUrl && !/^[a-z][a-z0-9+.-]*:\/\//i.test(raw))) {
      return { value: null, error: "The API URL is invalid." };
    }
    if (environment !== "development" && (
      url.protocol !== "https:" ||
      isDevelopmentHost(url.hostname)
    )) {
      return { value: null, error: "Preview and production cannot use a development API domain." };
    }
    return { value: url.origin, error: null };
  } catch {
    return { value: null, error: "The API URL is invalid." };
  }
}

function validateDomain(rawDomain: string | undefined, environment: RuntimeConfig["environment"]) {
  const domain = rawDomain?.trim();
  if (!domain) return { value: null, error: `The ${environment} API domain is not configured.` };
  if (domain.includes("://") || /[/?#\s]/.test(domain)) {
    return { value: null, error: "The API domain must be a hostname, not a URL or path." };
  }

  return validateApiUrl(domain, environment, false);
}

function validateClerkKey(rawKey: string | undefined, environment: RuntimeConfig["environment"]) {
  const key = rawKey?.trim();
  if (!key) return { value: null, error: "The Clerk publishable key is not configured." };
  if (!/^pk_(test|live)_[A-Za-z0-9_-]+$/.test(key)) {
    return { value: null, error: "The Clerk publishable key is invalid." };
  }
  const expectedPrefix = environment === "production" ? "pk_live_" : "pk_test_";
  if (!key.startsWith(expectedPrefix)) {
    return { value: null, error: `${environment} must use the matching Clerk publishable key tenant.` };
  }
  return { value: key, error: null };
}

function validateClerkProxyUrl(
  rawUrl: string | undefined,
  environment: RuntimeConfig["environment"],
  apiBaseUrl: string | null,
) {
  const value = rawUrl?.trim();
  if (!value) {
    return {
      value: undefined,
      error: environment !== "development" ? `The ${environment} Clerk proxy URL is not configured.` : null,
    };
  }
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.pathname.replace(/\/+$/, "") !== "/api/__clerk" ||
      url.search ||
      url.hash
    ) {
      return { value: undefined, error: "The Clerk proxy URL is invalid." };
    }
    if (environment !== "development" && apiBaseUrl && url.origin !== apiBaseUrl) {
      return { value: undefined, error: "The Clerk proxy must use the selected API origin." };
    }
    return { value: url.toString().replace(/\/+$/, ""), error: null };
  } catch {
    return { value: undefined, error: "The Clerk proxy URL is invalid." };
  }
}

export function resolveRuntimeConfig(environmentValues: RuntimeEnvironment): RuntimeConfig {
  const environment = runtimeEnvironment(environmentValues);
  const configuredDomain = environmentValues.EXPO_PUBLIC_DOMAIN?.trim();
  const configuredApiUrl = environmentValues.EXPO_PUBLIC_API_URL?.trim();
  // An explicit backend wins over an inherited workspace/Metro domain when
  // the Companion frontend and Development API run in separate workspaces.
  // Keep the legacy domain fallback only for development without an API URL.
  const api = environment === "development" && !configuredApiUrl && configuredDomain
    ? validateDomain(configuredDomain.includes(".expo.")
      ? configuredDomain.replace(".expo.", ".")
      : configuredDomain, environment)
    : validateApiUrl(configuredApiUrl, environment, true);
  const clerk = validateClerkKey(environmentValues.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY, environment);
  const clerkProxy = validateClerkProxyUrl(
    environmentValues.EXPO_PUBLIC_CLERK_PROXY_URL,
    environment,
    api.value,
  );
  return {
    apiBaseUrl: api.value,
    clerkPublishableKey: clerk.value,
    clerkProxyUrl: clerkProxy.value,
    environment,
    errors: [api.error, clerk.error, clerkProxy.error].filter((error): error is string => Boolean(error)),
  };
}

export function getRuntimeConfig(): RuntimeConfig {
  return resolveRuntimeConfig({
    EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
    NODE_ENV: process.env.NODE_ENV,
    EXPO_PUBLIC_DOMAIN: process.env.EXPO_PUBLIC_DOMAIN,
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
    EXPO_PUBLIC_CLERK_PROXY_URL: process.env.EXPO_PUBLIC_CLERK_PROXY_URL,
  });
}
