/** Native React Native can expose `window` without a browser `location`. */
export function oauthBrowserOrigin(
  platform: 'web' | 'native',
  readWebOrigin: () => string | null,
): string | null {
  return platform === 'web' ? readWebOrigin() : null;
}