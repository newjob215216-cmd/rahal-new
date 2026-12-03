export const FONT_STARTUP_TIMEOUT_MS = 10_000;
export const ACCOUNT_BOOTSTRAP_TIMEOUT_MS = 15_000;
export const AUTH_TOKEN_STARTUP_TIMEOUT_MS = 10_000;

/** An authentication rejection must never be treated as an offline cache hit. */
export function isUnauthorizedAccountError(error: unknown): boolean {
  return error !== null && typeof error === "object" &&
    "status" in error && error.status === 401;
}
export const GARAGE_ROUTE = "/garage";
export type StartupEnvironment = "development" | "preview" | "production";
export type StartupFailurePhase = "transport" | "account";
export type StartupFailureState = {
  attempts: Record<StartupFailurePhase, number>;
  bypassed: boolean;
};

export function canUseDevelopmentStartupBypass(environment: StartupEnvironment): boolean {
  return environment === "development";
}

export function canRetryStartupFailure(state: StartupFailureState, phase: StartupFailurePhase): boolean {
  return !state.bypassed && state.attempts[phase] < 1;
}

export function retryStartupFailure(
  state: StartupFailureState,
  phase: StartupFailurePhase,
): StartupFailureState {
  return canRetryStartupFailure(state, phase)
    ? { ...state, attempts: { ...state.attempts, [phase]: state.attempts[phase] + 1 } }
    : state;
}

export function bypassStartupFailure(
  state: StartupFailureState,
  environment: StartupEnvironment,
): StartupFailureState {
  return canUseDevelopmentStartupBypass(environment) ? { ...state, bypassed: true } : state;
}

export function resetStartupFailure(): StartupFailureState {
  return { attempts: { transport: 0, account: 0 }, bypassed: false };
}

export function startupRoute(isSignedIn: boolean): "authenticated" | "auth" {
  return isSignedIn ? "authenticated" : "auth";
}

export function startupRedirect(
  isSignedIn: boolean,
  onAuthRoute: boolean,
  onGuestRoute = false,
  onPublicPassportRoute = false,
  onEnteredGuestRoute = false,
): "/auth" | typeof GARAGE_ROUTE | null {
  if (!isSignedIn && !onAuthRoute && !onGuestRoute && !onPublicPassportRoute && !onEnteredGuestRoute) return "/auth";
  if (isSignedIn && (onAuthRoute || onGuestRoute)) return GARAGE_ROUTE;
  return null;
}

export async function waitForAuthToken(
  getToken: () => Promise<string | null>,
  timeoutMs = AUTH_TOKEN_STARTUP_TIMEOUT_MS,
  retryDelayMs = 50,
): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  do {
    const token = await withStartupTimeout(
      getToken(),
      Math.max(1, deadline - Date.now()),
      "Authentication session is not ready.",
    );
    if (token) return token;
    if (Date.now() >= deadline) break;
    await new Promise<void>((resolve) => setTimeout(resolve, retryDelayMs));
  } while (Date.now() < deadline);
  throw new Error("Authentication session is not ready.");
}

export async function withStartupTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number,
  message: string,
): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error(message)), timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}