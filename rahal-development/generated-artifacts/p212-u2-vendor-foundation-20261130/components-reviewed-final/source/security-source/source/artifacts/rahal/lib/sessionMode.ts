export const DEVELOPMENT_MOCK_USER_ID = 'dev_local_tester' as const;
export const DEVELOPMENT_MOCK_TOKEN = 'rahal-development-mock-session' as const;

export type SessionMode =
  | { kind: 'clerk'; userId: string }
  | { kind: 'developer'; userId: typeof DEVELOPMENT_MOCK_USER_ID }
  | { kind: 'guest' };

let currentSessionMode: SessionMode = { kind: 'guest' };
const listeners = new Set<(mode: SessionMode) => void>();

export function canUseDeveloperMockSession(
  environment: 'development' | 'preview' | 'production',
  developmentBundle: boolean,
): boolean {
  return developmentBundle && environment === 'development';
}

export function getSessionMode(): SessionMode {
  return currentSessionMode;
}

export function setSessionMode(mode: SessionMode): void {
  currentSessionMode = mode;
  listeners.forEach((listener) => listener(mode));
}

export function subscribeSessionMode(listener: (mode: SessionMode) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}