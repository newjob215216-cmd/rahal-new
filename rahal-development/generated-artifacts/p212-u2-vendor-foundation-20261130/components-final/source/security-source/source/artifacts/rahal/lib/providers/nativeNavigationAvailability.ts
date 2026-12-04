import { getNativeMapStack, type ClientMapStack } from './mapConfiguration.ts';

/** Fatal means the native module cannot render at all; routing/session errors recover in-place. */
export function isFatalNativeModuleError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /NATIVE_BUILD_REQUIRED|NativeNav|TurboModule|not available|is not a function/i.test(message);
}

/** Probe without evaluating either SDK, whose imports enforce native modules. */
function hasModule(getModule: (name: string) => unknown, name: string): boolean {
  try {
    return Boolean(getModule(name));
  } catch {
    return false;
  }
}

export function hasNativeNavigationModule(getModule: (name: string) => unknown): boolean {
  return hasModule(getModule, 'NavViewModule');
}

/**
 * In a development binary, Expo's live manifest may describe the Metro
 * server's default profile rather than the installed native profile. Prefer
 * Google when it is actually linked, but use MapLibre when it is the only
 * available renderer. Never import either SDK to determine availability.
 */
export function resolveNativeMapStack(
  profile: unknown,
  getModule: (name: string) => unknown,
): ClientMapStack | null {
  const selected = getNativeMapStack(profile);
  if (selected === null && profile != null) return null;
  if (selected === 'beta') return hasModule(getModule, 'MLRNMapViewModule') ? 'beta' : null;
  if (hasNativeNavigationModule(getModule)) return 'default';
  return hasModule(getModule, 'MLRNMapViewModule') ? 'beta' : null;
}